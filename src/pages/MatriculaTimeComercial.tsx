/**
 * MatriculaTimeComercial.tsx
 * Página pública isolada (sem login, sem chrome da app).
 * URL: /matricula/:vendedor
 *
 * Ficha de matrícula paralela, hospedada no nosso próprio app, para o time
 * comercial usar enquanto o formulário externo (matricula.html no institutodespertamente.com.br)
 * está com o bug "permission denied for table leads" no backend deles.
 *
 * Visual: reconstruído para bater com a ficha oficial em produção
 * (institutodespertamente.com.br/matricula.html). O CSS em si é o <style> daquela página
 * extraído quase 1:1 e escopado sob `.idm-matricula` — ver
 * src/pages/matricula/matricula-reference.css. O DOM das seções (header,
 * steps, §1/§2/§3, submit, footer) segue as mesmas classes/estrutura da
 * referência, só trocando os elementos por componentes React controlados.
 * Wizard real de 3 passos (Pessoal → Endereço → Pagamento), diferente da
 * referência que é scroll único — pedido explícito do dono do produto.
 *
 * Chama a RPC SECURITY DEFINER `matricula_time_comercial_criar` — já criada e
 * testada manualmente por SQL. A lógica de cobrança (Mercado Pago: Pix,
 * boleto, Card Payment Brick) já está testada em produção e não foi
 * alterada aqui — só o layout ao redor dela.
 */
import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import {
  Loader2,
  QrCode,
  Copy,
  XCircle,
  CheckCircle2,
} from 'lucide-react';

import './matricula/matricula-reference.css';
import { ensurePoppinsFontLoaded } from './matricula/theme';
import { MatriculaHeader } from './matricula/MatriculaHeader';
import { StepPersonal, type DadosPessoais } from './matricula/StepPersonal';
import { StepAddress, type DadosEndereco } from './matricula/StepAddress';
import { StepPayment, type VencimentoRadio, type FormaPagamentoPermitida } from './matricula/StepPayment';
import { ObrigadoScreen } from './matricula/ObrigadoScreen';

declare global {
  interface Window { MercadoPago: any; }
}

// ─── Vendedores válidos (roster atual do Time Comercial — ver src/lib/vendedores.ts) ──
// Aline saiu do time, depois o Miguel também (2026-09-15) -- INITIAL_VENDORS hoje tem só
// Helen. Mapeamos slug → nome completo aqui (não importamos INITIAL_VENDORS porque o slug
// de URL é uma decisão desta página, não do modelo de dados do CRM). Link antigo /miguel
// agora cai em ScreenLinkInvalido (nomeVendedor undefined) -- de propósito, matrícula não
// deve mais entrar atribuída a ele.
//
// "direto" (2026-09-03): link genérico pra venda sem vendedor definido (ex:
// campanha direta, indicação). Rótulo só de exibição -- NUNCA vira
// vendedor_id de verdade (ver SEM_VENDEDOR_ATRIBUIDO abaixo), pra cair como
// "sem turma/sem dono" pra qualquer um da equipe reivindicar, em vez de virar
// um vendedor fantasma no faturamento por vendedor.
const VENDEDORES: Record<string, string> = {
  helen: 'Helen Magna',
  'helen-cartao': 'Helen Magna',
  'helen-black': 'Helen Magna',
  direto: 'Equipe Instituto Despertamente',
  promo: 'Equipe Instituto Despertamente',
  '997': 'Equipe Instituto Despertamente',
  '15x50': 'Equipe Instituto Despertamente',
  curitiba: 'Equipe Instituto Despertamente',
  '1000x15': 'Equipe Instituto Despertamente',
  '125x18': 'Equipe Instituto Despertamente',
};

const SEM_VENDEDOR_ATRIBUIDO = new Set(['direto', 'promo', '997', '15x50', 'curitiba', '1000x15', '125x18']);

// NPA IDM pelo Brasil — Curitiba (2026-09-19): matrícula presencial da Formação em
// Psicanálise, mesma oferta/preço do plano "padrao" (por isso não entra em PLANOS,
// planoDoSlug já cai em 'padrao' pra qualquer slug desconhecido), só que já nasce
// vinculada à turma presencial em vez de cair "sem turma" pra alguém atribuir depois --
// evento com venda no local, não pode depender de um passo manual pra funcionar.
const TURMA_POR_SLUG: Record<string, string> = {
  curitiba: '25fd6085-c919-4dcc-8511-27918fae18af', // Psicanálise Presencial — Polo Curitiba
};

// Kanban do evento (operacao-onze-digital, IDM Pelo Brasil) roda num app separado do
// CRM Educacional, mas na mesma base Supabase -- o lead que comprou ingresso e se
// matricula aqui precisa mover sozinho pra fase "Matrícula ✅" (npa_evento_leads,
// casado por telefone dentro do evento). Achado 2026-09-18: "IDM PSI #20 - Curitiba".
const NPA_EVENTO_POR_SLUG: Record<string, string> = {
  curitiba: 'be2f9587-d2ce-4bf2-9732-3184c7c3a2c4', // IDM PSI #20 - Curitiba (19/09/2026)
};

// WhatsApp de cada vendedor (com DDI 55, só dígitos) — usado pra redirecionar
// o aluno assim que o pagamento é confirmado, com uma mensagem pronta de
// "finalizei a matrícula", pedido explícito do dono do produto. "direto" e
// "promo" vão pro WhatsApp do financeiro (disp3/"Financeiro IDM"), já que
// não tem consultora dona pra assumir a conversa.
const VENDEDOR_WHATSAPP: Record<string, string> = {
  helen: '5511965781940',
  'helen-black': '5511965781940',
  direto: '5511976736081',
  promo: '5511976736081',
  '997': '5511976736081',
  '15x50': '5511976736081',
  curitiba: '5511976736081',
  '1000x15': '5511976736081',
  '125x18': '5511976736081',
};

