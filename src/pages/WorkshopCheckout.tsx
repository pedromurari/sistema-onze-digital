/**
 * WorkshopCheckout.tsx -- checkout próprio de workshop pago (30/11/2026).
 * URL: /workshop/:slug/inscricao
 *
 * Fluxo numa página só, em quatro telas:
 *   1. dados (+ nome e data de nascimento quando a edição entrega mapa),
 *      order bump, Pix (Efí) ou cartão (Mercado Pago institucional);
 *   2. Pix aguardando: consulta o status a cada 4s. A função consulta a Efí
 *      direto, então confirma mesmo sem webhook;
 *   3. upsell de um clique: no Pix, os dados já estão na memória -- é só
 *      gerar o código; no cartão, o Brick pede o cartão de novo (o Mercado
 *      Pago não guarda cartão sem cadastro de cliente);
 *   4. obrigado.
 *
 * Toda a regra de dinheiro mora na função `workshop-checkout`. Esta tela só
 * mostra o que a função devolve: nunca calcula valor que vá ser cobrado.
 *
 * Visual (30/11/2026): o do site institucional, escuro com dourado, com o
 * resumo do pedido ao lado (foto, data, o que inclui, total, garantia). O
 * visual anterior, da ficha de matrícula, o Pedro achou "dos anos 2000".
 * Estilo em ./workshop-checkout.css, escopado em `.wck`.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import QRCode from 'qrcode';
// Pixel da Meta (mesmo 1472969447740954 da página do site) + API de Conversões,
// com o mesmo event_id nos dois canais. Sem isso a campanha de vendas não
// enxerga a compra, que acontece aqui e não na página (01/12/2026).
import { carregarPixel, trackPixel } from './webinario/meta-pixel';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, AlertCircle, CheckCircle2, CreditCard, QrCode, Copy, Check, CalendarDays, Sparkles, Lock, ShieldCheck, ArrowRight, Zap, ChevronDown, FileDown } from 'lucide-react';
import './workshop-checkout.css';

const FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;
const IDM_LOGO = 'https://turma47.semanadodespertar.online/lovable-uploads/1b0d4a56-e01f-4ce0-b2f7-0eecf33da536.png';
// Foto do Rodrygo, servida pelo site institucional. Workshop é online: sem
// foto de sala presencial (Pedro, 30/11/2026).
const CAPA = 'https://institutodespertamente.com.br/images/rodrygo-seu-ano-2027.jpg';
// Folha de planejamento do workshop (PDF de 2 páginas, fonte em
// reports/workshop-seu-ano-2027/folha-planejamento.html).
const FOLHA = 'https://institutodespertamente.com.br/workshop/folha-seu-ano-2027.pdf';

/**
 * O que muda de um workshop para outro no resumo do pedido (03/12/2026).
 * Seu Ano 2027 é do Rodrygo; Cicatrizes que Curam (uma edição por turma,
 * slug `cicatrizes-que-curam-NN`) é da Jocimara Anjos.
 */
interface Visual { capa: string; alt: string; posicao: string; inclui: string[]; selo: string }
function visualDe(slug: string, pedeMapa: boolean): Visual {
  if (slug.startsWith('psicanalise-descomplicada')) {
    return {
      capa: CAPA, alt: 'Rodrygo Murari e Jocimara Anjos', posicao: 'center 62%',
      inclui: [
        'Curso ao vivo de 3 horas com Rodrygo Murari e Jocimara Anjos',
        'Material de apoio e certificado de participação',
        'Grupo da turma no WhatsApp',
      ],
      selo: 'IDM pelo Brasil Online',
    };
  }
  if (slug.startsWith('cicatrizes')) {
    return {
      capa: 'https://institutodespertamente.com.br/jocimara-anjos.jpg', alt: 'Jocimara Anjos', posicao: 'center 30%',
      inclui: [
        'Workshop vivencial ao vivo com a psicanalista Jocimara Anjos',
        'Kit de reflexão pós-workshop (PDF)',
        'Grupo de apoio da turma no WhatsApp',
      ],
      selo: 'Turma pequena',
    };
  }
  return {
    capa: CAPA, alt: 'Rodrygo Murari', posicao: 'center 62%',
    inclui: [
      'Curso ao vivo com Rodrygo Murari para planejar o seu 2027',
      ...(pedeMapa ? ['Os seus números de 2027 calculados na hora (Mapa 7 Esferas)'] : []),
      'Folha de planejamento do ano e gravação por 7 dias',
    ],
    selo: 'Seu 2027 calculado na hora',
  };
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  interface Window { MercadoPago: any; }
}

