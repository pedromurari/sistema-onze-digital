/**
 * workshop-preparar -- monta a infraestrutura de uma edição de workshop
 * (01/12/2026): o Meet agendado e o grupo de WhatsApp da turma.
 *
 * Auth: header x-cron-key com o segredo `workshop_notificar` (mesmo do
 * varredor de mensagens). Uso interno, chamado uma vez por edição.
 *
 * Body: { slug: string, acao: 'meet' | 'grupo' | 'tudo' }
 *
 * MEET: cria o evento no Google Calendar da conta do Instituto (mesmo
 * OAuth do `meet-criar-aulas`) com conferência do Meet e grava o link em
 * `workshop_edicoes.link_transmissao` -- é ele que o lembrete de 2h manda.
 * Idempotente: se a edição já tem link, não cria outro.
 *
 * GRUPO: cria o grupo pela instância "Instituto Despertamente" e coloca
 * como admins os outros números do pool de envio do funil (Pedro, Helen
 * vendas, Divã IDM) -- o `funil-processar` escolhe qualquer um deles para
 * postar no grupo, e quem não é membro não consegue. Grupo só de avisos
 * (só admin posta). Grava `grupo_jid` / `grupo_link` na edição e o
 * `funnel_configs` do funil do workshop. Idempotente pelo `grupo_jid`.
 *
 * Nunca usa o número do financeiro.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// deno-lint-ignore no-explicit-any
type Linha = Record<string, any>;

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });

const CRIADORA = 'Instituto Despertamente';
const ADMINS = ['Pedro', 'Helen vendas', 'Divã IDM'];
const FOTO_URL = 'https://institutodespertamente.com.br/images/rodrygo-seu-ano-2027.jpg';

/**
 * Quem conduz cada workshop (03/12/2026). O Seu Ano é do Rodrygo; o
 * Cicatrizes que Curam é da Jocimara Anjos. `busca` acha o e-mail Google
 * em `profissionais` para entrar no Meet sem pedir aprovação.
 */
function facilitador(slug: string) {
  return slug.startsWith('cicatrizes')
    ? { nome: 'Jocimara Anjos', busca: '%jocimar%', foto: 'https://institutodespertamente.com.br/jocimara-anjos.jpg' }
    : { nome: 'Rodrygo Murari', busca: '%rodrygo%', foto: FOTO_URL };
}

