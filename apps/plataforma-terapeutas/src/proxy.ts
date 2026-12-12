import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigurado } from '@/lib/supabase/config';

// Renova a sessão do Supabase a cada requisição e protege o /dashboard.
// Sem Supabase configurado, deixa passar (modo demonstração).

// Mesma URL de `lib/assinaturas.ts`, repetida de propósito: aquele módulo é
// 'use client' e não pode ser importado aqui, que é middleware (servidor).
const FUNCOES_CRM = 'https://usqiyekfmwwnvkmkdlej.supabase.co/functions/v1';

/** Planos que já pagam: acesso liberado sem mais pergunta. */
const PLANOS_PAGOS = new Set(['mensal', 'anual', 'sociedade']);

/**
 * Pergunta ao CRM se este login tem assinatura ativa.
 *
 * Só é chamado para quem SERIA bloqueado, nunca no caminho de quem já está
 * liberado pelo banco -- então o custo da chamada externa recai apenas sobre o
 * caso raro, e a navegação de quem paga não fica mais lenta.
 *
 * Por que existe: a assinatura mora no CRM (financeiro unificado) e o webhook
 * de pagamento não escreve na base da Despertaweb. Sem esta consulta, quem
 * pagasse continuaria barrado até alguém trocar o plano à mão no admin.
 *
 * Falha ABERTA, ao contrário do resto da casa: se o CRM não responder, libera.
 * Barrar um assinante que pagou por indisponibilidade nossa é pior do que
 * deixar passar alguém por alguns minutos -- e quem é 'cancelado' já foi barrado
 * pelo banco antes de chegar aqui.
 */
async function crmLiberaAcesso(token: string): Promise<boolean> {
  try {
    const r = await fetch(`${FUNCOES_CRM}/assinatura-acesso`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(4000)
    });
    if (!r.ok) return true;
    const j = (await r.json()) as {
      despertaweb?: { ativa?: boolean } | null;
      sociedade?: { ativa?: boolean } | null;
    };
    return j?.despertaweb?.ativa === true || j?.sociedade?.ativa === true;
  } catch {
    return true;
  }
}

export async function proxy(request: NextRequest) {
  if (!supabaseConfigurado) return NextResponse.next();

  let resposta = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        resposta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
      }
    }
  });

  const {
    data: { user }
  } = await supabase.auth.getUser();

  const noPainel = request.nextUrl.pathname.startsWith('/dashboard');

  if (!user && noPainel) {
    const url = request.nextUrl.clone();
    url.pathname = '/entrar';
    url.searchParams.set('voltar', request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  // ── Paywall ────────────────────────────────────────────────────────────────
  // 11/12/2026: até hoje o /dashboard só exigia login. A coluna `plano` e o
  // `teste_ate` (7 dias) existiam no banco desde a primeira migration e NADA os
  // lia -- `useAcesso()` era usado só na tela da Sociedade. Na prática, quem
  // criasse conta em /criar-conta usava o produto inteiro, de graça, para
  // sempre; e quem pagasse no /assinar não ganhava acesso nenhum.
  //
  // A trava mora aqui, no middleware, e não num guard de componente: guard de
  // tela é só aparência, o navegador passa por cima. Aqui é servidor.
  if (user && noPainel) {
    const { data: terapeuta } = await supabase
      .from('terapeutas')
      .select('plano, teste_ate')
      .eq('id', user.id)
      .maybeSingle();

    // Sem linha de terapeuta ainda (o trigger de cadastro pode não ter rodado):
    // não barra, senão a pessoa fica presa fora do painel no primeiro login.
    if (terapeuta) {
      const plano = (terapeuta as { plano: string | null }).plano;
      const testeBruto = (terapeuta as { teste_ate: string | null }).teste_ate;
      const testeAte = testeBruto ? Date.parse(testeBruto) : NaN;
      const testeValendo = Number.isFinite(testeAte) && testeAte > Date.now();

      const liberado =
        (plano !== null && PLANOS_PAGOS.has(plano)) || (plano === 'teste' && testeValendo);

      if (!liberado) {
        const {
          data: { session }
        } = await supabase.auth.getSession();
        const token = session?.access_token;
        const pagouNoCrm = token ? await crmLiberaAcesso(token) : false;

        if (!pagouNoCrm) {
          const url = request.nextUrl.clone();
          url.pathname = '/assinar';
          url.searchParams.set('motivo', plano === 'cancelado' ? 'cancelada' : 'teste_terminou');
          return NextResponse.redirect(url);
        }
      }
    }
  }

  return resposta;
}

export const config = {
  matcher: ['/dashboard/:path*', '/entrar', '/criar-conta']
};
