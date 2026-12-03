/**
 * assinatura-rotina -- rotina diária das assinaturas (02/12/2026), 10h de
 * Brasília pelo pg_cron. Autenticação: header x-cron-key contra
 * cron_segredos_internos ('assinatura_rotina').
 *
 * 1. Renovação: assinatura ativa (ou inadimplente) paga por Pix/boleto cujo
 *    período acaba em até 5 dias ganha a fatura do período seguinte, com
 *    Pix ou boleto da Efí, e o aviso "já está disponível".
 * 2. Vencimento: fatura aberta que vence hoje ganha um lembrete.
 * 3. Inadimplência: passou de acesso_ate (fim do período + 5 dias), a
 *    assinatura vira 'inadimplente'. O acesso já cai sozinho pela data; isto
 *    só deixa o estado visível no financeiro.
 *
 * Avisos por WhatsApp saem SEMPRE pelo Financeiro IDM (mesma trava do
 * enviar-cobranca) e só quando assinatura_config.avisos_ativos = true.
 * Cartão recorrente e Pix Automático a Efí cobra sozinha: ficam fora daqui.
 * Copy: aviso de disponibilidade (aprovado 23/11/2026), saudação
 * "Excelente dia/tarde/noite", nunca "parcela X de Y", nunca validade do Pix.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { gerarCobranca, hojeSP, somarDias, somarMeses } from '../_shared/assinatura-cobranca.ts';
import { consultarCartao } from '../_shared/assinatura-cartao.ts';

const DESPERTAWEB = 'https://plataforma-terapeutas-snowy.vercel.app';
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const PRODUTO: Record<string, string> = { despertaweb: 'Despertaweb', sociedade: 'Sociedade IDM' };

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b, null, 1), { status: s, headers: { 'Content-Type': 'application/json' } });

function saudacao() {
  const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }).format(new Date()));
  return h < 12 ? 'Excelente dia' : h < 18 ? 'Excelente tarde' : 'Excelente noite';
}
const primeiroNome = (n: string) => (n ?? '').trim().split(/\s+/)[0] ?? '';
const reais = (v: number) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const linkPagar = (token: string) => `${DESPERTAWEB}/assinar?pagar=${token}`;

// deno-lint-ignore no-explicit-any
async function enviarFinanceiro(db: any, numero: string, mensagem: string): Promise<string | null> {
  const fone = String(numero ?? '').replace(/\D/g, '');
  if (fone.length < 10) return 'sem WhatsApp';
  const chaveOpt = fone.startsWith('55') ? fone : `55${fone}`;
  const { data: opt } = await db.from('whatsapp_opt_out').select('telefone').in('telefone', [fone, chaveOpt]).maybeSingle();
  if (opt) return 'opt-out';
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/wpp-enviar`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${service}`,
      apikey: service,
      'x-financeiro-key': Deno.env.get('FINANCEIRO_INSTANCE_KEY') ?? 'financeiro-only-idm-2026',
    },
    body: JSON.stringify({ numero: chaveOpt, mensagem, instance_name: 'Financeiro IDM', typing_delay_ms: 1000 }),
    signal: AbortSignal.timeout(30_000),
  });
  const j = await r.json().catch(() => ({}));
  if (r.ok && j?.ok === true && j?.instance === 'Financeiro IDM') return null;
  return `envio falhou: ${String(j?.error ?? r.status).slice(0, 160)}`;
}

serve(async (req) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: segredo } = await db.from('cron_segredos_internos').select('valor').eq('nome', 'assinatura_rotina').maybeSingle();
  if (!segredo || req.headers.get('x-cron-key') !== segredo.valor) return new Response('forbidden', { status: 403 });

  const { data: cfg } = await db.from('assinatura_config').select('avisos_ativos').eq('id', 1).maybeSingle();
  const avisar = Boolean(cfg?.avisos_ativos);
  const hoje = hojeSP();
  const log: Record<string, unknown>[] = [];

  // 0. Cartão mensal (Mercado Pago cobra sozinho): dá baixa no que aprovou.
  const { data: noCartao } = await db
    .from('assinaturas')
    .select('*')
    .eq('metodo', 'cartao')
    .not('mp_preapproval_id', 'is', null)
    .in('status', ['pendente', 'ativa', 'inadimplente']);
  for (const a of noCartao ?? []) {
    try {
      const r = await consultarCartao(db, a);
      if (r.pagas) log.push({ assinatura: a.id, cartao_pagas: r.pagas });
    } catch (e) {
      log.push({ assinatura: a.id, cartao_erro: (e as Error).message });
    }
  }

  // 1. Renovação --------------------------------------------------------
  const { data: renovar } = await db
    .from('assinaturas')
    .select('*, assinatura_planos(*)')
    .in('status', ['ativa', 'inadimplente'])
    .in('metodo', ['pix', 'boleto', 'cartao'])
    .not('periodo_fim', 'is', null)
    .lte('periodo_fim', somarDias(hoje, 5));

  for (const a of renovar ?? []) {
    const plano = a.assinatura_planos;
    if (!plano?.ativo) continue;
    // Mensal no cartão o Mercado Pago cobra sozinho (bloco 0). Anual no cartão
    // renova por Pix: cartão novo exige a pessoa digitar de novo.
    if (a.metodo === 'cartao' && plano.meses === 1) continue;
    const metodoRenova: 'pix' | 'boleto' = a.metodo === 'boleto' ? 'boleto' : 'pix';
    const inicio = somarDias(a.periodo_fim, 1);
    const { data: existe } = await db.from('assinatura_faturas').select('id').eq('assinatura_id', a.id).eq('periodo_inicio', inicio).maybeSingle();
    if (existe) continue;
    try {
      const ins = await db
        .from('assinatura_faturas')
        .insert({
          assinatura_id: a.id,
          periodo_inicio: inicio,
          periodo_fim: somarDias(somarMeses(inicio, plano.meses), -1),
          valor: plano.valor,
          vencimento: inicio,
          metodo: metodoRenova,
        })
        .select('*')
        .single();
      if (ins.error) throw new Error(ins.error.message);
      await gerarCobranca(db, ins.data, a, plano, metodoRenova);
      let aviso: string | null = 'avisos desligados';
      if (avisar) {
        const mes = MESES[Number(inicio.slice(5, 7)) - 1];
        const texto =
          `${saudacao()}, ${primeiroNome(a.nome)}!\n\n` +
          `Sua mensalidade de ${mes} da ${PRODUTO[plano.produto] ?? plano.nome} já está disponível para pagamento. Segue o link, no valor de R$ ${reais(plano.valor)}:\n\n` +
          `${linkPagar(a.token_publico)}\n\nFinanceiro IDM.`;
        aviso = await enviarFinanceiro(db, a.whatsapp, texto);
        if (!aviso) await db.from('assinatura_faturas').update({ aviso_enviado_em: new Date().toISOString() }).eq('id', ins.data.id);
      }
      log.push({ assinatura: a.id, renovacao: inicio, aviso: aviso ?? 'enviado' });
    } catch (e) {
      log.push({ assinatura: a.id, renovacao: inicio, erro: (e as Error).message });
    }
  }

  // 2. Lembrete no dia do vencimento ------------------------------------
  if (avisar) {
    const { data: vencem } = await db
      .from('assinatura_faturas')
      .select('id, valor, assinaturas!inner(nome, whatsapp, token_publico, status, assinatura_planos(nome, produto))')
      .eq('status', 'aberta')
      .eq('vencimento', hoje)
      .is('lembrete_vencimento_em', null);
    for (const f of vencem ?? []) {
      const a = f.assinaturas;
      if (a.status === 'pendente' || a.status === 'cancelada') continue; // 1ª fatura não paga não vira cobrança
      const texto =
        `${saudacao()}, ${primeiroNome(a.nome)}!\n\n` +
        `A mensalidade da ${PRODUTO[a.assinatura_planos?.produto] ?? a.assinatura_planos?.nome}, no valor de R$ ${reais(f.valor)}, vence hoje. Para pagar, use o link:\n\n` +
        `${linkPagar(a.token_publico)}\n\nFinanceiro IDM.`;
      const erro = await enviarFinanceiro(db, a.whatsapp, texto);
      if (!erro) await db.from('assinatura_faturas').update({ lembrete_vencimento_em: new Date().toISOString() }).eq('id', f.id);
      log.push({ fatura: f.id, lembrete: erro ?? 'enviado' });
    }
  }

  // 3. Inadimplência ----------------------------------------------------
  const { data: venceram } = await db
    .from('assinaturas')
    .update({ status: 'inadimplente' })
    .eq('status', 'ativa')
    .lt('acesso_ate', new Date().toISOString())
    .select('id');
  if (venceram?.length) log.push({ inadimplentes: venceram.length });

  return json({ ok: true, hoje, avisos: avisar, acoes: log });
});
