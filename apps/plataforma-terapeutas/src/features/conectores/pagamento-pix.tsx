'use client';

import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { IconCheck, IconCopy, IconLock } from '@tabler/icons-react';
import { gerarPixCopiaECola } from '@/lib/pix';

export type DadosPagamento = {
  id: string;
  descricao: string;
  valor: number;
  status: string;
  vencimento: string | null;
  profissional: string;
  foto_url: string | null;
  chave: string;
  nome_recebedor: string;
  cidade: string;
};

const reais = (v: number) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function PagamentoPix({ dados }: { dados: DadosPagamento }) {
  const codigo = useMemo(
    () =>
      gerarPixCopiaECola({
        chave: dados.chave,
        nome: dados.nome_recebedor,
        cidade: dados.cidade,
        valor: Number(dados.valor),
        identificador: dados.id.replace(/-/g, '').slice(0, 25)
      }),
    [dados]
  );
  const [qr, setQr] = useState('');
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    QRCode.toDataURL(codigo, { width: 520, margin: 1, color: { dark: '#1E2A26', light: '#FFFFFF' } }).then(setQr);
  }, [codigo]);

  const pago = dados.status === 'paga';
  const indisponivel = dados.status === 'cancelada' || dados.status === 'estornada';

  return (
    <main className='min-h-dvh bg-[#F7F3EC] px-4 py-10 text-[#1E2A26]'>
      <div className='mx-auto max-w-sm'>
        <div className='rounded-3xl bg-white p-6 text-center shadow-lg'>
          {dados.foto_url ? (
            // foto de perfil do profissional
            <img src={dados.foto_url} alt={dados.profissional} className='mx-auto size-16 rounded-full object-cover' />
          ) : null}
          <p className='mt-3 text-sm text-[#5B6B65]'>Pagamento para</p>
          <h1 className='font-titulo text-xl font-semibold'>{dados.profissional}</h1>
          <p className='mt-4 text-sm text-[#5B6B65]'>{dados.descricao}</p>
          <p className='mt-1 text-3xl font-bold tabular-nums'>{reais(dados.valor)}</p>

          {pago ? (
            <div className='mt-6 flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700'>
              <IconCheck className='size-5' /> Este pagamento já foi recebido.
            </div>
          ) : indisponivel ? (
            <div className='mt-6 rounded-2xl bg-neutral-100 p-4 text-sm'>Esta cobrança foi cancelada. Fale com o profissional.</div>
          ) : (
            <>
              <div className='mt-5 rounded-2xl border p-3'>
                {qr ? <img src={qr} alt='QR Code do Pix' className='mx-auto w-full max-w-[260px]' /> : <div className='mx-auto aspect-square w-full max-w-[260px] animate-pulse rounded-lg bg-neutral-100' />}
              </div>
              <p className='mt-3 text-xs text-[#5B6B65]'>Abra o app do seu banco, escolha Pix e leia o QR Code. Ou copie o código abaixo.</p>
              <button
                type='button'
                onClick={async () => {
                  await navigator.clipboard.writeText(codigo);
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 2500);
                }}
                className='mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1F5C4A] px-4 py-3.5 text-sm font-semibold text-white'
              >
                {copiado ? <IconCheck className='size-5' /> : <IconCopy className='size-5' />}
                {copiado ? 'Código copiado' : 'Copiar código Pix'}
              </button>
              <p className='mt-4 text-xs break-all text-[#5B6B65]'>
                Recebedor: <strong>{dados.nome_recebedor}</strong>. Confira o nome no app do banco antes de confirmar.
              </p>
            </>
          )}
        </div>
        <p className='mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-[#5B6B65]'>
          <IconLock className='size-3.5' /> O pagamento vai direto para a conta do profissional. Página gerada pela Despertaweb by IDM.
        </p>
      </div>
    </main>
  );
}
