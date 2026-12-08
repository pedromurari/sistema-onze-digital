/**
 * workshop-notificar -- varredor das mensagens do workshop pago (30/11/2026).
 *
 * Roda pelo cron a cada minuto (migration 20261130150000). Em cada rodada,
 * olha as inscrições PAGAS de edições que ainda não aconteceram (ou
 * aconteceram há menos de um dia) e manda o que falta:
 *
 *   1. confirmação de compra -- e-mail sempre; WhatsApp só se a edição tiver
 *      `wpp_instancia`. Leva o link do Mapa 7 Esferas quando a edição
 *      entrega mapa;
 *   2. confirmação da Sala VIP (upsell pago);
 *   3. lembrete 24h antes;
 *   4. lembrete 2h antes, com o link da transmissão (só sai se a edição
 *      tiver `link_transmissao`).
 *
 * Cada envio carimba a própria coluna (`*_em`), então nada sai duas vezes.
 * Falhou: soma uma tentativa e tenta no próximo minuto, até 6 vezes.
 *
 * Número do financeiro NUNCA: o wpp-enviar bloqueia "Financeiro IDM"/"disp3"
 * fora da cobrança. A instância de marketing é escolhida por edição.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const FN = `${Deno.env.get('SUPABASE_URL')}/functions/v1`;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const MAX_TENTATIVAS = 6;
const HORA = 60 * 60 * 1000;

// deno-lint-ignore no-explicit-any
type Linha = Record<string, any>;

const primeiroNome = (n?: string | null) => String(n ?? '').trim().split(/\s+/)[0] ?? '';

function quando(iso: string | null, duracao: number | null) {
  if (!iso) return '';
  const ini = new Date(iso);
  const tz = { timeZone: 'America/Sao_Paulo' } as const;
  const dia = new Intl.DateTimeFormat('pt-BR', { ...tz, weekday: 'long', day: '2-digit', month: 'long' }).format(ini);
  const h = (d: Date) => new Intl.DateTimeFormat('pt-BR', { ...tz, hour: '2-digit', minute: '2-digit' }).format(d);
  const fim = duracao ? ` às ${h(new Date(ini.getTime() + duracao * 60000))}` : '';
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, das ${h(ini)}${fim} (horário de Brasília)`;
}

const linkMapa = (id: string) => `https://mapa.seunumerologo.com.br/mapa-7-esferas?ws=${id}`;

// Material de apoio por edição (PDF servido pelo site institucional).
const FOLHAS: Record<string, string> = {
  'seu-ano-2027': 'https://institutodespertamente.com.br/workshop/folha-seu-ano-2027.pdf',
};

async function enviarWpp(instancia: string, numero: string, mensagem: string) {
  const r = await fetch(`${FN}/wpp-enviar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SERVICE}`, apikey: SERVICE },
    body: JSON.stringify({ numero, mensagem, instance_name: instancia, typing_delay_ms: 1500 }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) throw new Error(`wpp-enviar ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

async function enviarEmail(para: string, nome: string, assunto: string, html: string, referencia: string) {
  const r = await fetch(`${FN}/email-enviar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SERVICE}`, apikey: SERVICE },
    body: JSON.stringify({ to: para, to_name: nome, subject: assunto, html, origem: 'workshop', referencia_id: referencia }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) throw new Error(`email-enviar ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

/** HTML simples, preto e dourado, que funciona em qualquer cliente de e-mail. */
function emailHtml(titulo: string, paragrafos: string[], botao?: { texto: string; url: string }) {
  const ps = paragrafos.map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#E6DFD2">${p}</p>`).join('');
  const btn = botao
    ? `<p style="margin:24px 0"><a href="${botao.url}" style="display:inline-block;background:#C8A96E;color:#06060C;font-weight:bold;text-decoration:none;padding:14px 24px;border-radius:10px">${botao.texto}</a></p>`
    : '';
  return `<!doctype html><html><body style="margin:0;background:#06060C;font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#06060C"><tr><td align="center" style="padding:32px 16px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#0B0B14;border:1px solid rgba(200,169,110,.3);border-radius:14px">
<tr><td style="padding:32px">
<p style="margin:0 0 8px;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#C8A96E">Instituto Despertamente</p>
<h1 style="margin:0 0 24px;font-family:Georgia,serif;font-weight:normal;font-size:26px;color:#E8D29A">${titulo}</h1>
${ps}${btn}
<p style="margin:24px 0 0;font-size:13px;color:#9C9284">Garantia de 7 dias a partir da data da compra: mudou de ideia nesse prazo, devolvemos o valor.</p>
</td></tr></table></td></tr></table></body></html>`;
}