async function googleToken() {
  const body = new URLSearchParams({
    client_id: Deno.env.get('GOOGLE_CLIENT_ID') ?? '',
    client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET') ?? '',
    refresh_token: Deno.env.get('GOOGLE_REFRESH_TOKEN') ?? '',
    grant_type: 'refresh_token',
  });
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body });
  if (!r.ok) throw new Error(`Google OAuth ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return (await r.json()).access_token as string;
}

function fimDe(inicioIso: string, minutos: number) {
  return new Date(new Date(inicioIso).getTime() + minutos * 60000).toISOString();
}

async function criarMeet(ed: Linha, emailsCoorganizadores: string[]) {
  const token = await googleToken();
  const r = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=none',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        summary: `${ed.titulo} · Workshop ao vivo com ${facilitador(ed.slug).nome}`,
        description: `Workshop online ao vivo do Instituto Despertamente.\nPágina: ${ed.pagina_url ?? `https://institutodespertamente.com.br/workshop/${ed.slug}`}`,
        start: { dateTime: ed.inicio_em, timeZone: 'America/Sao_Paulo' },
        end: { dateTime: fimDe(ed.inicio_em, ed.duracao_minutos ?? 150), timeZone: 'America/Sao_Paulo' },
        ...(emailsCoorganizadores.length ? { attendees: emailsCoorganizadores.map((email) => ({ email })) } : {}),
        // Convidado com o link entra direto, sem pedir aprovação a cada um
        // (quando a conta permite "acesso rápido").
        guestsCanInviteOthers: false,
        guestsCanSeeOtherGuests: false,
        conferenceData: { createRequest: { requestId: `ws-${ed.id}`, conferenceSolutionKey: { type: 'hangoutsMeet' } } },
      }),
    },
  );
  const txt = await r.text();
  if (!r.ok) throw new Error(`Calendar ${r.status}: ${txt.slice(0, 300)}`);
  const ev = JSON.parse(txt);
  if (!ev.hangoutLink) throw new Error('Google não devolveu o link do Meet.');
  return { link: ev.hangoutLink as string, eventoId: ev.id as string };
}

async function evo(base: string, apikey: string, caminho: string, metodo: string, corpo?: unknown) {
  const r = await fetch(`${base}${caminho}`, {
    method: metodo,
    headers: { apikey, 'Content-Type': 'application/json' },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const txt = await r.text();
  let dado: Linha = {};
  try { dado = JSON.parse(txt); } catch { /* texto cru */ }
  return { ok: r.ok, status: r.status, txt: txt.slice(0, 400), dado };
}

/**
 * Número (só dígitos) dono de cada instância. A chave da Evolution é por
 * instância: o fetchInstances só devolve a própria, então cada uma é
 * consultada com a sua chave.
 */
async function donosDasInstancias(insts: Linha[]) {
  const donos: Record<string, string> = {};
  for (const inst of insts) {
    const base = String(inst.api_url).replace(/\/$/, '');
    const r = await evo(base, String(inst.api_key), '/instance/fetchInstances', 'GET');
    const lista: Linha[] = Array.isArray(r.dado) ? r.dado : (r.dado?.data ?? []);
    for (const it of lista) {
      const nome = it.name ?? it.instanceName ?? it.instance?.instanceName;
      const owner = it.ownerJid ?? it.owner ?? it.instance?.owner ?? it.instance?.ownerJid;
      if (nome === inst.instance_name && owner) donos[nome] = String(owner).split('@')[0].replace(/\D/g, '');
    }
  }
  return donos;
}

async function criarGrupo(db: ReturnType<typeof createClient>, ed: Linha) {
  const { data: insts } = await db.from('evolution_config')
    .select('instance_name, api_url, api_key').eq('ativo', true).in('instance_name', [CRIADORA, ...ADMINS]);
  const porNome = new Map((insts ?? []).map((i: Linha) => [i.instance_name, i]));
  const criadora = porNome.get(CRIADORA);
  if (!criadora) throw new Error(`Instância "${CRIADORA}" não está ativa.`);
  const base = String(criadora.api_url).replace(/\/$/, '');
  const apikey = String(criadora.api_key);

  const donos = await donosDasInstancias(ADMINS.filter((n) => porNome.has(n)).map((n) => porNome.get(n)!));
  const participantes = Object.values(donos).filter((n) => n.length >= 10);
  if (!participantes.length) throw new Error(`Não achei o número de nenhuma instância admin (${ADMINS.join(', ')}).`);

  const assunto = `${ed.titulo} · Workshop ao vivo`;
  const criado = await evo(base, apikey, `/group/create/${encodeURIComponent(CRIADORA)}`, 'POST', {
    subject: assunto,
    description: `Grupo oficial do workshop ${ed.titulo} com ${facilitador(ed.slug).nome}. Avisos, materiais e o link da transmissão chegam aqui.`,
    participants: participantes.map((n) => `${n}@s.whatsapp.net`),
  });
  if (!criado.ok) throw new Error(`Evolution (create) ${criado.status}: ${criado.txt}`);
  const d = criado.dado;
  const jid: string = d?.id?._serialized ?? d?.id ?? d?.groupJid ?? d?.data?.id ?? d?.data?.groupJid ?? '';
  if (!jid) throw new Error(`Grupo criado mas sem JID na resposta: ${criado.txt}`);

  const passos: Linha = { jid, participantes: donos };
  const inst = encodeURIComponent(CRIADORA);
  const q = `?groupJid=${encodeURIComponent(jid)}`;
  // Admins: os números do pool do funil.
  for (const metodo of ['POST', 'PUT']) {
    const r = await evo(base, apikey, `/group/updateParticipant/${inst}${q}`, metodo, {
      groupJid: jid, action: 'promote', participants: participantes.map((n) => `${n}@s.whatsapp.net`),
    });
    passos.promote = `${metodo} ${r.status}`;
    if (r.ok) break;
  }
  // Só admin posta.
  for (const metodo of ['POST', 'PUT']) {
    const r = await evo(base, apikey, `/group/updateSetting/${inst}${q}`, metodo, { groupJid: jid, action: 'announcement' });
    passos.so_admin = `${metodo} ${r.status}`;
    if (r.ok) break;
  }
  // Foto (não fatal).
  const foto = await evo(base, apikey, `/group/updateGroupPicture/${inst}${q}`, 'POST', { groupJid: jid, image: facilitador(ed.slug).foto });
  passos.foto = foto.status;
  // Link de convite.
  const conv = await evo(base, apikey, `/group/inviteCode/${inst}${q}`, 'GET');
  const codigo = conv.dado?.inviteCode ?? conv.dado?.code ?? conv.dado?.data?.inviteCode ?? '';
  const link = conv.dado?.inviteUrl ?? (codigo ? `https://chat.whatsapp.com/${codigo}` : '');
  passos.link = link || `sem link (${conv.status}: ${conv.txt})`;
  return { jid, link, passos };
}