interface Edicao {
  id: string; slug: string; titulo: string; subheadline: string;
  valor_centavos: number; inicio_em: string | null; duracao_minutos: number | null;
  pede_dados_nascimento: boolean; garantia_dias: number;
  bump_ativo: boolean; bump_nome: string | null; bump_descricao: string | null; bump_valor_centavos: number | null;
  upsell_ativo: boolean; upsell_nome: string | null; upsell_descricao: string | null;
  upsell_itens: string[] | null; upsell_valor_centavos: number | null;
  grupo_link?: string | null;
  max_parcelas?: number | null;
}

interface Pix { copia_e_cola: string; qr_code_base64: string | null }

type Tela = 'dados' | 'aguardando' | 'upsell' | 'obrigado';

const brl = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

function mensagemRecusa(d?: string | null) {
  const m: Record<string, string> = {
    cc_rejected_insufficient_amount: 'Saldo ou limite insuficiente.',
    cc_rejected_bad_filled_security_code: 'CVV incorreto.',
    cc_rejected_bad_filled_date: 'Data de validade incorreta.',
    cc_rejected_bad_filled_card_number: 'Número do cartão incorreto.',
    cc_rejected_call_for_authorize: 'O cartão exige autorização: ligue para a operadora.',
    cc_rejected_high_risk: 'Pagamento recusado por segurança.',
  };
  return (d && m[d]) || 'Pagamento recusado. Tente outro cartão ou o Pix.';
}

