import { cache } from 'react';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { criarClienteServidor } from '@/lib/supabase/server';
import { diaSP, horaSP, mesSP, rotuloMes, ultimosMeses } from '@/lib/datas';

export type SessaoHoje = { id: string; hora: string; nome: string; modalidade: string; status: string; pago: boolean };

export type Resumo = {
  primeiroNome: string;
  hojeSessoes: SessaoHoje[];
  recebidoMes: number;
  recebidoMesAnterior: number;
  aReceber: { valor: number; qtd: number };
  sessoesMes: number;
  faltasMes: number;
  comparecimento: number | null;
  faturamento: { month: string; desktop: number; mobile: number }[];
  sessoes6m: { month: string; desktop: number; mobile: number }[];
  origens: Record<'chrome' | 'safari' | 'firefox' | 'edge' | 'other', number>;
  clientesAtivos: number;
};

const ORIGEM_PARA_FATIA: Record<string, keyof Resumo['origens']> = {
  indicacao: 'chrome',
  link_bio: 'safari',
  diva: 'firefox',
  site: 'edge'
};

type LinhaSessao = {
  id: string;
  inicio: string;
  status: string;
  modalidade: string;
  cliente_id: string | null;
  clientes: { nome: string } | null;
  cobrancas: { status: string }[] | null;
};

/**
 * Números reais do painel inicial do terapeuta logado.
 * Devolve null em modo demonstração (sem Supabase) ou sem sessão.
 */
export const carregarResumo = cache(async (): Promise<Resumo | null> => {
  if (!supabaseConfigurado) return null;
  const sb = await criarClienteServidor();
  const {
    data: { user }
  } = await sb.auth.getUser();
  if (!user) return null;

  const meses12 = ultimosMeses(12);
  const meses6 = meses12.slice(-6);
  const desde12 = new Date(`${meses12[0]}-01T00:00:00-03:00`).toISOString();
  const desde6 = new Date(`${meses6[0]}-01T00:00:00-03:00`).toISOString();

  const [perfil, cobrancas, sessoes, clientes] = await Promise.all([
    sb.from('terapeutas').select('nome').eq('id', user.id).maybeSingle(),
    sb
      .from('cobrancas')
      .select('valor, status, pago_em, vencimento, cliente_id')
      .or(`status.eq.aberta,pago_em.gte."${desde12}"`),
    sb
      .from('sessoes')
      .select('id, inicio, status, modalidade, cliente_id, clientes(nome), cobrancas(status)')
      .gte('inicio', desde6)
      .order('inicio'),
    sb.from('clientes').select('origem').eq('status', 'ativo')
  ]);

  const hoje = diaSP(new Date());
  // Pagamento registrado na ficha nem sempre fica ligado à sessão: conta como
  // pago quando o mesmo cliente pagou no mesmo dia da sessão.
  const pagosNoDia = new Set(
    (cobrancas.data ?? []).filter((c) => c.status === 'paga' && c.pago_em && c.cliente_id).map((c) => `${c.cliente_id}|${diaSP(c.pago_em!)}`)
  );
  const mesAtual = meses12[11];
  const mesAnterior = meses12[10];

  const faturamento = meses12.map((m) => ({ month: rotuloMes(m), chave: m, desktop: 0, mobile: 0 }));
  let recebidoMes = 0;
  let recebidoMesAnterior = 0;
  const aReceber = { valor: 0, qtd: 0 };
  for (const c of cobrancas.data ?? []) {
    const valor = Number(c.valor);
    if (c.status === 'paga' && c.pago_em) {
      const m = mesSP(c.pago_em);
      const linha = faturamento.find((f) => f.chave === m);
      if (linha) linha.desktop += valor;
      if (m === mesAtual) recebidoMes += valor;
      if (m === mesAnterior) recebidoMesAnterior += valor;
    } else if (c.status === 'aberta') {
      aReceber.valor += valor;
      aReceber.qtd += 1;
      const m = c.vencimento ? c.vencimento.slice(0, 7) : mesAtual;
      const linha = faturamento.find((f) => f.chave === m) ?? faturamento[11];
      linha.mobile += valor;
    }
  }

  const sessoes6m = meses6.map((m) => ({ month: rotuloMes(m), chave: m, desktop: 0, mobile: 0 }));
  let sessoesMes = 0;
  let faltasMes = 0;
  let realizadasMes = 0;
  const hojeSessoes: SessaoHoje[] = [];
  for (const s of (sessoes.data ?? []) as unknown as LinhaSessao[]) {
    const m = mesSP(s.inicio);
    const linha = sessoes6m.find((f) => f.chave === m);
    if (linha && s.status === 'realizada') linha.desktop += 1;
    if (linha && s.status === 'falta') linha.mobile += 1;
    if (m === mesAtual && s.status !== 'cancelada') sessoesMes += 1;
    if (m === mesAtual && s.status === 'falta') faltasMes += 1;
    if (m === mesAtual && s.status === 'realizada') realizadasMes += 1;
    if (diaSP(s.inicio) === hoje && s.status !== 'cancelada') {
      hojeSessoes.push({
        id: s.id,
        hora: horaSP(s.inicio),
        nome: s.clientes?.nome ?? 'Sem cliente',
        modalidade: s.modalidade === 'online' ? 'Online' : 'Presencial',
        status: s.status.charAt(0).toUpperCase() + s.status.slice(1),
        pago: (s.cobrancas ?? []).some((c) => c.status === 'paga') || pagosNoDia.has(`${s.cliente_id}|${diaSP(s.inicio)}`)
      });
    }
  }

  const origens: Resumo['origens'] = { chrome: 0, safari: 0, firefox: 0, edge: 0, other: 0 };
  for (const c of clientes.data ?? []) origens[ORIGEM_PARA_FATIA[c.origem ?? ''] ?? 'other'] += 1;

  const nome = (perfil.data?.nome ?? '').trim();
  return {
    primeiroNome: nome.split(' ')[0] || '',
    hojeSessoes,
    recebidoMes,
    recebidoMesAnterior,
    aReceber,
    sessoesMes,
    faltasMes,
    comparecimento: realizadasMes + faltasMes > 0 ? Math.round((realizadasMes / (realizadasMes + faltasMes)) * 100) : null,
    faturamento: faturamento.map(({ month, desktop, mobile }) => ({ month, desktop, mobile })),
    sessoes6m: sessoes6m.map(({ month, desktop, mobile }) => ({ month, desktop, mobile })),
    origens,
    clientesAtivos: (clientes.data ?? []).length
  };
});

export function saudacao() {
  const hora = Number(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }));
  if (hora >= 5 && hora < 12) return 'Bom dia';
  if (hora >= 12 && hora < 18) return 'Boa tarde';
  return 'Boa noite';
}