serve(async (req) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: segredo } = await db.from('cron_segredos_internos').select('valor').eq('nome', 'workshop_notificar').maybeSingle();
  if (!segredo || req.headers.get('x-cron-key') !== segredo.valor) return json({ erro: 'forbidden' }, 403);

  const body = await req.json().catch(() => ({}));
  const slug = String(body?.slug ?? '');
  const acao = String(body?.acao ?? 'tudo');
  const { data: ed } = await db.from('workshop_edicoes')
    .select('id, slug, titulo, inicio_em, duracao_minutos, link_transmissao, grupo_jid, grupo_link, pagina_url').eq('slug', slug).maybeSingle();
  if (!ed) return json({ erro: 'edição não encontrada' }, 404);
  if (!ed.inicio_em) return json({ erro: 'edição sem data' }, 400);

  const resultado: Linha = { slug };

  if (acao === 'meet' || acao === 'tudo') {
    if (ed.link_transmissao) {
      resultado.meet = { ja_existia: ed.link_transmissao };
    } else {
      try {
        // Quem conduz entra como convidado: sem pedir aprovação quando logado nesse e-mail.
        const { data: profs } = await db.from('profissionais').select('nome, email_google').ilike('nome', facilitador(ed.slug).busca);
        const emails = (profs ?? []).map((p: Linha) => p.email_google).filter(Boolean);
        const m = await criarMeet(ed, emails);
        await db.from('workshop_edicoes').update({ link_transmissao: m.link }).eq('id', ed.id);
        resultado.meet = { link: m.link, convidados: emails };
      } catch (e) {
        resultado.meet = { erro: (e as Error).message };
      }
    }
  }

  if (acao === 'grupo' || acao === 'tudo') {
    if (ed.grupo_jid) {
      resultado.grupo = { ja_existia: ed.grupo_jid, link: ed.grupo_link };
    } else {
      try {
        const g = await criarGrupo(db, ed);
        await db.from('workshop_edicoes').update({ grupo_jid: g.jid, grupo_link: g.link || null }).eq('id', ed.id);
        const funil = `Workshop ${ed.titulo}`;
        const { data: fc } = await db.from('funnel_configs').select('id').eq('funnel_name', funil).maybeSingle();
        const variaveis = { link_grupo: g.link, link_meet: resultado.meet?.link ?? ed.link_transmissao ?? null };
        if (fc) await db.from('funnel_configs').update({ grupo_1_id: g.jid, variaveis }).eq('id', fc.id);
        else await db.from('funnel_configs').insert({ funnel_name: funil, grupo_1_id: g.jid, variaveis });
        resultado.grupo = g.passos;
      } catch (e) {
        resultado.grupo = { erro: (e as Error).message };
      }
    }
  }

  return json(resultado);
});