function dataDoEncontro(iso: string | null, duracao: number | null) {
  if (!iso) return '';
  const ini = new Date(iso);
  const dia = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', timeZone: 'America/Sao_Paulo' }).format(ini);
  const hora = (d: Date) => new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(d);
  const fim = duracao ? ` às ${hora(new Date(ini.getTime() + duracao * 60000))}` : '';
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, das ${hora(ini)}${fim} (horário de Brasília)`;
}

async function chamar(corpo: Record<string, unknown>) {
  const r = await fetch(`${FN}/workshop-checkout`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok && !j?.status && !j?.upsell_status) throw new Error(j?.erro || 'Não foi possível concluir agora.');
  return j;
}

async function copiar(texto: string) {
  try { await navigator.clipboard.writeText(texto); return true; } catch { /* fallback abaixo */ }
  try {
    const t = document.createElement('textarea');
    t.value = texto; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); document.execCommand('copy'); document.body.removeChild(t);
    return true;
  } catch { return false; }
}

/** Bloco do Pix: copia-e-cola PRIMEIRO, QR depois (no celular ninguém usa o QR). */
function BlocoPix({ pix, valor, rotulo }: { pix: Pix; valor: number; rotulo: string }) {
  const [qr, setQr] = useState<string>(pix.qr_code_base64 ? `data:image/png;base64,${pix.qr_code_base64}` : '');
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    if (pix.qr_code_base64) { setQr(`data:image/png;base64,${pix.qr_code_base64}`); return; }
    QRCode.toDataURL(pix.copia_e_cola, { width: 400, margin: 1 }).then(setQr).catch(() => setQr(''));
  }, [pix]);
  return (
    <div className="wck-pix">
      <p className="wck-eyebrow">{rotulo}</p>
      <p className="serif wck-pix-valor">{brl(valor)}</p>
      <div className="wck-copia">
        <code>{pix.copia_e_cola}</code>
        <button type="button" className="wck-btn"
          onClick={async () => { if (await copiar(pix.copia_e_cola)) { setCopiado(true); setTimeout(() => setCopiado(false), 2500); } }}>
          {copiado ? <><Check className="h-4 w-4" /> Copiado</> : <><Copy className="h-4 w-4" /> Copiar</>}
        </button>
      </div>
      <ol className="wck-passos-pix">
        <li><b>1</b>Copie o código acima</li>
        <li><b>2</b>No app do seu banco, escolha Pix copia e cola</li>
        <li><b>3</b>Cole, confira o valor e confirme</li>
      </ol>
      {qr && <div className="wck-qr"><img src={qr} alt="QR Code do Pix" /></div>}
      <div><span className="wck-espera"><span className="wck-pulso" /> Aguardando o pagamento. Esta tela atualiza sozinha.</span></div>
    </div>
  );
}

/**
 * Brick de cartão do Mercado Pago. Os dados do formulário são lidos por ref
 * no momento do envio, senão o Brick seria recriado a cada letra digitada
 * (achado real 13/11/2026 no /comprar: o botão "Pagar" aparecia duas vezes).
 */
function useBrickCartao(opts: {
  containerId: string; publicKey: string | null; valorCentavos: number; email: string;
  ativo: boolean; aoEnviar: (dados: Record<string, unknown>) => Promise<void>;
  /** Teto de parcelas (o servidor confere de novo). Padrão: à vista. */
  maxParcelas?: number;
}) {
  const controle = useRef<{ unmount: () => Promise<void> } | null>(null);
  const aoEnviarRef = useRef(opts.aoEnviar);
  aoEnviarRef.current = opts.aoEnviar;
  const emailRef = useRef(opts.email);
  emailRef.current = opts.email;

  useEffect(() => {
    if (!opts.ativo || !opts.publicKey) return;
    let cancelado = false;
    const montar = async () => {
      if (controle.current) { await controle.current.unmount(); controle.current = null; }
      if (cancelado || !document.getElementById(opts.containerId)) return;
      const mp = new window.MercadoPago(opts.publicKey, { locale: 'pt-BR' });
      controle.current = await mp.bricks().create('cardPayment', opts.containerId, {
        initialization: { amount: opts.valorCentavos / 100, payer: { email: emailRef.current } },
        customization: {
          paymentMethods: { maxInstallments: opts.maxParcelas ?? 1 },
          visual: { style: { theme: 'dark', customVariables: { baseColor: '#ffb800', formBackgroundColor: '#0f1117' } } },
        },
        callbacks: {
          onReady: () => {},
          onError: (e: unknown) => console.error(e),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          // O Card Payment Brick chama onSubmit(formData) com os dados do cartão
          // direto no argumento (doc do Mercado Pago); `({ formData })` é a assinatura
          // do Payment Brick. Desestruturado errado, chegava undefined e o pagamento
          // quebrava antes de sair do navegador (Zaide, 04/12/2026). Aceita os dois.
          onSubmit: (dadosCartao: any) => { const formData = dadosCartao?.formData ?? dadosCartao; return aoEnviarRef.current({
            token: formData.token,
            payment_method_id: formData.payment_method_id,
            issuer_id: formData.issuer_id,
            installments: formData.installments,
            cpf: formData.payer?.identification?.number,
          }); },
        },
      });
    };
    if (!window.MercadoPago) {
      const s = document.createElement('script');
      s.src = 'https://sdk.mercadopago.com/js/v2';
      s.onload = () => void montar();
      document.body.appendChild(s);
    } else {
      void montar();
    }
    return () => { cancelado = true; };
  }, [opts.ativo, opts.publicKey, opts.valorCentavos, opts.containerId, opts.maxParcelas]);
}

export default function WorkshopCheckout() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [ed, setEd] = useState<Edicao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [publicKey, setPublicKey] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [nomeNasc, setNomeNasc] = useState('');
  const [dia, setDia] = useState('');
  const [mes, setMes] = useState('');
  const [ano, setAno] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [bump, setBump] = useState(false);
  const [metodo, setMetodo] = useState<'pix' | 'cartao'>('pix');

  const [tela, setTela] = useState<Tela>('dados');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [inscricaoId, setInscricaoId] = useState<string | null>(null);
  const [pix, setPix] = useState<Pix | null>(null);
  const [valorPix, setValorPix] = useState(0);

  const [upsellMetodo, setUpsellMetodo] = useState<'pix' | 'cartao' | null>(null);
  const [upsellPix, setUpsellPix] = useState<Pix | null>(null);
  const [upsellPago, setUpsellPago] = useState(false);
  const [upsellErro, setUpsellErro] = useState('');
  const [upsellEnviando, setUpsellEnviando] = useState(false);
  // No celular o resumo do pedido nasce recolhido (só nome, data e total),
  // senão ele empurra o formulário de pagamento para longe (Pedro, 30/11).
  const [resumoAberto, setResumoAberto] = useState(false);
  const pixelIniciado = useRef(false);
  const compraIngressoMedida = useRef(false);
  const compraUpsellMedida = useRef(false);
  // Id da inscrição sempre atual (o state ainda está velho no mesmo tick do
  // setInscricaoId) -- vira o event_id fixo da compra, que o servidor repete.
  const inscricaoRef = useRef<string | null>(null);

  useEffect(() => {
    let vivo = true;
    // Prévia só no servidor de desenvolvimento: deixa ver o formulário e o
    // upsell sem ligar a edição em produção. `import.meta.env.DEV` é falso
    // no build, então este bloco nem existe no site publicado.
    if (import.meta.env.DEV) {
      const q = new URLSearchParams(window.location.search);
      if (q.has('preview')) {
        setEd({
          id: 'preview', slug, titulo: 'Seu Ano 2027', subheadline: '',
          valor_centavos: 3700, inicio_em: '2026-12-12T17:00:00Z', duracao_minutos: 180,
          pede_dados_nascimento: true, garantia_dias: 7,
          bump_ativo: true, bump_nome: 'As 11 Datas de Ouro de 2027',
          bump_descricao: 'Os 11 dias do seu 2027 com a energia mais favorável para decidir, assinar, lançar ou começar algo, calculados pela sua data de nascimento. Você recebe a lista junto com os seus números, para marcar na agenda.',
          bump_valor_centavos: 2400,
          upsell_ativo: true, upsell_nome: 'Sala VIP do Curso',
          upsell_descricao: 'Quer ir mais fundo no sábado? Um encontro fechado com o Rodrygo logo depois do curso.',
          upsell_itens: [
            '30 minutos fechados com o Rodrygo, logo depois do curso, para as suas perguntas',
            'O Mapa 7 Esferas de mais duas pessoas da sua família',
            'A gravação do curso para sempre, não só por 7 dias',
            'O PDF completo das sete esferas',
          ],
          upsell_valor_centavos: 9700,
        });
        const t = q.get('tela');
        if (t === 'upsell' || t === 'obrigado') { setInscricaoId('00000000-0000-0000-0000-000000000000'); setTela(t); }
        setCarregando(false);
        return;
      }
    }
    void supabase.from('workshop_edicoes' as never)
      .select('id,slug,titulo,subheadline,valor_centavos,inicio_em,duracao_minutos,pede_dados_nascimento,garantia_dias,' +
        'bump_ativo,bump_nome,bump_descricao,bump_valor_centavos,upsell_ativo,upsell_nome,upsell_descricao,upsell_itens,upsell_valor_centavos,grupo_link,max_parcelas')
      .eq('slug', slug).eq('ativo', true).maybeSingle()
      .then(({ data }) => { if (vivo) { setEd(data as Edicao | null); setCarregando(false); } });
    fetch(`${FN}/mp-public-key`).then(r => r.json()).then(d => setPublicKey(d.publicKey ?? null)).catch(() => {});
    return () => { vivo = false; };
  }, [slug]);

  // Pixel: carrega e marca o início do checkout uma vez, só com edição real.
  useEffect(() => {
    if (!ed || ed.id === 'preview' || pixelIniciado.current) return;
    pixelIniciado.current = true;
    carregarPixel();
    trackPixel('InitiateCheckout', {
      value: ed.valor_centavos / 100, currency: 'BRL',
      content_name: ed.titulo, content_ids: [ed.slug], content_type: 'product', num_items: 1,
    });
  }, [ed]);

  const pessoa = () => ({ nome, whatsapp, email });

  function medirCompraIngresso(valorCentavos: number) {
    if (!ed || ed.id === 'preview' || compraIngressoMedida.current) return;
    compraIngressoMedida.current = true;
    trackPixel('Purchase', {
      value: valorCentavos / 100, currency: 'BRL',
      content_name: ed.titulo, content_ids: [ed.slug], content_type: 'product', num_items: 1,
    }, pessoa(), inscricaoRef.current ? `compra-ws-${inscricaoRef.current}` : undefined);
  }

  function medirCompraUpsell() {
    if (!ed || ed.id === 'preview' || compraUpsellMedida.current) return;
    compraUpsellMedida.current = true;
    trackPixel('Purchase', {
      value: (ed.upsell_valor_centavos ?? 0) / 100, currency: 'BRL',
      content_name: ed.upsell_nome ?? 'Upsell', content_ids: [`${ed.slug}-upsell`], content_type: 'product', num_items: 1,
    }, pessoa(), inscricaoRef.current ? `compra-ws-up-${inscricaoRef.current}` : undefined);
  }

  const total = useMemo(() => {
    if (!ed) return 0;
    return ed.valor_centavos + (bump && ed.bump_ativo && ed.bump_valor_centavos ? ed.bump_valor_centavos : 0);
  }, [ed, bump]);

  const dataNasc = dia && mes && ano ? `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}` : '';
  const dadosOk = nome.trim().length > 1
    && whatsapp.replace(/\D/g, '').length >= 10
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    && (!ed?.pede_dados_nascimento || (nomeNasc.trim().split(/\s+/).length >= 2 && !!dataNasc));

  const corpoBase = () => ({
    slug, nome, whatsapp, email, website,
    nome_nascimento: nomeNasc, data_nascimento: dataNasc, incluir_bump: bump,
  });

  // `valorCentavos` ausente = já estava pago antes (pessoa voltou à página):
  // não conta como compra nova no pixel.
  function aposPago(valorCentavos?: number) {
    if (valorCentavos) medirCompraIngresso(valorCentavos);
    setPix(null);
    setTela(ed?.upsell_ativo ? 'upsell' : 'obrigado');
  }

  async function gerarPix() {
    if (!dadosOk || enviando) return;
    setEnviando(true); setErro('');
    if (ed && ed.id !== 'preview') trackPixel('AddPaymentInfo', { value: total / 100, currency: 'BRL', content_name: ed.titulo, payment_type: 'pix' }, pessoa());
    try {
      const j = await chamar({ acao: 'pagar', metodo: 'pix', ...corpoBase() });
      setInscricaoId(j.inscricao_id); inscricaoRef.current = j.inscricao_id ?? null;
      if (j.status === 'pago') { aposPago(j.ja_inscrito ? undefined : j.valor_centavos); return; }
      setPix(j.pix); setValorPix(j.valor_centavos); setTela('aguardando');
    } catch (e) { setErro((e as Error).message); } finally { setEnviando(false); }
  }

  useBrickCartao({
    containerId: 'brick-ingresso', publicKey, valorCentavos: total, email,
    maxParcelas: ed?.max_parcelas ?? 1,
    ativo: tela === 'dados' && metodo === 'cartao' && dadosOk && !!ed,
    aoEnviar: async (cartao) => {
      setErro('');
      if (ed && ed.id !== 'preview') trackPixel('AddPaymentInfo', { value: total / 100, currency: 'BRL', content_name: ed.titulo, payment_type: 'cartao' }, pessoa());
      const j = await chamar({ acao: 'pagar', metodo: 'cartao', cartao, ...corpoBase() });
      if (j.inscricao_id) { setInscricaoId(j.inscricao_id); inscricaoRef.current = j.inscricao_id; }
      if (j.status === 'recusado') { const m = mensagemRecusa(j.status_detail); setErro(m); throw new Error(m); }
      if (j.status === 'pago') aposPago(j.ja_inscrito ? undefined : (j.valor_centavos ?? total));
      else { setErro('Pagamento em análise pelo banco. Você recebe a confirmação por e-mail assim que aprovar.'); }
    },
  });

  useBrickCartao({
    containerId: 'brick-upsell', publicKey, valorCentavos: ed?.upsell_valor_centavos ?? 0, email,
    ativo: tela === 'upsell' && upsellMetodo === 'cartao' && !!inscricaoId,
    aoEnviar: async (cartao) => {
      setUpsellErro('');
      const j = await chamar({ acao: 'upsell', inscricao_id: inscricaoId, metodo: 'cartao', cartao });
      if (j.upsell_status === 'recusado') { const m = mensagemRecusa(j.status_detail); setUpsellErro(m); throw new Error(m); }
      if (j.upsell_status === 'pago') { medirCompraUpsell(); setUpsellPago(true); setTela('obrigado'); }
    },
  });

  // Enquanto há Pix pendente, consulta. A função vai na Efí direto.
  useEffect(() => {
    const esperandoIngresso = tela === 'aguardando' && !!inscricaoId;
    const esperandoUpsell = tela === 'upsell' && !!upsellPix && !!inscricaoId;
    if (!esperandoIngresso && !esperandoUpsell) return;
    const t = setInterval(async () => {
      try {
        const j = await chamar({ acao: 'status', inscricao_id: inscricaoId });
        if (esperandoIngresso && j.status === 'pago') aposPago(valorPix || total);
        if (esperandoUpsell && j.upsell_status === 'pago') { medirCompraUpsell(); setUpsellPago(true); setTela('obrigado'); }
      } catch { /* tenta de novo no próximo ciclo */ }
    }, 4000);
    return () => clearInterval(t);
  }, [tela, inscricaoId, upsellPix]);

  async function upsellNoPix() {
    if (!inscricaoId || upsellEnviando) return;
    setUpsellEnviando(true); setUpsellErro(''); setUpsellMetodo('pix');
    try {
      const j = await chamar({ acao: 'upsell', inscricao_id: inscricaoId, metodo: 'pix' });
      if (j.upsell_status === 'pago') { medirCompraUpsell(); setUpsellPago(true); setTela('obrigado'); return; }
      setUpsellPix(j.pix);
    } catch (e) { setUpsellErro((e as Error).message); } finally { setUpsellEnviando(false); }
  }

  // ─────────────────────────────────────────────────────────────── telas
  const topo = (
    <header className="wck-top">
      <div className="wck-top-in">
        <span className="wck-brand"><img src={IDM_LOGO} alt="" /> Instituto Despertamente</span>
        <span className="wck-safe"><Lock className="h-3.5 w-3.5" /> Pagamento seguro</span>
      </div>
    </header>
  );
  const rodape = (
    <footer className="wck-rodape">
      <p>Instituto Despertamente · CNPJ 55.184.481/0001-24</p>
      <p style={{ marginTop: 6 }}>
        <a href="/politica-de-privacidade#privacidade">Política de Privacidade</a>{' · '}
        <a href="/termos-de-uso#termos">Termos de Uso</a>
      </p>
    </footer>
  );

  if (carregando) {
    return <div className="wck" style={{ display: 'grid', placeItems: 'center' }}>
      <Loader2 className="h-9 w-9 animate-spin" style={{ color: '#ffb800' }} />
    </div>;
  }

  if (!ed) {
    return <div className="wck">
      {topo}
      <div className="wck-centro" style={{ textAlign: 'center' }}>
        <div className="wck-selo"><AlertCircle className="h-8 w-8" /></div>
        <h1 className="serif wck-h1">Inscrições fechadas</h1>
        <p className="wck-muted" style={{ marginTop: 12 }}>Esta turma não está com inscrições abertas no momento.</p>
      </div>
      {rodape}
    </div>;
  }

  const visual = visualDe(ed.slug, ed.pede_dados_nascimento);

  const quando = dataDoEncontro(ed.inicio_em, ed.duracao_minutos);

  if (tela === 'obrigado') {
    return <div className="wck">
      {topo}
      <div className="wck-centro" style={{ textAlign: 'center' }}>
        <div className="wck-selo"><CheckCircle2 className="h-9 w-9" /></div>
        <p className="wck-eyebrow">Inscrição confirmada</p>
        <h1 className="serif wck-h1" style={{ marginTop: 10 }}>Nos vemos lá!</h1>
        <p className="wck-muted" style={{ marginTop: 10 }}>{ed.titulo} · Instituto Despertamente</p>
        <div className="wck-card" style={{ marginTop: 28, textAlign: 'left' }}>
          {quando && <p className="wck-quando"><CalendarDays className="h-4 w-4" /> {quando}</p>}
          {ed.pede_dados_nascimento && inscricaoId && (
            <div style={{ marginTop: 20 }}>
              <p>Os seus números de 2027 já estão calculados no seu <b>Mapa 7 Esferas</b>. Abra agora: é com ele que você vai planejar o ano no encontro.</p>
              <a className="wck-btn" style={{ marginTop: 14 }}
                href={`https://mapa.seunumerologo.com.br/mapa-7-esferas?ws=${inscricaoId}`} target="_blank" rel="noopener noreferrer">
                Ver os meus números de 2027 <ArrowRight className="h-4 w-4" />
              </a>
              <p className="wck-small" style={{ marginTop: 10 }}>Guarde este link: ele também chega por e-mail e WhatsApp.</p>
            </div>
          )}
          {ed.slug === 'seu-ano-2027' && <div style={{ marginTop: 20 }}>
            <p>A sua <b>folha de planejamento</b> do 2027: imprima ou deixe aberta no encontro, é nela que você monta o seu ano.</p>
            <a className="wck-btn" style={{ marginTop: 12, background: 'transparent', color: 'var(--gold)', border: '1px solid var(--gold)', boxShadow: 'none' }}
              href={FOLHA} target="_blank" rel="noopener noreferrer" download>
              <FileDown className="h-4 w-4" /> Baixar a folha de planejamento
            </a>
          </div>}
          {upsellPago && <p style={{ marginTop: 16 }}>A sua <b>{ed.upsell_nome}</b> está confirmada. Os detalhes chegam junto com o link do encontro.</p>}
          {ed.grupo_link && (
            <div style={{ marginTop: 20 }}>
              <p><b>Entre agora no grupo da turma no WhatsApp.</b> É por lá que chegam os avisos e o link da transmissão.</p>
              <a className="wck-btn" style={{ marginTop: 12, background: '#25D366', color: '#0b0b0b', boxShadow: 'none' }}
                href={ed.grupo_link} target="_blank" rel="noopener noreferrer">
                Entrar no grupo do WhatsApp
              </a>
            </div>
          )}
          <p style={{ marginTop: 16 }} className="wck-muted">O link da transmissão chega por e-mail e WhatsApp antes do encontro.</p>
          <div className="wck-garantia"><ShieldCheck className="h-4 w-4" /> Garantia de {ed.garantia_dias} dias a partir da compra: mudou de ideia nesse prazo, devolvemos o valor.</div>
        </div>
      </div>
      {rodape}
    </div>;
  }

  if (tela === 'upsell') {
    return <div className="wck">
      {topo}
      <div className="wck-centro">
        <div className="wck-ok"><CheckCircle2 className="h-4 w-4" /> O seu lugar está garantido.</div>
        <div className="wck-card" style={{ marginTop: 20 }}>
          <p className="wck-eyebrow" style={{ textAlign: 'center' }}>Antes de fechar esta página</p>
          <h1 className="serif wck-h1" style={{ textAlign: 'center', marginTop: 10 }}>
            <Sparkles className="h-6 w-6" style={{ display: 'inline', color: '#ffb800', marginRight: 8, verticalAlign: '-3px' }} />
            {ed.upsell_nome}
          </h1>
          {ed.upsell_descricao && <p className="wck-muted" style={{ textAlign: 'center', marginTop: 12 }}>{ed.upsell_descricao}</p>}
          {ed.upsell_itens?.length ? (
            <ul className="wck-upsell-lista">
              {ed.upsell_itens.map((it) => <li key={it}><Check className="h-4 w-4" /> {it}</li>)}
            </ul>
          ) : null}

          {upsellErro && <div className="wck-erro" style={{ marginBottom: 16 }}>{upsellErro}</div>}

          {upsellPix ? (
            <BlocoPix pix={upsellPix} valor={ed.upsell_valor_centavos ?? 0} rotulo={ed.upsell_nome ?? 'Total'} />
          ) : upsellMetodo === 'cartao' ? (
            <div id="brick-upsell" />
          ) : (
            <>
              <button type="button" className="wck-btn" onClick={() => void upsellNoPix()} disabled={upsellEnviando}>
                {upsellEnviando ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Sim, quero · + {brl(ed.upsell_valor_centavos ?? 0)} no Pix</>}
              </button>
              <button type="button" className="wck-link" onClick={() => setUpsellMetodo('cartao')}>Prefiro pagar no cartão</button>
            </>
          )}
        </div>
        <button type="button" className="wck-link" style={{ marginTop: 20, textDecoration: 'none', color: 'var(--ink-3)' }} onClick={() => setTela('obrigado')}>
          Não, obrigado. Vou só com o curso.
        </button>
      </div>
      {rodape}
    </div>;
  }

  const bumpLigado = bump && ed.bump_ativo && ed.bump_valor_centavos != null;

  const resumo = (
    <aside className="wck-resumo">
      <div className="wck-card">
        <button type="button" className="wck-resumo-barra" aria-expanded={resumoAberto} onClick={() => setResumoAberto(v => !v)}>
          <span style={{ minWidth: 0 }}>
            <span className="serif wck-resumo-titulo">{ed.titulo}</span>
            {ed.inicio_em && <span className="wck-small" style={{ display: 'block' }}>
              {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date(ed.inicio_em))}
              {' · '}{new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date(ed.inicio_em))} · ao vivo online
            </span>}
          </span>
          <span style={{ textAlign: 'right', flexShrink: 0 }}>
            <span className="serif" style={{ display: 'block', color: 'var(--gold)', fontSize: 20 }}>{brl(total)}</span>
            <span className="wck-small" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--ink-2)' }}>
              {resumoAberto ? 'Fechar' : 'Ver detalhes'} <ChevronDown className="h-3.5 w-3.5" style={{ transform: resumoAberto ? 'rotate(180deg)' : undefined, transition: 'transform .15s' }} />
            </span>
          </span>
        </button>
        <div className={`wck-resumo-corpo ${resumoAberto ? 'aberto' : ''}`}>
        <div className="wck-capa">
          <img src={visual.capa} alt={visual.alt} style={{ objectPosition: visual.posicao }} />
          <div className="wck-capa-txt">
            <span className="wck-pill">Ao vivo · online</span>
            <p className="serif" style={{ marginTop: 8 }}>{ed.titulo}</p>
          </div>
        </div>
        {quando && <p className="wck-quando"><CalendarDays className="h-4 w-4" /> {quando}</p>}
        <ul className="wck-inclui">
          {visual.inclui.map(item => <li key={item}><Check className="h-4 w-4" /> {item}</li>)}
        </ul>
        <div className="wck-linhas">
          <div className="wck-linha"><span>Inscrição</span><span>{brl(ed.valor_centavos)}</span></div>
          {bumpLigado && <div className="wck-linha"><span>{ed.bump_nome}</span><span>+ {brl(ed.bump_valor_centavos ?? 0)}</span></div>}
        </div>
        <div className="wck-total"><span className="wck-muted">Total</span><span className="serif">{brl(total)}</span></div>
        <div className="wck-garantia"><ShieldCheck className="h-4 w-4" /> <span><b style={{ color: 'var(--ink)' }}>Garantia de {ed.garantia_dias} dias a partir da compra.</b> Mudou de ideia nesse prazo? Devolvemos o valor.</span></div>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="wck">
      {topo}
      <div className="wck-grid">
        {resumo}

        <main className="wck-card">
          {tela === 'aguardando' && pix ? (
            <>
              <BlocoPix pix={pix} valor={valorPix} rotulo="Total no Pix" />
              <button type="button" className="wck-link" style={{ marginTop: 22 }} onClick={() => { setPix(null); setTela('dados'); }}>
                Voltar e pagar no cartão
              </button>
            </>
          ) : (
            <>
              <p className="wck-eyebrow">Inscrição</p>
              <h1 className="serif wck-h1" style={{ marginTop: 8, marginBottom: 28 }}>Garanta o seu lugar</h1>

              <section className="wck-bloco">
                <div className="wck-passo"><span className="wck-passo-n">1</span><h2>Seus dados</h2></div>
                <div className="wck-campos">
                  <div className="wck-campo">
                    <label htmlFor="wck-nome">Seu nome</label>
                    <input id="wck-nome" type="text" autoComplete="name" placeholder="Como você gosta de ser chamada" value={nome} onChange={e => setNome(e.target.value)} />
                  </div>
                  <div className="wck-campos dois">
                    <div className="wck-campo">
                      <label htmlFor="wck-wpp">WhatsApp</label>
                      <input id="wck-wpp" type="tel" autoComplete="tel" placeholder="(11) 91234-5678" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} />
                    </div>
                    <div className="wck-campo">
                      <label htmlFor="wck-email">E-mail</label>
                      <input id="wck-email" type="email" autoComplete="email" placeholder="seu@email.com" value={email} onChange={e => setEmail(e.target.value)} />
                    </div>
                  </div>
                </div>
              </section>

              {ed.pede_dados_nascimento && (
                <section className="wck-bloco">
                  <div className="wck-passo"><span className="wck-passo-n">2</span><h2>Para calcular o seu 2027</h2></div>
                  <div className="wck-campos">
                    <div className="wck-campo">
                      <label htmlFor="wck-nasc">Nome completo de nascimento</label>
                      <input id="wck-nasc" type="text" placeholder="Exatamente como na certidão" value={nomeNasc} onChange={e => setNomeNasc(e.target.value)} />
                      <p className="wck-dica">Com o seu nome de registro e a data de nascimento, calculamos o seu Ano Pessoal e os meses de 2027. Você chega ao curso com os seus números prontos para planejar o ano.</p>
                    </div>
                    <div className="wck-campo">
                      <label>Data de nascimento</label>
                      <div className="wck-data">
                        <select value={dia} onChange={e => setDia(e.target.value)} aria-label="Dia">
                          <option value="">Dia</option>
                          {Array.from({ length: 31 }, (_, i) => String(i + 1)).map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                        <select value={mes} onChange={e => setMes(e.target.value)} aria-label="Mês">
                          <option value="">Mês</option>
                          {MESES.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
                        </select>
                        <select value={ano} onChange={e => setAno(e.target.value)} aria-label="Ano">
                          <option value="">Ano</option>
                          {Array.from({ length: 90 }, (_, i) => String(new Date().getFullYear() - 14 - i)).map(a => <option key={a} value={a}>{a}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                </section>
              )}
              <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)}
                style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} aria-hidden="true" />

              <section className="wck-bloco">
                <div className="wck-passo"><span className="wck-passo-n">{ed.pede_dados_nascimento ? 3 : 2}</span><h2>Pagamento</h2></div>

                <div className="wck-metodos">
                  <button type="button" className={`wck-metodo ${metodo === 'pix' ? 'on' : ''}`} onClick={() => setMetodo('pix')}>
                    <QrCode className="h-5 w-5" /><span><b>Pix</b><span>Confirmação na hora</span></span>
                  </button>
                  <button type="button" className={`wck-metodo ${metodo === 'cartao' ? 'on' : ''}`} onClick={() => setMetodo('cartao')}>
                    <CreditCard className="h-5 w-5" /><span><b>Cartão</b><span>{(ed.max_parcelas ?? 1) > 1 ? `Crédito, até ${ed.max_parcelas}x` : 'Crédito, à vista'}</span></span>
                  </button>
                </div>

                {ed.bump_ativo && ed.bump_valor_centavos != null && (
                  <label className={`wck-bump ${bump ? 'on' : ''}`}>
                    <span className="wck-bump-tag">Só nesta página</span>
                    <input type="checkbox" checked={bump} onChange={e => setBump(e.target.checked)} style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }} />
                    <span className="wck-check">{bump && <Check className="h-4 w-4" strokeWidth={3} />}</span>
                    <span style={{ flex: 1 }}>
                      <span className="wck-bump-titulo">Sim, quero {ed.bump_nome} <span className="wck-bump-preco">+ {brl(ed.bump_valor_centavos)}</span></span>
                      {ed.bump_descricao && <span className="wck-small" style={{ display: 'block', marginTop: 4, color: 'var(--ink-2)' }}>{ed.bump_descricao}</span>}
                    </span>
                  </label>
                )}

                {erro && <div className="wck-erro">{erro}</div>}

                <div style={{ marginTop: 22 }}>
                  {!dadosOk ? (
                    <>
                      <button type="button" className="wck-btn" disabled>Preencha os dados acima</button>
                      <p className="wck-small" style={{ textAlign: 'center', marginTop: 10 }}>O pagamento libera assim que os dados estiverem completos.</p>
                    </>
                  ) : metodo === 'pix' ? (
                    <button type="button" className="wck-btn" onClick={() => void gerarPix()} disabled={enviando}>
                      {enviando ? <Loader2 className="h-5 w-5 animate-spin" /> : <><QrCode className="h-5 w-5" /> Gerar Pix de {brl(total)}</>}
                    </button>
                  ) : (
                    <>
                      {!publicKey && <p className="wck-small">Carregando o pagamento...</p>}
                      <div id="brick-ingresso" />
                    </>
                  )}
                </div>

                <div className="wck-selos">
                  <span><Lock className="h-3.5 w-3.5" /> Dados protegidos</span>
                  <span><ShieldCheck className="h-3.5 w-3.5" /> Garantia de {ed.garantia_dias} dias</span>
                  <span><Zap className="h-3.5 w-3.5" /> {visual.selo}</span>
                </div>
              </section>
            </>
          )}
        </main>
      </div>
      {rodape}
    </div>
  );
}
