'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { BotaoAjuda } from '@/components/botao-ajuda';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { IconArrowLeft, IconBarcode, IconCheck, IconCopy, IconCreditCard, IconLock, IconQrcode } from '@tabler/icons-react';
import { Logotipo } from '@/components/logo';
import { cn } from '@/lib/utils';
import { criarClienteNavegador } from '@/lib/supabase/client';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { AREA_MEMBROS_URL, chamarCheckout, reais, type Plano, type PlanoId } from '@/lib/assinaturas';

type Fatura = {
  status: string;
  valor: number;
  vencimento: string;
  metodo: 'pix' | 'boleto' | 'cartao' | null;
  pix_copia_cola: string | null;
  pix_qr_base64: string | null;
  boleto_url: string | null;
  boleto_linha: string | null;
};
type Resposta = { token: string; status: string; plano: Plano; acesso_ate: string | null; fatura: Fatura | null; ambiente: string };

const DETALHE: Record<PlanoId, { titulo: string; linha: string; itens: string[] }> = {
  'despertaweb-mensal': {
    titulo: 'Despertaweb mensal',
    linha: 'por mês',
    itens: ['Agenda e ficha de cada cliente', 'Pix direto na sua conta', 'Link da bio', 'Guardião de dados', 'Cancele quando quiser']
  },
  'despertaweb-anual': {
    titulo: 'Despertaweb anual',
    linha: 'por 12 meses',
    itens: ['Tudo do plano mensal', 'Equivale a R$ 39,90 por mês', 'Um pagamento, um ano sem se preocupar']
  },
  'sociedade-idm': {
    titulo: 'Sociedade IDM',
    linha: 'por mês',
    itens: ['A Despertaweb completa', 'Aulas, gravações e materiais na área de membros', 'Supervisão e encontros com colegas', 'Pode ser aprovado para atender pelo Divã IDM']
  }
};

const campo =
  'mt-1.5 w-full rounded-xl border border-[#E1DACE] bg-white px-4 py-3 text-[#101B2D] outline-none transition focus:border-[#2F4A6D] focus:ring-4 focus:ring-[#2F4A6D]/15';