// ─── Planos de preço por slug ───────────────────────────────────────────────
// Quantidade de parcelas do cartão parcelado varia por plano (cartaoMaxParcelas)
// -- boleto/recorrente são sempre 15x -- só o valor muda. "promo"
// (2026-09-04): condição antiga reativada pra uma venda específica (R$997 à
// vista, R$110/mês nas demais formas), em vez do padrão atual (R$1.500/R$150).
// "997" (2026-09-04): oferta específica pra um lead que pediu por WhatsApp
// pra pagar à vista NO CARTÃO em vez de PIX (que o /promo já oferecia) --
// cartão em parcela única (1x), sem opção de parcelar, PIX, boleto ou
// recorrente.
//
// cartaoBase (2026-09-04) é DIFERENTE de avista de propósito: é o valor que
// alimenta o Card Payment Brick pra calcular o parcelamento -- não pode ser
// o preço com desconto do PIX/à vista, senão os juros da MP incidem sobre um
// valor menor do que deveriam e a parcela de 12x fica abaixo do anunciado.
// Os valores de "padrao"/"promo" foram achados no simulador de taxas do
// próprio Mercado Pago (Cobrar > Link de pagamento > "Detalhes do
// parcelamento"), conferidos pelo dono do produto: "promo" preço-base
// R$1.080,00 -> 12x de R$109,90 (bate com o anunciado "12x de R$110");
// "padrao" preço-base R$1.474,10 -> 12x de R$150,00 (bate exato). "997" não
// tem esse problema -- 1x não tem juros, então cartaoBase = avista = 997.
// "15x50" (2026-09-08): venda pontual da Camila -- ex-aluna refazendo a
// turma, pai dela paga a parcela pela metade (R$50 em vez de R$100). Só
// boleto recorrente (Asaas, 15x) -- sem PIX/cartão/bolsa, mesmo esquema do
// FORMAS_PERMITIDAS do /997. avista/cartaoBase não são usados de verdade
// (formas ocultas por FORMAS_PERMITIDAS abaixo), mantidos só por
// consistência de tipo.
// "1000x15" (2026-09-29): venda pontual pedida pelo dono -- cartão em 15x
// FIXAS de R$83,89 (não é um teto "até 15x", é a única opção), sem PIX,
// boleto, recorrente ou bolsa (FORMAS_PERMITIDAS abaixo). cartaoBase=1000
// achado do mesmo jeito que "padrao"/"promo": simulador de taxas do próprio
// Mercado Pago (Cobrar > Link de pagamento), conferido pelo dono -- preço-base
// R$1.000,00 -> 15x de R$83,89 (R$1.258,30 no cartão do aluno, R$950,20
// líquido). cartaoMinParcelas = cartaoMaxParcelas trava o Brick em 15x só,
// sem opção de escolher menos parcelas (ver uso de cartaoMinParcelas abaixo).
// "125x18" (2026-10-07): venda pontual -- boleto Asaas, 1 entrada + 17
// parcelas mensais de R$125 (18 cobranças no total), sem PIX/cartão/bolsa
// (FORMAS_PERMITIDAS abaixo). boletoParcelas sobrescreve o padrão de 15x do
// boleto (ver p_num_parcelas na chamada da RPC e o uso de
// alunos.total_mensalidades em matricula-pagamento-criar) -- mesmo mecanismo
// que cartaoMaxParcelas já usava pro cartão, generalizado pro boleto nesse
// pedido. avista/cartaoBase não são usados de verdade (forma oculta por
// FORMAS_PERMITIDAS), mantidos só por consistência de tipo.
// "helen-black" (2026-11-24): Black IDM, oferta de Black Friday do Rodrygo.
// PIX R$1.500, boleto 15x R$139, cartão 12x R$139 (pedido do Pedro: mesma
// parcela do boleto). Conferido na API de parcelamento do próprio MP
// (payment_methods/installments, taxa 12x = 22,11%): base R$1.365,98 -> 12x
// de R$139,00 exatos (R$1.668 no cartão do aluno). Travado em 12x
// (cartaoMinParcelas) porque com essa base o cartão 1x sairia mais barato
// que o PIX.
const PLANOS: Record<string, { avista: number; parcela: number; cartaoBase: number; cartaoMaxParcelas: number; cartaoMinParcelas?: number; boletoParcelas?: number }> = {
  padrao: { avista: 1500, parcela: 150, cartaoBase: 1474.10, cartaoMaxParcelas: 12 },
  promo: { avista: 997, parcela: 110, cartaoBase: 1080, cartaoMaxParcelas: 12 },
  '997': { avista: 997, parcela: 997, cartaoBase: 997, cartaoMaxParcelas: 1 },
  '15x50': { avista: 750, parcela: 50, cartaoBase: 750, cartaoMaxParcelas: 12 },
  '1000x15': { avista: 1000, parcela: 83.89, cartaoBase: 1000, cartaoMaxParcelas: 15, cartaoMinParcelas: 15 },
  '125x18': { avista: 125, parcela: 125, cartaoBase: 125, cartaoMaxParcelas: 1, boletoParcelas: 18 },
  'helen-black': { avista: 1500, parcela: 139, cartaoBase: 1365.98, cartaoMaxParcelas: 12, cartaoMinParcelas: 12 },
};

const planoDoSlug = (slug: string): keyof typeof PLANOS => {
  const s = slug.toLowerCase();
  return (s in PLANOS) ? (s as keyof typeof PLANOS) : 'padrao';
};

// Slugs cuja tela de pagamento (§3) mostra só um subconjunto das formas --
// undefined/ausente = todas (comportamento padrão). "997": só cartão de
// crédito (sem PIX, boleto, recorrente ou bolsa). "15x50": só boleto
// recorrente (sem PIX, cartão ou bolsa).
const FORMAS_PERMITIDAS: Record<string, FormaPagamentoPermitida[] | undefined> = {
  // Pedido do Pedro 22/10/2026: link so-cartao pra recuperar venda que travou
  // na etapa do cartao (ex: Ana Paula Ramos) -- mesmo plano "padrao" (R$150 x
  // 12, cartaoMaxParcelas herdado dali porque 'helen-cartao' nao esta em
  // PLANOS e planoDoSlug cai em 'padrao'), so que sem PIX/boleto/recorrente/
  // bolsa pra nao confundir quem so quer pagar no cartao.
  'helen-cartao': ['cartao_parcelado'],
  '997': ['cartao_parcelado'],
  '15x50': ['boleto'],
  '1000x15': ['cartao_parcelado'],
  '125x18': ['boleto'],
  'helen-black': ['avista', 'cartao_parcelado', 'boleto'],
};

// Forma aceita pela RPC matricula_time_comercial_criar. Desde 2026-09-03,
// 'cartao' (parcelado, 1 transação só) e 'cartao_recorrente' (assinatura,
// 12 cobranças mensais reais) gravam valores DIFERENTES em
// alunos.forma_pagamento -- antes os dois gravavam só 'cartao', e não dava
// pra saber depois qual era qual (nem pra parcelasAluno.ts tratar direito:
// parcelado pré-marca as 12 parcelas como pagas, recorrente não pode).
type FormaPagamento = 'avista' | 'cartao' | 'cartao_recorrente' | 'boleto' | 'bolsa';

type MetodoPagamentoUI = 'avista' | 'cartao_parcelado' | 'cartao_recorrente' | 'boleto' | 'bolsa';

const formaRpcDe = (m: MetodoPagamentoUI): FormaPagamento =>
  m === 'cartao_parcelado' ? 'cartao' : m;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const formatCPF = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
};

const formatCEP = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 8);
  return d.replace(/(\d{5})(\d)/, '$1-$2');
};