serve(async (req) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, SERVICE);

  const { data: segredo } = await db.from('cron_segredos_internos').select('valor').eq('nome', 'workshop_notificar').maybeSingle();
  if (!segredo || req.headers.get('x-cron-key') !== segredo.valor) return new Response('forbidden', { status: 403 });

  const { data: edicoes } = await db.from('workshop_edicoes')
    .select('id, slug, titulo, inicio_em, duracao_minutos, pede_dados_nascimento, upsell_nome, wpp_instancia, link_transmissao, grupo_link')
    .gte('inicio_em', new Date(Date.now() - 24 * HORA).toISOString());
  if (!edicoes?.length) return new Response(JSON.stringify({ ok: true, edicoes: 0 }));
  const porId = new Map<string, Linha>(edicoes.map((e: Linha) => [e.id, e]));

  const { data: inscricoes } = await db.from('workshop_inscricoes')
    .select('id, workshop_id, nome, email, whatsapp_normalizado, pago_em, upsell_status, ' +
      'confirmacao_email_em, confirmacao_wpp_em, upsell_confirmacao_em, lembrete_24h_em, lembrete_2h_em, notificacao_tentativas')
    .eq('status', 'pago')
    .in('workshop_id', [...porId.keys()])
    .lt('notificacao_tentativas', MAX_TENTATIVAS)
    .limit(300);

  const agora = Date.now();
  const enviados: string[] = [];

  for (const i of (inscricoes ?? []) as Linha[]) {
    const ed = porId.get(i.workshop_id)!;
    const nome = primeiroNome(i.nome);
    const data = quando(ed.inicio_em, ed.duracao_minutos);
    const mapa = ed.pede_dados_nascimento ? linkMapa(i.id) : null;
    const folha = FOLHAS[ed.slug] ?? null;
    const grupo = (ed.grupo_link as string | null) ?? null;
    const falta = ed.inicio_em ? new Date(ed.inicio_em).getTime() - agora : Infinity;
    const carimbo: Record<string, string> = {};
    const agoraIso = new Date().toISOString();

    try {
      // 1. Confirmação -------------------------------------------------------
      if (!i.confirmacao_email_em && i.email) {
        await enviarEmail(i.email, i.nome ?? '', `Inscrição confirmada: ${ed.titulo}`,
          emailHtml(`${nome ? `${nome}, a` : 'A'} sua inscrição está confirmada`, [
            `Workshop <b>${ed.titulo}</b>.`,
            data,
            mapa ? 'Os seus números de 2027 já estão calculados no seu <b>Mapa 7 Esferas</b>. Abra e salve: é com eles que você vai planejar o seu ano no encontro.' : '',
            folha ? `A sua folha de planejamento do 2027 está aqui: <a href="${folha}" style="color:#E8D29A">baixar a folha</a>. Imprima ou deixe aberta no encontro.` : '',
            grupo ? `Entre agora no grupo do workshop no WhatsApp: é por lá que chegam os avisos e o link da transmissão. <a href="${grupo}" style="color:#E8D29A">Entrar no grupo</a>` : '',
            'O link da transmissão chega no dia, por e-mail e WhatsApp.',
          ].filter(Boolean), mapa ? { texto: 'Ver os meus números de 2027', url: mapa } : undefined), i.id);
        carimbo.confirmacao_email_em = agoraIso;
      }
      if (ed.wpp_instancia && !i.confirmacao_wpp_em && i.whatsapp_normalizado) {
        await enviarWpp(ed.wpp_instancia, i.whatsapp_normalizado,
          `${nome ? `${nome}, a` : 'A'} sua inscrição no workshop *${ed.titulo}* está confirmada.\n\n` +
          `${data}.\n\n` +
          (mapa ? `Os seus números de 2027 já estão calculados. É com eles que você vai planejar o ano no encontro:\n${mapa}\n\n` : '') +
          (folha ? `A sua folha de planejamento (imprima ou deixe aberta no encontro):\n${folha}\n\n` : '') +
          (grupo ? `Entre agora no grupo do workshop, é por lá que chegam os avisos e o link da transmissão:\n${grupo}\n\n` : '') +
          'O link da transmissão eu mando no dia. Até lá!');
        carimbo.confirmacao_wpp_em = agoraIso;
      }

      // 2. Sala VIP --------------------------------------------------------
      if (i.upsell_status === 'pago' && !i.upsell_confirmacao_em) {
        const vip = ed.upsell_nome ?? 'Sala VIP';
        const corpo = 'Logo depois do workshop, fique na transmissão: a sala fechada abre em seguida. ' +
          'Os mapas das duas pessoas da sua família você pede respondendo esta mensagem.';
        if (i.email) await enviarEmail(i.email, i.nome ?? '', `${vip} confirmada`, emailHtml(`${vip} confirmada`, [corpo]), i.id);
        if (ed.wpp_instancia && i.whatsapp_normalizado) {
          await enviarWpp(ed.wpp_instancia, i.whatsapp_normalizado, `${nome ? `${nome}, a` : 'A'} sua *${vip}* está confirmada.\n\n${corpo}`);
        }
        carimbo.upsell_confirmacao_em = agoraIso;
      }

      // 3. Lembrete 24h ----------------------------------------------------
      // Quem comprou há menos de 30 min acabou de receber a confirmação:
      // não manda lembrete em cima dela.
      const confirmadoHaPouco = i.pago_em && agora - new Date(i.pago_em).getTime() < 30 * 60 * 1000;
      if (!i.lembrete_24h_em && falta > 0 && falta <= 24 * HORA && !confirmadoHaPouco) {
        // Texto do planejamento de 2027 só vale para o workshop do mapa; os
        // outros (Cicatrizes que Curam, 12/2026) recebem um lembrete neutro.
        const corpo = mapa || folha
          ? `${data}. Deixe os seus números de 2027 abertos e separe ${folha ? 'a folha de planejamento impressa (ou aberta na tela)' : 'papel'} e caneta: você sai do encontro com o ano planejado.`
          : `${data}. Separe um lugar tranquilo, onde você possa falar à vontade, e tenha papel e caneta por perto.`;
        if (ed.wpp_instancia && i.whatsapp_normalizado) {
          await enviarWpp(ed.wpp_instancia, i.whatsapp_normalizado,
            `${nome ? `${nome}, amanhã` : 'Amanhã'} é o nosso workshop *${ed.titulo}*.\n\n${corpo}` + (mapa ? `\n\nOs seus números: ${mapa}` : '') + (folha ? `\n\nA folha: ${folha}` : ''));
        }
        if (i.email) {
          await enviarEmail(i.email, i.nome ?? '', `Amanhã: ${ed.titulo}`,
            emailHtml('É amanhã', [`Amanhã é o nosso workshop <b>${ed.titulo}</b>.`, corpo,
              ...(folha ? [`<a href="${folha}" style="color:#E8D29A">Baixar a folha de planejamento</a>`] : [])],
              mapa ? { texto: 'Ver os meus números de 2027', url: mapa } : undefined), i.id);
        }
        carimbo.lembrete_24h_em = agoraIso;
      }

      // 4. Lembrete 2h, com o link -----------------------------------------
      if (!i.lembrete_2h_em && ed.link_transmissao && falta > 0 && falta <= 2 * HORA) {
        const txt = `Daqui a pouco começa o workshop *${ed.titulo}*. O link é este:\n${ed.link_transmissao}`;
        if (ed.wpp_instancia && i.whatsapp_normalizado) await enviarWpp(ed.wpp_instancia, i.whatsapp_normalizado, txt);
        if (i.email) await enviarEmail(i.email, i.nome ?? '', `Começa em breve: ${ed.titulo}`,
          emailHtml('Começa em breve', [`Daqui a pouco começa o workshop <b>${ed.titulo}</b>.`], { texto: 'Entrar na transmissão', url: ed.link_transmissao }), i.id);
        carimbo.lembrete_2h_em = agoraIso;
      }

      if (Object.keys(carimbo).length) {
        await db.from('workshop_inscricoes').update({ ...carimbo, notificacao_erro: null }).eq('id', i.id);
        enviados.push(`${i.id}:${Object.keys(carimbo).join(',')}`);
      }
    } catch (e) {
      // Carimba o que já saiu antes do erro, para não repetir na próxima rodada.
      await db.from('workshop_inscricoes').update({
        ...carimbo,
        notificacao_tentativas: Number(i.notificacao_tentativas ?? 0) + 1,
        notificacao_erro: (e as Error).message.slice(0, 500),
      }).eq('id', i.id);
      console.error('workshop-notificar:', i.id, (e as Error).message);
    }
  }

  return new Response(JSON.stringify({ ok: true, enviados }), { headers: { 'Content-Type': 'application/json' } });
});
