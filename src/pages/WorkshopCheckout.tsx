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
 * Visual: o mesmo da ficha de matrícula (navy + dourado). O branco
 * genérico de antes "parecia phishing" (Pedro, 13/11/2026).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, AlertCircle, CheckCircle2, Plus, CreditCard, QrCode, Copy, Check, CalendarDays, Sparkles } from 'lucide-react';
import './matricula/matricula-reference.css';

const FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;
const IDM_LOGO = 'https://turma47.semanadodespertar.online/lovable-uploads/1b0d4a56-e01f-4ce0-b2f7-0eecf33da536.png';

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
    QRCode.toDataURL(pix.copia_e_cola, { width: 240, margin: 1 }).then(setQr).catch(() => setQr(''));
  }, [pix]);
  return (
    <div className="pix-container">
      <div className="pix-amount-badge">
        <span className="pix-amount-label">{rotulo}</span>
        <span className="pix-amount-value">{brl(valor)}</span>
      </div>
      <div className="pix-code-wrap">
        <p className="pix-code-label">Código Pix copia e cola</p>
        <div className="pix-code-box">
          <div className="pix-code-input">{pix.copia_e_cola}</div>
          <button type="button" className={`btn-copy ${copiado ? 'copied' : ''}`}
            onClick={async () => { if (await copiar(pix.copia_e_cola)) { setCopiado(true); setTimeout(() => setCopiado(false), 2500); } }}>
            {copiado ? <><Check className="h-3.5 w-3.5" /> Copiado</> : <><Copy className="h-3.5 w-3.5" /> Copiar</>}
          </button>
        </div>
      </div>
      {qr && <div className="qr-wrapper"><img src={qr} alt="QR Code do Pix" /></div>}
      <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
        <Loader2 className="h-4 w-4 animate-spin" /> Aguardando o pagamento. Esta tela atualiza sozinha.
      </p>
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
        customization: { paymentMethods: { maxInstallments: 1 } },
        callbacks: {
          onReady: () => {},
          onError: (e: unknown) => console.error(e),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          onSubmit: ({ formData }: any) => aoEnviarRef.current({
            token: formData.token,
            payment_method_id: formData.payment_method_id,
            issuer_id: formData.issuer_id,
            cpf: formData.payer?.identification?.number,
          }),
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
  }, [opts.ativo, opts.publicKey, opts.valorCentavos, opts.containerId]);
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
          valor_centavos: 3700, inicio_em: '2026-12-19T17:00:00Z', duracao_minutos: 150,
          pede_dados_nascimento: true, garantia_dias: 7,
          bump_ativo: true, bump_nome: 'As 11 Datas de Ouro de 2027',
          bump_descricao: 'A planilha com os dias certos do seu ano para decidir, assinar e começar, calculada para o seu número. Chega junto com o seu mapa.',
          bump_valor_centavos: 2400,
          upsell_ativo: true, upsell_nome: 'Sala VIP do Workshop',
          upsell_descricao: 'Quer ir mais fundo no sábado? Um encontro fechado com o Rodrygo logo depois do workshop.',
          upsell_itens: [
            '30 minutos fechados com o Rodrygo, logo depois do workshop, para as suas perguntas',
            'O Mapa 7 Esferas de mais duas pessoas da sua família',
            'A gravação do workshop para sempre, não só por 7 dias',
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
        'bump_ativo,bump_nome,bump_descricao,bump_valor_centavos,upsell_ativo,upsell_nome,upsell_descricao,upsell_itens,upsell_valor_centavos')
      .eq('slug', slug).eq('ativo', true).maybeSingle()
      .then(({ data }) => { if (vivo) { setEd(data as Edicao | null); setCarregando(false); } });
    fetch(`${FN}/mp-public-key`).then(r => r.json()).then(d => setPublicKey(d.publicKey ?? null)).catch(() => {});
    return () => { vivo = false; };
  }, [slug]);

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

  function aposPago() {
    setPix(null);
    setTela(ed?.upsell_ativo ? 'upsell' : 'obrigado');
  }

  async function gerarPix() {
    if (!dadosOk || enviando) return;
    setEnviando(true); setErro('');
    try {
      const j = await chamar({ acao: 'pagar', metodo: 'pix', ...corpoBase() });
      setInscricaoId(j.inscricao_id);
      if (j.status === 'pago') { aposPago(); return; }
      setPix(j.pix); setValorPix(j.valor_centavos); setTela('aguardando');
    } catch (e) { setErro((e as Error).message); } finally { setEnviando(false); }
  }

  useBrickCartao({
    containerId: 'brick-ingresso', publicKey, valorCentavos: total, email,
    ativo: tela === 'dados' && metodo === 'cartao' && dadosOk && !!ed,
    aoEnviar: async (cartao) => {
      setErro('');
      const j = await chamar({ acao: 'pagar', metodo: 'cartao', cartao, ...corpoBase() });
      if (j.inscricao_id) setInscricaoId(j.inscricao_id);
      if (j.status === 'recusado') { const m = mensagemRecusa(j.status_detail); setErro(m); throw new Error(m); }
      if (j.status === 'pago') aposPago();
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
      if (j.upsell_status === 'pago') { setUpsellPago(true); setTela('obrigado'); }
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
        if (esperandoIngresso && j.status === 'pago') aposPago();
        if (esperandoUpsell && j.upsell_status === 'pago') { setUpsellPago(true); setTela('obrigado'); }
      } catch { /* tenta de novo no próximo ciclo */ }
    }, 4000);
    return () => clearInterval(t);
  }, [tela, inscricaoId, upsellPix]);

  async function upsellNoPix() {
    if (!inscricaoId || upsellEnviando) return;
    setUpsellEnviando(true); setUpsellErro(''); setUpsellMetodo('pix');
    try {
      const j = await chamar({ acao: 'upsell', inscricao_id: inscricaoId, metodo: 'pix' });
      if (j.upsell_status === 'pago') { setUpsellPago(true); setTela('obrigado'); return; }
      setUpsellPix(j.pix);
    } catch (e) { setUpsellErro((e as Error).message); } finally { setUpsellEnviando(false); }
  }

  // ─────────────────────────────────────────────────────────────── telas
  if (carregando) {
    return <div className="idm-matricula" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--navy-deeper)' }}>
      <Loader2 className="h-10 w-10 animate-spin" style={{ color: 'var(--gold-light)' }} />
    </div>;
  }

  if (!ed) {
    return <div className="idm-matricula">
      <div className="pay-header"><div className="pay-header-badge">Instituto Despertamente</div><h2 className="pay-header-title">Inscrições fechadas</h2></div>
      <div className="pay-body" style={{ textAlign: 'center' }}>
        <AlertCircle className="h-12 w-12 mx-auto" style={{ color: 'var(--error)' }} />
        <p style={{ marginTop: 'var(--space-4)', color: 'var(--text-muted)' }}>Este workshop não está com inscrições abertas no momento.</p>
      </div>
    </div>;
  }

  const quando = dataDoEncontro(ed.inicio_em, ed.duracao_minutos);

  if (tela === 'obrigado') {
    return <div className="idm-matricula">
      <div className="obrigado-wrap" style={{ minHeight: '100vh' }}>
        <div className="obrigado-seal"><CheckCircle2 className="obrigado-check" /></div>
        <div className="obrigado-eyebrow">Inscrição confirmada</div>
        <h1 className="obrigado-title">Nos vemos lá!</h1>
        <div className="obrigado-instituto">{ed.titulo} · Instituto Despertamente</div>
        <div className="obrigado-rule" />
        <div className="obrigado-card">
          {quando && <p style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}><CalendarDays className="h-4 w-4" /> {quando}</p>}
          {ed.pede_dados_nascimento && inscricaoId && (
            <>
              <p style={{ marginTop: 12 }}>O seu <b>Mapa 7 Esferas</b> já está pronto. Abra agora e leve para o encontro:</p>
              <a className="btn-submit" style={{ marginTop: 12, display: 'inline-flex', textDecoration: 'none' }}
                href={`https://mapa.seunumerologo.com.br/mapa-7-esferas?ws=${inscricaoId}`} target="_blank" rel="noopener noreferrer">
                <span className="btn-text">Abrir o meu Mapa 7 Esferas</span>
              </a>
              <p style={{ marginTop: 8, fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                Guarde este link: ele também chega por e-mail e WhatsApp.
              </p>
            </>
          )}
          {upsellPago && <p style={{ marginTop: 12 }}>A sua <b>{ed.upsell_nome}</b> está confirmada. Os detalhes chegam junto com o link do workshop.</p>}
          <p style={{ marginTop: 12 }}>O link da transmissão é enviado no dia, por e-mail e WhatsApp.</p>
          <p style={{ marginTop: 12, fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
            Garantia de {ed.garantia_dias} dias: se não for para você, devolvemos o valor.
          </p>
        </div>
      </div>
    </div>;
  }

  return (
    <div className="idm-matricula">
      <div className="pay-header">
        <img src={IDM_LOGO} alt="Instituto Despertamente" style={{ height: 36, margin: '0 auto var(--space-4)', display: 'block' }} loading="lazy" />
        <div className="pay-header-badge">Workshop online ao vivo</div>
        <h2 className="pay-header-title">{ed.titulo}</h2>
        {quando && <p className="pay-header-name">{quando}</p>}
      </div>

      <div className="pay-body">
        {/* ───────────────────────────── UPSELL ───────────────────────────── */}
        {tela === 'upsell' && (
          <>
            <div className="global-error show" style={{ background: '#F0F7F1', borderLeftColor: '#1A5C2A', color: '#1A5C2A', marginBottom: 'var(--space-6)' }}>
              <CheckCircle2 className="h-4 w-4" style={{ display: 'inline', marginRight: 6, verticalAlign: '-3px' }} />
              O seu lugar no workshop está garantido.
            </div>
            <p className="section-eyebrow" style={{ textAlign: 'center' }}>Antes de fechar esta página</p>
            <h3 className="pay-header-title" style={{ color: 'var(--navy)', textAlign: 'center', fontSize: '1.5rem', margin: 'var(--space-2) 0 var(--space-4)' }}>
              <Sparkles className="h-5 w-5" style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px', color: 'var(--gold)' }} />
              {ed.upsell_nome}
            </h3>
            {ed.upsell_descricao && <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }}>{ed.upsell_descricao}</p>}
            {ed.upsell_itens?.length ? (
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 var(--space-6)' }}>
                {ed.upsell_itens.map((it) => (
                  <li key={it} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid rgba(0,0,0,0.06)', fontSize: '0.9375rem' }}>
                    <Check className="h-4 w-4" style={{ color: 'var(--gold)', flexShrink: 0, marginTop: 3 }} /> {it}
                  </li>
                ))}
              </ul>
            ) : null}

            {upsellErro && <div className="global-error show" style={{ marginBottom: 'var(--space-4)' }}>{upsellErro}</div>}

            {upsellPix ? (
              <BlocoPix pix={upsellPix} valor={ed.upsell_valor_centavos ?? 0} rotulo={ed.upsell_nome ?? 'Total'} />
            ) : upsellMetodo === 'cartao' ? (
              <div id="brick-upsell" />
            ) : (
              <>
                <button type="button" className="btn-submit" onClick={() => void upsellNoPix()} disabled={upsellEnviando}>
                  {upsellEnviando ? <Loader2 className="h-4 w-4 animate-spin" />
                    : <span className="btn-text">Sim, quero — + {brl(ed.upsell_valor_centavos ?? 0)} no Pix</span>}
                </button>
                <button type="button" onClick={() => setUpsellMetodo('cartao')}
                  style={{ display: 'block', margin: 'var(--space-3) auto 0', background: 'none', border: 0, color: 'var(--navy)', textDecoration: 'underline', fontSize: '0.875rem', cursor: 'pointer' }}>
                  Prefiro pagar no cartão
                </button>
              </>
            )}

            <button type="button" onClick={() => setTela('obrigado')}
              style={{ display: 'block', margin: 'var(--space-6) auto 0', background: 'none', border: 0, color: 'var(--text-muted)', fontSize: '0.8125rem', cursor: 'pointer' }}>
              Não, obrigado. Vou só com o workshop.
            </button>
          </>
        )}

        {/* ──────────────────────────── AGUARDANDO ─────────────────────────── */}
        {tela === 'aguardando' && pix && (
          <>
            <BlocoPix pix={pix} valor={valorPix} rotulo="Total no Pix" />
            <button type="button" onClick={() => { setPix(null); setTela('dados'); }}
              style={{ display: 'block', margin: 'var(--space-6) auto 0', background: 'none', border: 0, color: 'var(--navy)', textDecoration: 'underline', fontSize: '0.875rem', cursor: 'pointer' }}>
              Voltar e pagar no cartão
            </button>
          </>
        )}

        {/* ─────────────────────────────── DADOS ────────────────────────────── */}
        {tela === 'dados' && (
          <>
            <div className="pix-amount-badge" style={{ margin: '0 auto var(--space-8)', display: 'flex', width: 'fit-content' }}>
              <span className="pix-amount-label">Ingresso</span>
              <span className="pix-amount-value">{brl(ed.valor_centavos)}</span>
            </div>

            <div className="field-grid" style={{ marginBottom: 'var(--space-6)' }}>
              <div className="field span-full">
                <label className="field-label">Seu nome<span className="field-required">*</span></label>
                <input type="text" autoComplete="name" placeholder="Como você gosta de ser chamada" value={nome} onChange={e => setNome(e.target.value)} />
              </div>
              <div className="field span-full">
                <label className="field-label">WhatsApp<span className="field-required">*</span></label>
                <input type="tel" autoComplete="tel" placeholder="(11) 91234-5678" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} />
              </div>
              <div className="field span-full">
                <label className="field-label">E-mail<span className="field-required">*</span></label>
                <input type="email" autoComplete="email" placeholder="seu@email.com" value={email} onChange={e => setEmail(e.target.value)} />
              </div>

              {ed.pede_dados_nascimento && (
                <>
                  <div className="field span-full">
                    <label className="field-label">Nome completo de nascimento<span className="field-required">*</span></label>
                    <input type="text" placeholder="Exatamente como na certidão" value={nomeNasc} onChange={e => setNomeNasc(e.target.value)} />
                    <p className="field-hint">Três esferas do mapa são calculadas pelas letras do nome com que você foi registrada, não pelo nome que usa hoje.</p>
                  </div>
                  <div className="field span-full">
                    <label className="field-label">Data de nascimento<span className="field-required">*</span></label>
                    <div className="date-selects" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 1.4fr', gap: 8 }}>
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
                </>
              )}
              <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)}
                style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} aria-hidden="true" />
            </div>

            {ed.bump_ativo && ed.bump_valor_centavos != null && (
              <label className="pay-card"
                style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-4)', padding: 'var(--space-5)', cursor: 'pointer', marginBottom: 'var(--space-6)', borderColor: bump ? 'var(--navy)' : undefined, borderStyle: 'dashed' }}>
                <input type="checkbox" style={{ marginTop: 4, width: 18, height: 18, accentColor: 'var(--navy)' }}
                  checked={bump} onChange={e => setBump(e.target.checked)} />
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Plus className="h-3.5 w-3.5" /> Sim, quero {ed.bump_nome} por + {brl(ed.bump_valor_centavos)}
                  </p>
                  {ed.bump_descricao && <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: 4 }}>{ed.bump_descricao}</p>}
                </div>
              </label>
            )}

            <div className="statement-divider" style={{ margin: '0 0 var(--space-8) 0' }}>
              <span className="statement-tag">Total</span>
              <span className="statement-text" style={{ fontWeight: 700, color: '#F5F0E4' }}>{brl(total)}</span>
            </div>

            {erro && <div className="global-error show" style={{ marginBottom: 'var(--space-6)' }}>{erro}</div>}

            {!dadosOk ? (
              <p style={{ textAlign: 'center', fontSize: '0.8125rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                Preencha os dados acima para liberar o pagamento.
              </p>
            ) : (
              <div className="pay-options">
                <div className={`pay-card ${metodo === 'pix' ? 'active' : ''}`}>
                  <div className="pay-card-header" onClick={() => setMetodo('pix')} style={{ cursor: 'pointer' }}>
                    <div className="pay-card-icon"><QrCode className="h-5 w-5" /></div>
                    <div className="pay-card-info">
                      <div className="pay-card-title">Pix</div>
                      <div className="pay-card-sub">Confirmação na hora</div>
                    </div>
                    <div className="pay-card-check">{metodo === 'pix' ? '✓' : ''}</div>
                  </div>
                  <div className="pay-card-body" style={{ display: metodo === 'pix' ? 'block' : 'none' }}>
                    <button type="button" className="btn-submit" style={{ marginTop: 'var(--space-4)' }} onClick={() => void gerarPix()} disabled={enviando}>
                      {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <span className="btn-text">Gerar Pix de {brl(total)}</span>}
                    </button>
                  </div>
                </div>

                <div className={`pay-card ${metodo === 'cartao' ? 'active' : ''}`}>
                  <div className="pay-card-header" onClick={() => setMetodo('cartao')} style={{ cursor: 'pointer' }}>
                    <div className="pay-card-icon"><CreditCard className="h-5 w-5" /></div>
                    <div className="pay-card-info">
                      <div className="pay-card-title">Cartão de crédito</div>
                      <div className="pay-card-sub">À vista</div>
                    </div>
                    <div className="pay-card-check">{metodo === 'cartao' ? '✓' : ''}</div>
                  </div>
                  <div className="pay-card-body" style={{ display: metodo === 'cartao' ? 'block' : 'none' }}>
                    {!publicKey && <p className="field-hint">Carregando o pagamento...</p>}
                    <div id="brick-ingresso" style={{ paddingTop: 'var(--space-4)' }} />
                  </div>
                </div>
              </div>
            )}

            <p className="pay-footer-note">
              <span className="lock-icon">🔒</span> Garantia de {ed.garantia_dias} dias. Pix pela Efí, cartão pelo Mercado Pago.
            </p>
          </>
        )}
      </div>

      <div className="site-footer">
        <p className="footer-logo">Instituto Despertamente</p>
        <div className="footer-rule" />
        <p className="footer-note">
          <a href="/politica-de-privacidade#privacidade" style={{ color: 'inherit', textDecoration: 'underline' }}>Política de Privacidade</a>
          {' · '}
          <a href="/termos-de-uso#termos" style={{ color: 'inherit', textDecoration: 'underline' }}>Termos de Uso</a>
        </p>
        <p className="footer-note" style={{ marginTop: 'var(--space-2)' }}>CNPJ 55.184.481/0001-24</p>
      </div>
    </div>
  );
}