// Achado real 2026-11-12 (dono do produto): aluna cadastrada com CPF de
// dígito verificador inválido (11 números, mas não é um CPF que existe) --
// passava direto pelo formulário (só checava length===11) e só travava horas
// depois na Asaas, no meio da geração do boleto, sem conseguir dar baixa
// nisso sem contato manual com a aluna. Valida o dígito verificador de
// verdade aqui, igual a Receita Federal calcula, pra nunca mais deixar um
// CPF inválido passar da tela de matrícula.
const cpfValido = (v: string) => {
  const d = v.replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false; // 11 dígitos repetidos (111.111.111-11 etc) nunca é CPF válido
  const digitos = d.split('').map(Number);
  const calcDigito = (fatorInicial: number) => {
    const soma = digitos.slice(0, fatorInicial - 1).reduce((acc, num, i) => acc + num * (fatorInicial - i), 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  // Achado real 16/11/2026 (Pedro/Helen: "toda venda no cartão dá erro"):
  // fatorInicial estava 11/12 em vez de 10/11 -- pegava 10 dígitos pra calcular
  // o 1º dígito verificador (devia pegar só os 9 primeiros), rejeitando quase
  // todo CPF válido desde que essa validação entrou no ar (12/11/2026). Ninguém
  // passava da ficha; 0 chamada pro backend de pagamento em 24h confirmou.
  return calcDigito(10) === digitos[9] && calcDigito(11) === digitos[10];
};

// ─── Telas auxiliares ───────────────────────────────────────────────────────────

function ScreenLinkInvalido() {
  return (
    <div className="idm-matricula">
      <div id="error-screen" className="show">
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', color: 'var(--navy)', marginBottom: 12 }}>
          Link inválido
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9375rem' }}>
          Este link de matrícula não é reconhecido.<br />Confirme o link com a equipe do Instituto Despertamente.
        </p>
      </div>
    </div>
  );
}

function PreMatriculaSucesso({ nome, data }: { nome: string; data: string }) {
  const dataFmt = (() => {
    if (!data) return '';
    const [ano, mes, dia] = data.split('-');
    return dia && mes && ano ? `${dia}/${mes}/${ano}` : '';
  })();
  const primeiroNome = nome.trim().split(/\s+/)[0] || '';
  return (
    <div className="idm-matricula">
      <div id="error-screen" className="show">
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', color: 'var(--navy)', marginBottom: 12 }}>
          Pré-matrícula confirmada{primeiroNome ? `, ${primeiroNome}` : ''}! 🎉
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9375rem', maxWidth: 480, margin: '0 auto' }}>
          Seus dados já foram registrados e o contrato de matrícula está sendo enviado por e-mail
          para assinatura eletrônica.<br /><br />
          A cobrança da entrada será enviada automaticamente{dataFmt ? <> perto do dia <strong>{dataFmt}</strong></> : ' na data programada'} —
          não é preciso fazer nada agora além de assinar o contrato quando ele chegar.
        </p>
      </div>
    </div>
  );
}

// ─── Step de pagamento (Mercado Pago) ───────────────────────────────

type MetodoCobravel = Exclude<MetodoPagamentoUI, 'bolsa'>;

const SUPABASE_FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;

const LABEL_METODO: Record<MetodoCobravel, string> = {
  avista: 'PIX à vista',
  cartao_parcelado: 'Cartão (1x a 12x)',
  cartao_recorrente: 'Cartão recorrente (assinatura mensal)',
  boleto: 'Boleto bancário',
};

const ICONE_METODO: Record<MetodoCobravel, string> = {
  avista: '⚡',
  cartao_parcelado: '💳',
  cartao_recorrente: '💳',
  boleto: '📄',
};

function StatusPagamentoBadge({ status }: { status: string }) {
  const map: Record<string, { texto: string; cor: string; bg: string }> = {
    approved: { texto: 'Aprovado', cor: '#1A5C2A', bg: '#E9F5EC' },
    authorized: { texto: 'Assinatura ativa', cor: '#1A5C2A', bg: '#E9F5EC' },
    pending: { texto: 'Pendente', cor: '#8A6100', bg: '#FFF6DF' },
    in_process: { texto: 'Em análise', cor: '#8A6100', bg: '#FFF6DF' },
    rejected: { texto: 'Recusado', cor: 'var(--error)', bg: '#FFF0F0' },
  };
  const info = map[status] ?? { texto: status, cor: 'var(--text-muted)', bg: 'var(--surface-alt)' };
  return (
    <span
      style={{
        display: 'inline-block', padding: '4px 12px', borderRadius: 999,
        fontSize: '0.75rem', fontWeight: 600, color: info.cor, background: info.bg,
      }}
    >
      {info.texto}
    </span>
  );
}

const fmtBRL = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function PagamentoStep({
  alunoId, nome, email, cpf, metodoInicial, vendedorWhatsapp, plano, formasPermitidas,
}: {
  alunoId: string;
  nome: string;
  email: string;
  cpf: string;
  metodoInicial: MetodoCobravel;
  vendedorWhatsapp: string;
  plano: { avista: number; parcela: number; cartaoBase: number; cartaoMaxParcelas: number; cartaoMinParcelas?: number };
  formasPermitidas?: FormaPagamentoPermitida[];
}) {
  const [metodo, setMetodo] = useState<MetodoCobravel>(metodoInicial);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [erro, setErro] = useState('');
  const [processando, setProcessando] = useState(false);

  // Pix (usado tanto por 'avista' quanto pela 1ª parcela de 'boleto' — mesma
  // UI de QR code/polling, só muda o valor e o texto ao redor)
  // `avista` traz QR (Pix do Mercado Pago); `boleto` traz boletoUrl/barcode
  // (Efí, desde 27/11/2026). Um estado só porque o polling de status e o
  // fluxo da tela são os mesmos -- muda o que se mostra, não a mecânica.
  const [pix, setPix] = useState<{
    qrCodeBase64: string | null;
    qrCode: string | null;
    paymentId: string | number;
    boletoUrl?: string | null;
    barcode?: string | null;
    vencimento?: string | null;
  } | null>(null);
  const [pixStatus, setPixStatus] = useState<'pending' | 'approved' | 'timeout'>('pending');
  const pixPollRef = useRef<{ tentativas: number; timer: ReturnType<typeof setInterval> | null }>({ tentativas: 0, timer: null });

  // Cartão (parcelado/recorrente)
  const [cardResultado, setCardResultado] = useState<{ status: string; statusDetail?: string; paymentId?: string | number } | null>(null);
  const cardPollRef = useRef<{ tentativas: number; timer: ReturnType<typeof setInterval> | null }>({ tentativas: 0, timer: null });
  const brickContainerRef = useRef<HTMLDivElement>(null);
  const brickControllerRef = useRef<any>(null);
  const pixRequestedRef = useRef(false);
  // Qual método gerou o Pix atualmente exibido — precisa saber pra decidir o
  // texto/valor certo (avista=R$1.500 à vista, boleto=R$150 = 1ª parcela).
  const pixMetodoRef = useRef<MetodoCobravel | null>(null);

  const nomeParts = nome.trim().split(/\s+/);
  const payerFirstName = nomeParts[0] || 'Aluno';
  const payerLastName = nomeParts.slice(1).join(' ') || payerFirstName;

  // ── Carrega a public key de teste (via edge function, ver mp-public-key) ────
  useEffect(() => {
    fetch(`${SUPABASE_FUNCTIONS_URL}/mp-public-key`)
      .then(r => r.json())
      .then(d => setPublicKey(d.publicKey ?? null))
      .catch(() => setErro('Não foi possível carregar o módulo de pagamento. Recarregue a página.'));
  }, []);

  // ── PIX: cria a cobrança assim que 'avista' ou 'boleto' fica ativo ──────────
  // 'boleto' também cobra via PIX agora (1ª parcela, R$150) — mesma rota/
  // resposta do 'avista' (R$1.500), só muda `forma` no body e o texto na UI.
  useEffect(() => {
    if ((metodo !== 'avista' && metodo !== 'boleto') || pixRequestedRef.current) return;
    pixRequestedRef.current = true;
    pixMetodoRef.current = metodo;
    setProcessando(true);
    setErro('');

    fetch(`${SUPABASE_FUNCTIONS_URL}/matricula-pagamento-criar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        alunoId, forma: metodo,
        payerEmail: email, payerFirstName, payerLastName, payerCpf: cpf,
      }),
    })
      .then(r => r.json())
      .then(d => {
        setProcessando(false);
        if (!d.ok) {
          setErro(d.erro || (metodo === 'boleto' ? 'Não foi possível gerar o boleto.' : 'Não foi possível gerar o Pix.'));
          pixRequestedRef.current = false;
          return;
        }
        setPix({
          qrCodeBase64: d.qrCodeBase64 ?? null,
          qrCode: d.qrCode ?? null,
          paymentId: d.paymentId,
          boletoUrl: d.boletoUrl ?? null,
          barcode: d.barcode ?? null,
          vencimento: d.vencimento ?? null,
        });
      })
      .catch(() => { setProcessando(false); setErro('Erro ao gerar o Pix. Tente novamente.'); pixRequestedRef.current = false; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metodo]);

  // ── PIX: polling do status (a cada 4s, até 60 tentativas / ~4min) ───────────
  useEffect(() => {
    if (!pix || pixStatus !== 'pending') return;
    // Boleto não: ele compensa em D+1 a D+3, então 60 tentativas em 4
    // minutos só terminariam em "timeout" -- um alarme falso pra algo que
    // está correto. A baixa chega pelo efi-webhook, e o aluno recebe a
    // confirmação por WhatsApp quando cair.
    if (pix.boletoUrl) return;

    const poll = () => {
      pixPollRef.current.tentativas += 1;
      fetch(`${SUPABASE_FUNCTIONS_URL}/matricula-pagamento-criar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkStatus: true, paymentId: pix.paymentId }),
      })
        .then(r => r.json())
        .then(d => {
          if (d.ok && d.status === 'approved') {
            setPixStatus('approved');
            if (pixPollRef.current.timer) clearInterval(pixPollRef.current.timer);
            return;
          }
          if (pixPollRef.current.tentativas >= 60) {
            setPixStatus('timeout');
            if (pixPollRef.current.timer) clearInterval(pixPollRef.current.timer);
          }
        })
        .catch(() => {});
    };

    pixPollRef.current.timer = setInterval(poll, 4000);
    return () => { if (pixPollRef.current.timer) clearInterval(pixPollRef.current.timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pix, pixStatus]);

  // ── Cartão parcelado: mesmo polling de segurança do Pix (a cada 4s, até
  // ~4min) quando a MP devolve "em análise"/"pendente" em vez de aprovar na
  // hora (comum em revisão antifraude). Achado real 2026-11-12 (dono do
  // produto): sem isso, a única forma de saber que aprovou depois era o
  // webhook do Mercado Pago -- se ele falhar/atrasar, a venda fica num limbo
  // sem ninguém saber que já foi. Só cartao_parcelado (paymentId numérico da
  // MP) -- cartao_recorrente usa preapproval, que checkStatus não cobre.
  useEffect(() => {
    if (metodo !== 'cartao_parcelado') return;
    if (!cardResultado?.paymentId || !['in_process', 'pending'].includes(cardResultado.status)) return;

    const poll = () => {
      cardPollRef.current.tentativas += 1;
      fetch(`${SUPABASE_FUNCTIONS_URL}/matricula-pagamento-criar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkStatus: true, paymentId: cardResultado.paymentId }),
      })
        .then(r => r.json())
        .then(d => {
          if (d.ok && d.status && d.status !== cardResultado.status) {
            setCardResultado(prev => prev ? { ...prev, status: d.status, statusDetail: d.statusDetail } : prev);
          }
          if (d.ok && (d.status === 'approved' || d.status === 'rejected')) {
            if (cardPollRef.current.timer) clearInterval(cardPollRef.current.timer);
            return;
          }
          if (cardPollRef.current.tentativas >= 60 && cardPollRef.current.timer) {
            clearInterval(cardPollRef.current.timer);
          }
        })
        .catch(() => {});
    };

    cardPollRef.current.timer = setInterval(poll, 4000);
    return () => { if (cardPollRef.current.timer) clearInterval(cardPollRef.current.timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metodo, cardResultado?.paymentId, cardResultado?.status]);

  // ── WhatsApp do vendedor assim que o pagamento confirma ─────────────────────
  // (PIX aprovado, ou cartão aprovado/em análise) -- pedido explícito do dono
  // do produto após o teste real mostrar que a página só ficava parada na
  // tela de sucesso sem indicar o próximo passo pro aluno. Redireciona
  // automaticamente depois de um tempinho, e também mostra um botão manual
  // (fallback caso o navegador bloqueie o redirect automático, ou o aluno
  // feche a aba antes de acontecer).
  const waUrl = useMemo(() => {
    const primeiroNome = nome.trim().split(/\s+/)[0] || 'Aluno';
    const mensagem = `Olá! Sou ${primeiroNome} e acabei de finalizar minha matrícula e o pagamento na Formação em Psicanálise. 🎉`;
    return `https://wa.me/${vendedorWhatsapp}?text=${encodeURIComponent(mensagem)}`;
  }, [nome, vendedorWhatsapp]);

  const cartaoOk = cardResultado && ['approved', 'authorized', 'in_process', 'pending'].includes(cardResultado.status);
  const pagamentoConfirmado = pixStatus === 'approved' || Boolean(cartaoOk);

  const redirectRef = useRef(false);
  useEffect(() => {
    if (!pagamentoConfirmado || redirectRef.current) return;
    redirectRef.current = true;
    const timer = setTimeout(() => { window.location.href = waUrl; }, 2500);
    return () => clearTimeout(timer);
  }, [pagamentoConfirmado, waUrl]);

  // ── Cartão (parcelado/recorrente): monta o Card Payment Brick da MP ─────────
  useEffect(() => {
    if (metodo !== 'cartao_parcelado' && metodo !== 'cartao_recorrente') return;
    if (!publicKey) return;

    let cancelado = false;

    const montarBrick = async () => {
      if (!brickContainerRef.current) return;
      if (brickControllerRef.current) {
        await brickControllerRef.current.unmount().catch(() => {});
        brickControllerRef.current = null;
      }
      if (cancelado) return;

      const mp = new window.MercadoPago(publicKey, { locale: 'pt-BR' });
      const bricksBuilder = mp.bricks();
      // 'cartao_parcelado': a base do calculo tem que ser plano.cartaoBase --
      // NUNCA "parcela * parcelas" (isso fazia a MP aplicar juros EM CIMA de
      // um total ja multiplicado, achado real 2026-09-04) e NUNCA plano.avista
      // (esse e o preco com desconto do PIX/a vista -- o cartao usa o preco
      // "cheio", sem o desconto, senao os juros da MP incidem sobre um valor
      // menor do que deveriam e a parcela de 12x fica abaixo do anunciado).
      // Ver comentario em PLANOS (topo do arquivo) sobre como esse valor foi
      // calculado. 'cartao_recorrente' nao tem esse problema -- e uma
      // assinatura (N cobrancas mensais separadas de valor fixo), nao um
      // parcelamento no cartao, entao usa plano.parcela normalmente.
      const amount = metodo === 'cartao_parcelado' ? plano.cartaoBase : plano.parcela;

      brickControllerRef.current = await bricksBuilder.create('cardPayment', brickContainerRef.current.id, {
        initialization: { amount },
        customization: {
          paymentMethods: {
            // 1x a plano.cartaoMaxParcelas, sempre calculado pela MP a partir
            // do valor a vista/cheio -- inclui a opcao "1x sem juros" alem do
            // parcelamento com juros. Planos com cartaoMaxParcelas=1 (ex:
            // "997") travam em pagamento unico -- o menu de parcelas so
            // aparece quando existe mais de uma opcao (por isso ficava
            // invisivel antes, com min=max=12 fixo). cartaoMinParcelas
            // (2026-09-29, plano "1000x15"): quando definido e igual ao
            // maxInstallments, trava o Brick numa quantidade FIXA de
            // parcelas -- o menu nem aparece, só existe a opção anunciada.
            maxInstallments: metodo === 'cartao_parcelado' ? plano.cartaoMaxParcelas : 1,
            minInstallments: metodo === 'cartao_parcelado' ? (plano.cartaoMinParcelas ?? 1) : 1,
          },
        },
        callbacks: {
          onReady: () => {},
          onError: (error: unknown) => {
            console.error('[PagamentoStep] Card Brick erro', error);
            setErro('Erro ao carregar o formulário de cartão. Recarregue a página.');
          },
          onSubmit: (cardFormData: any) => new Promise<void>((resolve, reject) => {
            setProcessando(true);
            setErro('');
            setCardResultado(null);

            fetch(`${SUPABASE_FUNCTIONS_URL}/matricula-pagamento-criar`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                alunoId,
                forma: metodo,
                cardToken: cardFormData.token,
                installments: cardFormData.installments,
                // Valor final COM os juros da parcela escolhida, calculado
                // pela propria Brick a partir do amount a vista -- so usado
                // pelo backend em cartao_parcelado (cartao_recorrente ignora,
                // usa plano.parcela fixo por cobranca mensal).
                transactionAmount: cardFormData.transaction_amount,
                paymentMethodId: cardFormData.payment_method_id,
                payerEmail: cardFormData.payer?.email || email,
                payerFirstName, payerLastName,
                payerCpf: cardFormData.payer?.identification?.number || cpf,
              }),
            })
              .then(r => r.json())
              .then(d => {
                setProcessando(false);
                if (!d.ok) {
                  setErro(d.erro || 'Pagamento não autorizado. Tente outro cartão.');
                  reject(new Error(d.erro || 'rejeitado'));
                  return;
                }
                if (metodo === 'cartao_recorrente') {
                  setCardResultado({ status: d.status });
                  if (d.status === 'authorized' || d.status === 'pending') { resolve(); }
                  else { setErro('Assinatura não autorizada. Tente outro cartão.'); reject(new Error('nao autorizado')); }
                  return;
                }
                setCardResultado({ status: d.status, statusDetail: d.statusDetail, paymentId: d.paymentId });
                if (d.status === 'approved' || d.status === 'in_process' || d.status === 'pending') {
                  resolve();
                } else {
                  setErro(mensagemRecusa(d.statusDetail));
                  reject(new Error(d.statusDetail || 'recusado'));
                }
              })
              .catch(err => {
                setProcessando(false);
                setErro('Erro ao processar pagamento. Tente novamente.');
                reject(err);
              });
          }),
        },
      });
    };

    if (!window.MercadoPago) {
      const script = document.createElement('script');
      script.src = 'https://sdk.mercadopago.com/js/v2';
      script.onload = montarBrick;
      document.body.appendChild(script);
    } else {
      montarBrick();
    }

    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metodo, publicKey]);

  const trocarMetodo = (novo: MetodoCobravel) => {
    setErro('');
    setCardResultado(null);
    if (brickControllerRef.current) { brickControllerRef.current.unmount().catch(() => {}); brickControllerRef.current = null; }
    // Trocando de/para avista ou boleto: o Pix já gerado (se algum) era pro
    // método anterior (valor diferente) — descarta pra gerar um novo quando
    // o novo método for avista/boleto.
    if (novo !== pixMetodoRef.current) {
      if (pixPollRef.current.timer) { clearInterval(pixPollRef.current.timer); pixPollRef.current.timer = null; }
      pixPollRef.current.tentativas = 0;
      pixRequestedRef.current = false;
      pixMetodoRef.current = null;
      setPix(null);
      setPixStatus('pending');
    }
    setMetodo(novo);
  };

  // Cartão recorrente liberado em 2026-09-03 -- todas as formas ficam
  // disponíveis na troca de método (o aluno pode cair pro parcelado se a
  // recorrente falhar, por exemplo) -- exceto em slugs com oferta restrita
  // (ex: "997", só cartão), onde formasPermitidas filtra as demais.
  const metodosTroca = (Object.keys(LABEL_METODO) as MetodoCobravel[])
    .filter(m => !formasPermitidas || formasPermitidas.includes(m));

  // Rótulo do cartão parcelado depende do plano -- "997" trava em 1x, não
  // faz sentido anunciar "1x a 12x" nesse caso; "1000x15" trava em 15x fixas
  // (cartaoMinParcelas === cartaoMaxParcelas), idem.
  const parcelasFixas = plano.cartaoMinParcelas != null && plano.cartaoMinParcelas === plano.cartaoMaxParcelas;
  const labelMetodo: Record<MetodoCobravel, string> = {
    ...LABEL_METODO,
    cartao_parcelado: plano.cartaoMaxParcelas === 1
      ? 'Cartão de crédito (à vista)'
      : parcelasFixas
        ? `Cartão de crédito (${plano.cartaoMaxParcelas}x fixas)`
        : LABEL_METODO.cartao_parcelado,
  };

  return (
    <div className="pay-body" style={{ padding: 0 }}>
      <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }}>
        Matrícula registrada. Agora é só concluir o pagamento — <strong style={{ color: 'var(--text)' }}>{labelMetodo[metodo]}</strong>.
      </p>

      {/* ── Troca de método sem perder a matrícula já criada ── */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 'var(--space-5)' }}>
        {metodosTroca.map(m => (
          <button
            key={m}
            type="button"
            onClick={() => trocarMetodo(m)}
            style={{
              padding: '8px 14px', fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.04em',
              border: `1.5px solid ${metodo === m ? 'var(--navy)' : 'var(--border)'}`,
              background: metodo === m ? 'var(--navy)' : '#fff',
              color: metodo === m ? '#F5F0E4' : 'var(--text)',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <span>{ICONE_METODO[m]}</span> {labelMetodo[m]}
          </button>
        ))}
      </div>

      {erro && (
        <div style={{ background: '#FFF5F5', borderLeft: '3px solid var(--error)', color: 'var(--error)', fontSize: '0.875rem', padding: '12px 16px', marginBottom: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <XCircle className="h-4 w-4 flex-shrink-0" /> {erro}
        </div>
      )}

      {/* ── PIX (avista = R$1.500 à vista; boleto = 1ª parcela de R$150) ── */}
      {(metodo === 'avista' || metodo === 'boleto') && (
        <div className="pix-container">
          {!pix && processando && (
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Loader2 className="h-4 w-4 animate-spin" /> Gerando o {metodo === 'boleto' ? 'boleto' : 'Pix'}...
            </p>
          )}
          {pix && (
            <>
              <div className="pix-amount-badge">
                <span className="pix-amount-label">{metodo === 'avista' ? 'Total à vista' : '1ª parcela (boleto)'}</span>
                <span className="pix-amount-value">R$ {metodo === 'avista' ? fmtBRL(plano.avista) : fmtBRL(plano.parcela)}</span>
              </div>

              {/* Boleto da Efí não tem QR: o que o aluno precisa é do próprio
                  boleto e da linha digitável. QR só no Pix do 'avista'. */}
              <div className="qr-wrapper">
                {pixStatus === 'approved' ? (
                  <CheckCircle2 className="h-14 w-14" style={{ color: '#1A5C2A' }} />
                ) : pix.boletoUrl ? (
                  <a
                    href={pix.boletoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-submit"
                    style={{ display: 'inline-flex', textDecoration: 'none' }}
                  >
                    <span className="btn-text">Abrir boleto</span>
                  </a>
                ) : pix.qrCodeBase64 ? (
                  <img src={`data:image/png;base64,${pix.qrCodeBase64}`} alt="QR Code Pix" />
                ) : null}
              </div>

              <StatusPagamentoBadge status={pixStatus === 'timeout' ? 'pending' : pixStatus} />

              {pixStatus === 'pending' && (pix.qrCode || pix.barcode) && (
                <>
                  <div className="pix-code-wrap">
                    <p className="pix-code-label">
                      {pix.barcode ? 'Linha digitável do boleto' : 'Código Pix copia e cola'}
                    </p>
                    <div className="pix-code-box">
                      <div className="pix-code-input">
                        <QrCode className="h-3.5 w-3.5" style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px' }} />
                        {pix.barcode ?? pix.qrCode}
                      </div>
                      <button
                        type="button"
                        className="btn-copy"
                        onClick={() => navigator.clipboard?.writeText(pix.barcode ?? pix.qrCode ?? '')}
                      >
                        <Copy className="h-3.5 w-3.5" style={{ display: 'inline', marginRight: 4, verticalAlign: '-2px' }} />
                        Copiar
                      </button>
                    </div>
                  </div>
                  {/* Boleto não confirma em segundos como o Pix: compensa em
                      D+1 a D+3. Dizer "aguardando confirmação" aqui prenderia
                      o aluno numa tela que não vai mudar. */}
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                    {pix.barcode
                      ? `Pague até ${pix.vencimento ? new Date(`${pix.vencimento}T12:00:00`).toLocaleDateString('pt-BR') : 'o vencimento'}. A confirmação leva até 3 dias úteis — você pode fechar esta página.`
                      : 'Aguardando confirmação do pagamento...'}
                  </p>
                </>
              )}
              {pixStatus === 'timeout' && (
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', lineHeight: 1.6, textAlign: 'center', maxWidth: 360 }}>
                  Ainda não identificamos o pagamento — sua matrícula já foi registrada, o PIX pode
                  levar alguns minutos para confirmar, você pode fechar esta página.
                </p>
              )}
              {pixStatus === 'approved' && (
                <>
                  <p style={{ fontSize: '0.9375rem', color: 'var(--text)', fontWeight: 600 }}>
                    Pagamento confirmado!{metodo === 'boleto' ? ` As próximas ${(plano.boletoParcelas ?? 15) - 1} parcelas serão geradas e enviadas automaticamente por WhatsApp/e-mail, um boleto por mês.` : ''}
                  </p>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                    Redirecionando para o WhatsApp da sua consultora em instantes...
                  </p>
                  <a href={waUrl} className="btn-submit" style={{ marginTop: 'var(--space-3)', display: 'inline-flex' }}>
                    <span className="btn-text">Voltar a falar com a consultora</span>
                  </a>
                </>
              )}
              {metodo === 'boleto' && pixStatus !== 'approved' && (
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', lineHeight: 1.6, textAlign: 'center', maxWidth: 380 }}>
                  Esta é a 1ª parcela (ato de matrícula). As próximas {(plano.boletoParcelas ?? 15) - 1} parcelas chegam
                  automaticamente por WhatsApp/e-mail, uma por mês, com boleto ou PIX à sua escolha.
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Cartão (parcelado/recorrente) ── */}
      {(metodo === 'cartao_parcelado' || metodo === 'cartao_recorrente') && (
        <div>
          <div className="pix-amount-badge" style={{ marginBottom: 'var(--space-4)' }}>
            <span className="pix-amount-label">
              {metodo === 'cartao_parcelado'
                ? (plano.cartaoMaxParcelas === 1
                    ? 'Valor no cartão (à vista)'
                    : parcelasFixas
                      ? `Valor no cartão (${plano.cartaoMaxParcelas}x fixas)`
                      : `Valor no cartão (parcele de 1x a ${plano.cartaoMaxParcelas}x abaixo)`)
                : 'Cobrança mensal (assinatura, 15x)'}
            </span>
            <span className="pix-amount-value">
              R$ {fmtBRL(metodo === 'cartao_parcelado' ? plano.cartaoBase : plano.parcela)}
            </span>
          </div>
          {metodo === 'cartao_parcelado' && plano.cartaoMaxParcelas > 1 && (
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }}>
              Escolha a quantidade de parcelas no campo abaixo — o valor de cada parcela (com os juros do cartão, quando houver) aparece no próprio menu.
              {(!formasPermitidas || formasPermitidas.includes('avista')) && ` Pagando à vista no PIX o valor é R$ ${fmtBRL(plano.avista)}.`}
            </p>
          )}
          {!publicKey && (
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Loader2 className="h-4 w-4 animate-spin" /> Carregando...
            </p>
          )}
          <div id="cardPaymentBrick_container" ref={brickContainerRef} />
          {processando && (
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
              <Loader2 className="h-4 w-4 animate-spin" /> Processando pagamento...
            </p>
          )}
          {cardResultado && ['approved', 'authorized', 'pending', 'in_process'].includes(cardResultado.status) && (
            <div style={{ textAlign: 'center', marginTop: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 className="h-12 w-12" style={{ color: '#1A5C2A' }} />
              <StatusPagamentoBadge status={cardResultado.status} />
              <p style={{ fontSize: '0.9375rem', color: 'var(--text)' }}>
                {metodo === 'cartao_recorrente'
                  ? 'Assinatura mensal ativada com sucesso.'
                  : 'Pagamento processado. Sua matrícula está confirmada.'}
              </p>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                Redirecionando para o WhatsApp da sua consultora em instantes...
              </p>
              <a href={waUrl} className="btn-submit" style={{ display: 'inline-flex' }}>
                <span className="btn-text">Voltar a falar com a consultora</span>
              </a>
            </div>
          )}
        </div>
      )}

      <p className="pay-footer-note">
        <span className="lock-icon">🔒</span> Seus dados são protegidos com criptografia SSL.
      </p>
    </div>
  );
}

function mensagemRecusa(statusDetail?: string) {
  const map: Record<string, string> = {
    cc_rejected_insufficient_amount: 'Saldo/limite insuficiente.',
    cc_rejected_bad_filled_security_code: 'CVV incorreto.',
    cc_rejected_bad_filled_date: 'Data de validade incorreta.',
    cc_rejected_bad_filled_card_number: 'Número do cartão incorreto.',
    cc_rejected_call_for_authorize: 'Cartão exige autorização — ligue para a operadora.',
    cc_rejected_card_disabled: 'Cartão desabilitado. Ligue para a operadora ou use outro cartão.',
    cc_rejected_duplicated_payment: 'Pagamento duplicado.',
    cc_rejected_high_risk: 'Pagamento recusado por segurança.',
    cc_rejected_max_attempts: 'Excedeu o número de tentativas. Use outro cartão.',
    cc_rejected_other_reason: 'Pagamento recusado pelo emissor do cartão.',
  };
  return (statusDetail && map[statusDetail]) || 'Pagamento recusado. Tente outro cartão ou outra forma de pagamento.';
}

// ─── Main Component ───────────────────────────────────────────────────────────

type FormState = DadosPessoais & DadosEndereco & {
  vencimentoRadio: VencimentoRadio;
  dia_vencimento_outro: string;
  codigo_bolsa: string;
  bolsaValidada: boolean;
  declaracao: boolean;
  data_primeira_cobranca: string;
};

export default function MatriculaTimeComercial({ preMatricula = false }: { preMatricula?: boolean } = {}) {
  const { vendedor: slug } = useParams<{ vendedor: string }>();
  const nomeVendedor = slug ? VENDEDORES[slug.toLowerCase()] : undefined;
  const plano = PLANOS[slug ? planoDoSlug(slug) : 'padrao'];
  // Pré-matrícula: só boleto (é a única forma que dá pra "programar" sem
  // cobrar na hora) -- ignora o FORMAS_PERMITIDAS do slug nesse caso.
  const formasPermitidas: FormaPagamentoPermitida[] | undefined =
    preMatricula ? ['boleto'] : (slug ? FORMAS_PERMITIDAS[slug.toLowerCase()] : undefined);

  useEffect(() => { ensurePoppinsFontLoaded(); }, []);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [preMatriculaFeita, setPreMatriculaFeita] = useState(false);
  const [alunoId, setAlunoId] = useState<string | null>(null);
  const [erro, setErro] = useState('');

  const [form, setForm] = useState<FormState>({
    nome: '', email: '', whatsapp: '', cpf: '', rg: '', sexo: '',
    nascDia: '', nascMes: '', nascAno: '',
    pais: 'Brasil', endereco: '', cep: '', cidadeEstado: '',
    vencimentoRadio: '',
    dia_vencimento_outro: '',
    codigo_bolsa: '',
    bolsaValidada: false,
    declaracao: false,
    data_primeira_cobranca: '',
  });

  const setCampo = <K extends keyof FormState>(campo: K, valor: FormState[K]) =>
    setForm(f => ({ ...f, [campo]: valor }));

  if (!nomeVendedor) return <ScreenLinkInvalido />;
  if (done) return <ObrigadoScreen nome={form.nome} />;
  if (preMatriculaFeita) return <PreMatriculaSucesso nome={form.nome} data={form.data_primeira_cobranca} />;

  // ── forma de pagamento derivada da escolha no §3 ────────────────────────────
  const formaPagamento: MetodoPagamentoUI | '' =
    form.vencimentoRadio === '' ? ''
    : form.vencimentoRadio === 'cartao_parcelado' ? 'cartao_parcelado'
    : form.vencimentoRadio === 'cartao_recorrente' ? 'cartao_recorrente'
    : form.vencimentoRadio === 'a_vista' ? 'avista'
    : form.vencimentoRadio === 'cortesia' ? 'bolsa'
    : 'boleto';

  const diaVencimentoFinal =
    form.vencimentoRadio === 'outro' ? Number(form.dia_vencimento_outro)
    : ['10', '20', '30'].includes(form.vencimentoRadio) ? Number(form.vencimentoRadio)
    : null;

  // ── Tela de cobrança: matrícula já criada, falta pagar (avista/cartão/boleto) ──
  // Não aparece em pré-matrícula -- a cobrança fica programada, não é feita
  // na hora (ver handleSubmit).
  if (!preMatricula && alunoId && formaPagamento && formaPagamento !== 'bolsa') {
    return (
      <div className="idm-matricula">
        <div className="pay-header">
          <div className="pay-header-badge">Instituto Despertamente — IDM</div>
          <h2 className="pay-header-title">Escolha a forma de pagamento</h2>
          <p className="pay-header-name">Consultor: {nomeVendedor}</p>
        </div>
        <main className="form-shell" style={{ paddingTop: 'var(--space-10)' }}>
          <PagamentoStep
            alunoId={alunoId}
            nome={form.nome.trim()}
            email={form.email.trim()}
            cpf={form.cpf.trim()}
            metodoInicial={formaPagamento as MetodoCobravel}
            vendedorWhatsapp={VENDEDOR_WHATSAPP[slug!.toLowerCase()] ?? ''}
            plano={plano}
            formasPermitidas={formasPermitidas}
          />
        </main>
      </div>
    );
  }

  // ── Validação client-side por passo ─────────────────────────────────────────
  const cpfDigits = form.cpf.replace(/\D/g, '');
  const dataNascimento = (form.nascDia && form.nascMes && form.nascAno)
    ? `${form.nascAno}-${form.nascMes}-${form.nascDia}`
    : '';

  const pessoalOk =
    form.nome.trim().length > 0 &&
    form.email.trim().length > 0 &&
    form.whatsapp.trim().length > 0 &&
    cpfValido(cpfDigits) &&
    form.rg.trim().length > 0 &&
    form.sexo.trim().length > 0 &&
    dataNascimento.length > 0;

  const enderecoOk =
    form.pais.trim().length > 0 &&
    form.cep.trim().length > 0 &&
    form.endereco.trim().length > 0 &&
    form.cidadeEstado.trim().length > 0;

  // Bug real (achado pela Helen, 16/09 ~23h): comparar com toISOString() usa
  // data em UTC, não em Brasília. De ~21h em diante (horário de Brasília), o
  // UTC já virou o dia seguinte -- então quem escolhia "amanhã" como entrada
  // caía comparando "amanhã" > "amanhã" (false), e o botão travava sem
  // explicar por quê. Precisa ser a data de HOJE em Brasília, não em UTC.
  const hojeBrasiliaIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const dataPrimeiraCobrancaOk =
    !preMatricula ||
    (form.data_primeira_cobranca.length > 0 && form.data_primeira_cobranca > hojeBrasiliaIso);

  const pagamentoOk =
    formaPagamento !== '' &&
    (formaPagamento !== 'boleto' ||
      // Os botões 10/20/30 são sempre válidos (dia 30 em fevereiro cai no último dia do
      // mês, ver dateComDiaTravado em matricula-pagamento-criar). O limite de 28 vale só
      // pro campo "Outro dia". Antes exigia <= 28 pra tudo, e o botão 30 nunca liberava.
      (diaVencimentoFinal !== null && diaVencimentoFinal >= 1 &&
        (diaVencimentoFinal <= 28 || ['10', '20', '30'].includes(form.vencimentoRadio)))) &&
    (formaPagamento !== 'bolsa' || form.codigo_bolsa.trim().length > 0) &&
    dataPrimeiraCobrancaOk;

  const podeEnviar = pessoalOk && enderecoOk && pagamentoOk && form.declaracao && !submitting;

  // ── Submissão ──────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!podeEnviar) return;
    setErro('');
    setSubmitting(true);

    try {
      const { data, error } = await (supabase as any).rpc('matricula_time_comercial_criar', {
        p_nome: form.nome.trim(),
        p_email: form.email.trim() || null,
        p_whatsapp: form.whatsapp.trim() || null,
        p_cpf: form.cpf.trim() || null,
        p_rg: form.rg.trim() || null,
        p_sexo: form.sexo || null,
        p_data_nascimento: dataNascimento || null,
        p_pais: form.pais.trim() || null,
        p_endereco: form.endereco.trim() || null,
        p_cep: form.cep.trim() || null,
        p_cidade_estado: form.cidadeEstado.trim() || null,
        p_forma_pagamento: formaRpcDe(formaPagamento as MetodoPagamentoUI),
        p_dia_vencimento: formaPagamento === 'boleto' ? diaVencimentoFinal : null,
        p_codigo_bolsa: formaPagamento === 'bolsa' ? form.codigo_bolsa.trim() : null,
        p_vendedor: SEM_VENDEDOR_ATRIBUIDO.has(slug!.toLowerCase()) ? null : nomeVendedor,
        p_canal: 'Direto',
        p_valor_avista: plano.avista,
        p_valor_parcela: plano.parcela,
        p_plano_slug: planoDoSlug(slug ?? ''),
        p_data_primeiro_pagamento: preMatricula ? form.data_primeira_cobranca || null : null,
        // Sem isso, a RPC grava total_mensalidades=12 pra QUALQUER forma_pagamento
        // 'cartao', não importa o plano -- achado real com o plano "1000x15" (15x
        // fixas): o aluno era gravado com 12, e o contrato (que lê
        // alunos.total_mensalidades) ia contradizer o que ela realmente pagou.
        // boletoParcelas (2026-10-07, plano "125x18"): mesmo mecanismo pro boleto,
        // que antes só sabia gerar 15x fixo -- ver uso de total_mensalidades em
        // matricula-pagamento-criar.
        p_num_parcelas: formaPagamento === 'cartao_parcelado'
          ? plano.cartaoMaxParcelas
          : (formaPagamento === 'boleto' ? plano.boletoParcelas ?? null : null),
      });

      if (error) {
        console.error('[MatriculaTimeComercial] erro de transporte/permissão na RPC', error);
        setErro('Ocorreu um erro, tente novamente. Se persistir, avise a equipe.');
        setSubmitting(false);
        return;
      }

      if (!data?.ok) {
        if (data?.erro === 'ja_matriculado') {
          setErro('Este e-mail ou telefone já está matriculado. Fale com seu vendedor.');
        } else {
          console.error('[MatriculaTimeComercial] RPC recusou a matrícula', data);
          setErro('Ocorreu um erro, tente novamente. Se persistir, avise a equipe.');
        }
        setSubmitting(false);
        return;
      }

      // Turmas com evento presencial (ex: NPA Curitiba) já nascem vinculadas --
      // não bloqueia a tela de pagamento nem trava o fluxo em caso de falha
      // (mesmo princípio dos alertas abaixo: erro aqui não pode impedir a compra).
      const turmaDoSlug = TURMA_POR_SLUG[slug!.toLowerCase()];
      if (turmaDoSlug) {
        // anon não tem policy de UPDATE em alunos (só INSERT) -- por isso via RPC
        // SECURITY DEFINER (matricula_vincular_turma_evento), não update direto na
        // tabela (achado real 2026-09-18: update direto falha silencioso, aluno
        // fica sem turma e ninguém percebe até alguém abrir a ficha dele).
        (supabase as any).rpc('matricula_vincular_turma_evento', {
          p_aluno_id: data.aluno_id,
          p_turma_id: turmaDoSlug,
        }).then(({ data: vincResult, error: turmaErr }: any) => {
          if (turmaErr || !vincResult?.ok) {
            console.error('[MatriculaTimeComercial] falha ao vincular turma do evento', turmaErr || vincResult);
          }
        });
      }

      const npaEventoDoSlug = NPA_EVENTO_POR_SLUG[slug!.toLowerCase()];
      if (npaEventoDoSlug) {
        (supabase as any).rpc('matricula_marcar_lead_npa', {
          p_npa_evento_id: npaEventoDoSlug,
          p_whatsapp: form.whatsapp.trim(),
        }).then(({ data: leadResult, error: leadErr }: any) => {
          // "lead_nao_encontrado" é esperado (matriculou sem ter passado pelo
          // Kanban do evento antes) -- não é falha, só não achou o que mover.
          if (leadErr) console.error('[MatriculaTimeComercial] falha ao mover lead no Kanban NPA', leadErr);
        });
      }

      if (formaPagamento === 'bolsa') {
        setDone(true);
      } else if (preMatricula) {
        // Pré-matrícula: nada de tela de PIX/cartão agora. Dispara em segundo
        // plano (1) a geração das parcelas + o boleto da 1ª na Efí (desde
        // 27/11/2026; era Asaas) -- já nascem com vencimento futuro,
        // ancoradas em alunos.data_matricula (ver migration
        // matricula_time_comercial_pre_matricula) -- e (2) o envio
        // do contrato pra assinatura na Autentique. Nenhum dos dois bloqueia
        // a tela de sucesso -- falha aqui não deve travar o cliente. Mas
        // antes isso era 100% silencioso (o aluno via "confirmada!" mesmo
        // sem boleto/contrato de verdade, e só se descobria dias depois) --
        // agora qualquer falha (rede OU resposta {ok:false}) dispara um
        // alerta de WhatsApp pra equipe na hora (pedido explícito 2026-09-17:
        // "esses problemas não podem acontecer mais, nenhuma vez" -- isso não
        // evita a falha, mas garante que ninguém demore dias pra saber dela).
        const alertarFalha = (etapa: 'boleto' | 'contrato', detalhe: string) => {
          fetch(`${SUPABASE_FUNCTIONS_URL}/time-comercial-pre-matricula-alerta`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ aluno_id: data.aluno_id, aluno_nome: form.nome.trim(), etapa, detalhe }),
          }).catch(e => console.error('[MatriculaTimeComercial] falha ao mandar alerta de falha', e));
        };

        fetch(`${SUPABASE_FUNCTIONS_URL}/matricula-pagamento-criar`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            alunoId: data.aluno_id,
            forma: 'boleto',
            payerEmail: form.email.trim(),
            payerFirstName: form.nome.trim().split(/\s+/)[0] || 'Aluno',
            payerLastName: form.nome.trim().split(/\s+/).slice(1).join(' ') || form.nome.trim(),
            payerCpf: form.cpf.trim(),
          }),
        })
          .then(async (r) => {
            const j = await r.json().catch(() => ({}));
            if (!r.ok || j?.ok === false) {
              console.error('[MatriculaTimeComercial] pré-matrícula: erro ao gerar parcelas', j);
              alertarFalha('boleto', j?.erro || `HTTP ${r.status}`);
            }
          })
          .catch((e) => {
            console.error('[MatriculaTimeComercial] pré-matrícula: erro ao gerar parcelas', e);
            alertarFalha('boleto', String(e?.message || e));
          });

        fetch(`${SUPABASE_FUNCTIONS_URL}/autentique-criar`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            aluno_id: data.aluno_id,
            cpf: form.cpf.trim(),
            data_nascimento: dataNascimento,
            endereco: form.endereco.trim(),
            cep: form.cep.trim(),
            cidade_estado: form.cidadeEstado.trim(),
            enviar_wpp: true,
          }),
        })
          .then(async (r) => {
            const j = await r.json().catch(() => ({}));
            if (!r.ok || !j?.link_assinatura) {
              console.error('[MatriculaTimeComercial] pré-matrícula: erro ao enviar contrato', j);
              alertarFalha('contrato', j?.error || `HTTP ${r.status}`);
            }
          })
          .catch((e) => {
            console.error('[MatriculaTimeComercial] pré-matrícula: erro ao enviar contrato', e);
            alertarFalha('contrato', String(e?.message || e));
          });

        setPreMatriculaFeita(true);
      } else {
        setAlunoId(data.aluno_id);
      }
      setSubmitting(false);
    } catch (err) {
      console.error('[MatriculaTimeComercial] falha inesperada', err);
      setErro('Ocorreu um erro, tente novamente. Se persistir, avise a equipe.');
      setSubmitting(false);
    }
  };

  const irParaProximo = () => {
    if (step === 1 && pessoalOk) setStep(2);
    else if (step === 2 && enderecoOk) setStep(3);
  };
  const voltarPasso = () => setStep(s => (s > 1 ? ((s - 1) as 1 | 2) : s));

  const dadosPessoais: DadosPessoais = {
    nome: form.nome, email: form.email, whatsapp: form.whatsapp, cpf: form.cpf,
    rg: form.rg, sexo: form.sexo, nascDia: form.nascDia, nascMes: form.nascMes, nascAno: form.nascAno,
  };
  const dadosEndereco: DadosEndereco = {
    pais: form.pais, cep: form.cep, endereco: form.endereco, cidadeEstado: form.cidadeEstado,
  };

  return (
    <div className="idm-matricula">
      <MatriculaHeader nomeVendedor={nomeVendedor} currentStep={step} />

      <main>
        <div className="form-shell">
          <form
            id="matricula-form"
            noValidate
            onSubmit={e => { e.preventDefault(); if (step === 3) handleSubmit(); }}
          >

            {step === 1 && (
              <StepPersonal
                dados={dadosPessoais}
                onChange={(campo, valor) => {
                  if (campo === 'cpf') setCampo('cpf', formatCPF(valor as string) as any);
                  else setCampo(campo as keyof FormState, valor as any);
                }}
              />
            )}

            {step === 2 && (
              <StepAddress
                dados={dadosEndereco}
                onChange={(campo, valor) => {
                  if (campo === 'cep') setCampo('cep', formatCEP(valor as string) as any);
                  else setCampo(campo as keyof FormState, valor as any);
                }}
              />
            )}

            {step === 3 && (
              <StepPayment
                vencimentoRadio={form.vencimentoRadio}
                onSelecionar={v => setCampo('vencimentoRadio', v)}
                diaOutro={form.dia_vencimento_outro}
                onDiaOutroChange={v => setCampo('dia_vencimento_outro', v)}
                codigoBolsa={form.codigo_bolsa}
                onCodigoBolsaChange={v => setCampo('codigo_bolsa', v)}
                bolsaValidada={form.bolsaValidada}
                onValidarBolsa={() => setCampo('bolsaValidada', true)}
                declaracao={form.declaracao}
                onDeclaracaoChange={v => setCampo('declaracao', v)}
                submitting={submitting}
                podeEnviar={podeEnviar}
                erro={erro}
                onVoltar={voltarPasso}
                plano={plano}
                formasPermitidas={formasPermitidas}
                preMatricula={preMatricula}
                dataPrimeiraCobranca={form.data_primeira_cobranca}
                onDataPrimeiraCobrancaChange={v => setCampo('data_primeira_cobranca', v)}
                dataPrimeiraCobrancaValida={dataPrimeiraCobrancaOk}
              />
            )}

          </form>

          {step < 3 && (
            <div style={{ display: 'flex', gap: 'var(--space-3)', paddingTop: 'var(--space-8)', paddingBottom: 'var(--space-16)' }}>
              {step > 1 && (
                <button
                  type="button"
                  className="btn-submit"
                  style={{ background: 'transparent', color: 'var(--navy)', border: '1.5px solid var(--border)', flex: '0 0 auto', width: 120 }}
                  onClick={voltarPasso}
                >
                  <span className="btn-text">Voltar</span>
                </button>
              )}
              <button
                type="button"
                className="btn-submit"
                style={{ flex: 1 }}
                disabled={step === 1 ? !pessoalOk : !enderecoOk}
                onClick={irParaProximo}
              >
                <span className="btn-text">Continuar</span>
                <span className="btn-icon" aria-hidden="true">→</span>
              </button>
            </div>
          )}

          {step < 3 && (step === 1 ? !pessoalOk : !enderecoOk) && (
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: 'calc(var(--space-8) * -1 + 4px)', paddingBottom: 'var(--space-6)' }}>
              Falta preencher: {(step === 1 ? [
                !form.nome.trim() && 'nome completo',
                !form.email.trim() && 'e-mail',
                !form.whatsapp.trim() && 'telefone/WhatsApp',
                !cpfValido(cpfDigits) && (
                  cpfDigits.length === 0 ? 'CPF'
                  : cpfDigits.length !== 11 ? `CPF (só tem ${cpfDigits.length} dos 11 números — confira se não faltou digitar algum)`
                  : 'CPF (esse número não é um CPF válido — confira se não digitou algum dígito errado)'
                ),
                !form.rg.trim() && 'RG',
                !dataNascimento && 'data de nascimento (dia, mês e ano)',
                !form.sexo.trim() && 'sexo',
              ] : [
                !form.pais.trim() && 'país',
                !form.cep.trim() && 'CEP',
                !form.endereco.trim() && 'endereço',
                !form.cidadeEstado.trim() && 'cidade/estado',
              ]).filter(Boolean).join(', ')}.
            </p>
          )}
        </div>
      </main>

      <footer className="site-footer">
        <p className="footer-logo">IDM — Instituto Despertamente</p>
        <div className="footer-rule"></div>
        <p className="footer-note">Documento oficial de matrícula · Todas as informações são confidenciais</p>
      </footer>
    </div>
  );
}