function mascaraCpf(v: string) {
  return v
    .replace(/\D/g, '')
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}
function mascaraZap(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

// 11/12/2026: o middleware manda pra ca quem perdeu o acesso ao painel, com
// `?motivo=`. Sem explicar, a pessoa cai numa tela de pagamento sem entender por
// que foi tirada de onde estava.
const MOTIVO: Record<string, string> = {
  teste_terminou:
    'Os seus 7 dias de teste terminaram. Assine para voltar ao painel \u2014 os seus clientes, a sua agenda e as suas anota\u00e7\u00f5es continuam l\u00e1, do jeito que voc\u00ea deixou.',
  cancelada:
    'A sua assinatura est\u00e1 cancelada, ent\u00e3o o painel ficou indispon\u00edvel. Assine de novo para voltar \u2014 nada do que voc\u00ea registrou foi apagado.'
};

export function Checkout() {
  const params = useSearchParams();
  const motivo = MOTIVO[params.get('motivo') ?? ''] ?? null;
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [planoId, setPlanoId] = useState<PlanoId>((params.get('plano') as PlanoId) || 'despertaweb-mensal');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [cpf, setCpf] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [metodo, setMetodo] = useState<'pix' | 'boleto' | 'cartao'>('pix');
  const [mpKey, setMpKey] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [res, setRes] = useState<Resposta | null>(null);
  const [copiado, setCopiado] = useState('');
  const [ambiente, setAmbiente] = useState('');

  // Link do aviso de renovação: /assinar?pagar=<token> abre a fatura do mês.
  useEffect(() => {
    const token = params.get('pagar');
    if (!token) return;
    chamarCheckout<Resposta>({ acao: 'status', token })
      .then((r) => {
        setRes(r);
        setPlanoId(r.plano.id);
      })
      .catch(() => setErro('Não encontramos esta cobrança. Fale com o Financeiro IDM.'));
  }, [params]);

  useEffect(() => {
    chamarCheckout<{ planos: Plano[]; ambiente: string; mp_public_key: string | null }>({ acao: 'planos' })
      .then((r) => {
        setPlanos(r.planos);
        setAmbiente(r.ambiente);
        setMpKey(r.mp_public_key);
      })
      .catch(() => setErro('Não foi possível carregar os planos. Atualize a página.'));
    if (supabaseConfigurado && !params.get('email')) {
      criarClienteNavegador()
        .auth.getUser()
        .then(({ data }) => {
          if (data.user?.email) setEmail(data.user.email);
          const n = data.user?.user_metadata?.nome;
          if (typeof n === 'string') setNome(n);
        });
    }
  }, [params]);

  // Enquanto o Pix ou boleto está na tela, confere o pagamento a cada 5 s.
  useEffect(() => {
    if (!res || res.status === 'ativa') return;
    const t = setInterval(async () => {
      try {
        const r = await chamarCheckout<Resposta>({ acao: 'status', token: res.token });
        setRes(r);
      } catch {
        /* tenta de novo no próximo ciclo */
      }
    }, 5000);
    return () => clearInterval(t);
  }, [res]);

  // Cartão: Brick do Mercado Pago (mesmo dos workshops). Ele mostra o próprio
  // botão de pagar; os dados pessoais vêm do formulário acima.
  const dadosRef = useRef({ nome, email, cpf, whatsapp, planoId });
  dadosRef.current = { nome, email, cpf, whatsapp, planoId };
  useEffect(() => {
    if (metodo !== 'cartao' || !mpKey || res) return;
    const plano = planos.find((p) => p.id === planoId);
    if (!plano) return;
    let cancelado = false;
    let controle: { unmount: () => void } | null = null;
    const montar = async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const w = window as any;
      if (cancelado || !document.getElementById('brick-cartao')) return;
      const mp = new w.MercadoPago(mpKey, { locale: 'pt-BR' });
      controle = await mp.bricks().create('cardPayment', 'brick-cartao', {
        initialization: { amount: plano.valor, payer: { email: dadosRef.current.email } },
        customization: {
          paymentMethods: { maxInstallments: plano.parcelas_cartao ?? 1 },
          visual: { style: { customVariables: { baseColor: '#2F4A6D' } } }
        },
        callbacks: {
          onReady: () => {},
          onError: () => {},
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          // O Card Payment Brick chama onSubmit(formData) com os dados do cartão
          // direto no argumento (doc do Mercado Pago); `({ formData })` é a assinatura
          // do Payment Brick. Desestruturado errado, chegava undefined e o pagamento
          // quebrava antes de sair do navegador (Zaide, 04/12/2026). Aceita os dois.
          onSubmit: async (dadosCartao: any) => {
            const formData = dadosCartao?.formData ?? dadosCartao;
            setErro('');
            const d = dadosRef.current;
            try {
              const r = await chamarCheckout<Resposta>({
                acao: 'assinar',
                plano_id: d.planoId,
                nome: d.nome,
                email: d.email,
                cpf: d.cpf,
                whatsapp: d.whatsapp,
                metodo: 'cartao',
                origem: 'despertaweb-site',
                cartao: {
                  token: formData.token,
                  payment_method_id: formData.payment_method_id,
                  issuer_id: formData.issuer_id,
                  installments: formData.installments,
                  cpf: formData.payer?.identification?.number
                }
              });
              setRes(r);
            } catch (err) {
              setErro(err instanceof Error ? err.message : 'O cartão não foi aceito.');
              throw err;
            }
          }
        }
      });
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (!(window as any).MercadoPago) {
      const s = document.createElement('script');
      s.src = 'https://sdk.mercadopago.com/js/v2';
      s.onload = () => void montar();
      document.body.appendChild(s);
    } else void montar();
    return () => {
      cancelado = true;
      controle?.unmount();
    };
  }, [metodo, mpKey, planoId, planos, res]);

  const plano = useMemo(() => planos.find((p) => p.id === planoId), [planos, planoId]);
  const detalhe = DETALHE[planoId];

  async function assinar(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const r = await chamarCheckout<Resposta>({ acao: 'assinar', plano_id: planoId, nome, email, cpf, whatsapp, metodo, origem: 'despertaweb-site' });
      setRes(r);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível concluir agora.');
    } finally {
      setEnviando(false);
    }
  }

  async function copiar(texto: string, qual: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(qual);
      setTimeout(() => setCopiado(''), 2500);
    } catch {
      /* sem permissão de copiar: o código continua visível na tela */
    }
  }

  const pago = res?.status === 'ativa';
  const ehSociedade = planoId === 'sociedade-idm';

  return (
    <div className='min-h-dvh bg-[#FBF7F2] text-[#101B2D]'>
      <header className='bg-[linear-gradient(170deg,#101B2D_0%,#1F3352_100%)]'>
        <div className='mx-auto flex h-16 max-w-5xl items-center justify-between px-5'>
          <Link href='/' aria-label='Voltar para o site'>
            <Logotipo sobreEscuro className='text-[26px]' />
          </Link>
          <span className='flex items-center gap-1.5 text-xs text-[#FBF7F2]/70'>
            <IconLock className='size-3.5' /> Pagamento seguro pela Efí
          </span>
        </div>
      </header>

      {motivo && (
        <div className='border-b border-[#E1DACE] bg-[#2F4A6D]/[0.06] px-5 py-3'>
          <p className='mx-auto max-w-5xl text-sm text-[#2F4A6D]'>{motivo}</p>
        </div>
      )}

      {ambiente === 'homolog' && (
        <div className='bg-[#F6C667]/30 px-5 py-2 text-center text-sm font-medium text-[#6B4A0E]'>
          Ambiente de teste: nenhum valor é cobrado de verdade.
        </div>
      )}

      <main className='mx-auto grid max-w-5xl gap-8 px-5 py-10 lg:grid-cols-[1fr_380px]'>
        <section>
          {!res ? (
            <form onSubmit={assinar} className='grid gap-6'>
              <div>
                <Link href='/#planos' className='inline-flex items-center gap-1 text-sm text-[#5C6B8A] hover:text-[#101B2D]'>
                  <IconArrowLeft className='size-4' /> Ver os planos
                </Link>
                <h1 className='font-titulo mt-3 text-4xl md:text-5xl'>Falta pouco.</h1>
                <p className='mt-2 text-[#5C6B8A]'>Escolha o plano, preencha os seus dados e pague com Pix, boleto ou cartão.</p>
                <Link href='/ajuda/assinatura' target='_blank' className='mt-2 inline-block text-sm text-[#2F4A6D] underline'>
                  Como funciona a assinatura, a renovação e o cancelamento
                </Link>
              </div>

              <div className='grid gap-3 sm:grid-cols-3'>
                {(planos.length ? planos : []).map((p) => (
                  <button
                    key={p.id}
                    type='button'
                    onClick={() => setPlanoId(p.id)}
                    className={cn(
                      'rounded-2xl border-2 p-4 text-left transition',
                      planoId === p.id ? 'border-[#2F4A6D] bg-white shadow-md' : 'border-[#E6E0D6] hover:border-[#9FB3CF]'
                    )}
                  >
                    <div className='text-sm font-semibold'>{DETALHE[p.id]?.titulo ?? p.nome}</div>
                    <div className='mt-1 text-xl font-bold tabular-nums'>{reais(p.valor)}</div>
                    <div className='text-xs text-[#5C6B8A]'>{DETALHE[p.id]?.linha}</div>
                  </button>
                ))}
              </div>

              <div className='grid gap-4 rounded-2xl border border-[#E6E0D6] bg-white p-5'>
                <label className='text-sm font-medium'>
                  Nome completo
                  <input className={campo} value={nome} onChange={(e) => setNome(e.target.value)} autoComplete='name' required />
                </label>
                <label className='text-sm font-medium'>
                  E-mail
                  <input className={campo} type='email' value={email} onChange={(e) => setEmail(e.target.value)} autoComplete='email' required />
                  <span className='mt-1 block text-xs font-normal text-[#5C6B8A]'>
                    {ehSociedade ? 'Use o mesmo e-mail da sua conta: é por ele que liberamos a área de membros.' : 'Use o mesmo e-mail da sua conta na Despertaweb.'}
                  </span>
                </label>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <label className='text-sm font-medium'>
                    CPF
                    <input className={campo} inputMode='numeric' value={cpf} onChange={(e) => setCpf(mascaraCpf(e.target.value))} required />
                  </label>
                  <label className='text-sm font-medium'>
                    WhatsApp
                    <input className={campo} inputMode='tel' value={whatsapp} onChange={(e) => setWhatsapp(mascaraZap(e.target.value))} required />
                  </label>
                </div>
              </div>

              <div className='grid gap-3 sm:grid-cols-3'>
                {(
                  [
                    ['pix', 'Pix', 'Confirma na hora', IconQrcode],
                    ['boleto', 'Boleto', 'Compensa em até 3 dias úteis', IconBarcode],
                    ['cartao', 'Cartão', planoId === 'despertaweb-anual' ? 'Em até 12x' : 'Cobrança automática todo mês', IconCreditCard]
                  ] as const
                ).map(([v, t, d, Icone]) => (
                  <button
                    key={v}
                    type='button'
                    onClick={() => setMetodo(v)}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition',
                      metodo === v ? 'border-[#2F4A6D] bg-white shadow-md' : 'border-[#E6E0D6] hover:border-[#9FB3CF]'
                    )}
                  >
                    <Icone className='size-6 text-[#2F4A6D]' />
                    <span>
                      <span className='block font-semibold'>{t}</span>
                      <span className='text-xs text-[#5C6B8A]'>{d}</span>
                    </span>
                  </button>
                ))}
              </div>
              <p className='text-xs text-[#5C6B8A]'>Pix Automático chega em breve.</p>

              {metodo === 'cartao' && (
                <div className='rounded-2xl border border-[#E6E0D6] bg-white p-3'>
                  {!mpKey && <p className='p-3 text-sm text-[#5C6B8A]'>Carregando o pagamento no cartão...</p>}
                  <div id='brick-cartao' />
                  <p className='px-3 pb-2 text-xs text-[#5C6B8A]'>O número do cartão vai direto para o Mercado Pago. A Despertaweb não vê nem guarda.</p>
                </div>
              )}

              {erro && <p className='rounded-xl bg-[#FCE8DF] px-4 py-3 text-sm text-[#8A3B22]'>{erro}</p>}

              <button
                type='submit'
                hidden={metodo === 'cartao'}
                disabled={enviando || !plano}
                className='rounded-full bg-[#101B2D] px-6 py-4 font-semibold text-[#FBF7F2] shadow-lg transition hover:bg-[#1F3352] disabled:opacity-60'
              >
                {enviando ? 'Gerando o pagamento...' : `Gerar ${metodo === 'pix' ? 'Pix' : 'boleto'} de ${plano ? reais(plano.valor) : '...'}`}
              </button>
            </form>
          ) : pago ? (
            <div className='rounded-3xl border border-[#E6E0D6] bg-white p-8 text-center'>
              <div className='mx-auto grid size-16 place-items-center rounded-full bg-[#EAEEF5] text-[#1F3352]'>
                <IconCheck className='size-8' />
              </div>
              <h1 className='font-titulo mt-5 text-4xl'>Pagamento confirmado.</h1>
              <p className='mt-2 text-[#5C6B8A]'>
                {res.plano.produto === 'sociedade'
                  ? 'Bem-vindo à Sociedade IDM. A área de membros já está liberada no seu e-mail.'
                  : 'A sua assinatura da Despertaweb está ativa.'}
              </p>
              <div className='mt-6 flex flex-wrap justify-center gap-3'>
                {res.plano.produto === 'sociedade' && (
                  <a href={AREA_MEMBROS_URL} className='rounded-full bg-[#F6C667] px-6 py-3 font-semibold text-[#101B2D]'>
                    Abrir a área de membros
                  </a>
                )}
                <Link href='/dashboard/overview' className='rounded-full bg-[#101B2D] px-6 py-3 font-semibold text-[#FBF7F2]'>
                  Ir para o painel
                </Link>
              </div>
            </div>
          ) : (
            <div className='rounded-3xl border border-[#E6E0D6] bg-white p-6 md:p-8'>
              <h1 className='font-titulo text-4xl'>
                {res.fatura?.metodo === 'boleto' ? 'Seu boleto está pronto.' : res.fatura?.metodo === 'cartao' ? 'Pagamento no cartão em análise.' : 'Pague com o Pix.'}
              </h1>
              <p className='mt-2 text-[#5C6B8A]'>Assim que o pagamento cair, esta tela confirma sozinha.</p>
              {res.fatura?.metodo === 'pix' && res.fatura.pix_copia_cola && (
                <div className='mt-6 grid items-center gap-6 md:grid-cols-[220px_1fr]'>
                  {res.fatura.pix_qr_base64 && <img src={res.fatura.pix_qr_base64} alt='QR Code do Pix' className='mx-auto w-full max-w-[220px] rounded-xl border p-2' />}
                  <div className='min-w-0'>
                    <p className='text-sm text-[#5C6B8A]'>Abra o app do banco, escolha Pix e leia o QR Code, ou copie o código:</p>
                    <p className='mt-3 rounded-xl bg-[#F2EEE7] p-3 font-mono text-xs break-all'>{res.fatura.pix_copia_cola}</p>
                    <button
                      type='button'
                      onClick={() => copiar(res.fatura!.pix_copia_cola!, 'pix')}
                      className='mt-3 inline-flex items-center gap-2 rounded-full bg-[#101B2D] px-5 py-3 text-sm font-semibold text-[#FBF7F2]'
                    >
                      {copiado === 'pix' ? <IconCheck className='size-4' /> : <IconCopy className='size-4' />}
                      {copiado === 'pix' ? 'Código copiado' : 'Copiar código Pix'}
                    </button>
                  </div>
                </div>
              )}
              {res.fatura?.metodo === 'boleto' && res.fatura.boleto_url && (
                <div className='mt-6 grid gap-3'>
                  {res.fatura.boleto_linha && (
                    <>
                      <p className='rounded-xl bg-[#F2EEE7] p-3 font-mono text-xs break-all'>{res.fatura.boleto_linha}</p>
                      <button
                        type='button'
                        onClick={() => copiar(res.fatura!.boleto_linha!, 'boleto')}
                        className='inline-flex w-fit items-center gap-2 rounded-full border border-[#101B2D] px-5 py-3 text-sm font-semibold'
                      >
                        {copiado === 'boleto' ? <IconCheck className='size-4' /> : <IconCopy className='size-4' />}
                        {copiado === 'boleto' ? 'Linha copiada' : 'Copiar linha digitável'}
                      </button>
                    </>
                  )}
                  <a href={res.fatura.boleto_url} target='_blank' rel='noreferrer' className='w-fit rounded-full bg-[#101B2D] px-5 py-3 text-sm font-semibold text-[#FBF7F2]'>
                    Abrir o boleto
                  </a>
                  <p className='text-xs text-[#5C6B8A]'>Vence em {new Date(`${res.fatura.vencimento}T12:00:00-03:00`).toLocaleDateString('pt-BR')}. O acesso é liberado quando o banco compensar.</p>
                </div>
              )}
              <button type='button' onClick={() => setRes(null)} className='mt-8 text-sm text-[#5C6B8A] underline'>
                Trocar a forma de pagamento
              </button>
            </div>
          )}
        </section>

        <aside className='h-fit rounded-3xl bg-[linear-gradient(170deg,#101B2D_0%,#1F3352_70%,#2F4A6D_100%)] p-6 text-[#FBF7F2] lg:sticky lg:top-6'>
          <div className='text-xs font-semibold tracking-[0.2em] text-[#F2A68B] uppercase'>Resumo</div>
          <div className='font-titulo mt-3 text-3xl'>{detalhe?.titulo}</div>
          <div className='mt-1 text-3xl font-bold tabular-nums'>
            {plano ? reais(plano.valor) : '...'} <span className='text-sm font-normal text-[#FBF7F2]/60'>{detalhe?.linha}</span>
          </div>
          <ul className='mt-6 space-y-2.5 text-sm text-[#FBF7F2]/80'>
            {detalhe?.itens.map((i) => (
              <li key={i} className='flex gap-2'>
                <IconCheck className='mt-0.5 size-4 shrink-0 text-[#F6C667]' /> {i}
              </li>
            ))}
          </ul>
          {planoId !== 'despertaweb-anual' && (
            <p className='mt-6 border-t border-white/10 pt-4 text-xs text-[#FBF7F2]/60'>
              Renovação mensal. Se um pagamento não for feito, o acesso continua por mais 5 dias depois do vencimento e então é pausado, até você pagar.
            </p>
          )}
        </aside>
      </main>
    </div>
  );
}
