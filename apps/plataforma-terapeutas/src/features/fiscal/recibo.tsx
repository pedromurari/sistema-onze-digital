'use client';

import Link from 'next/link';
import { toast } from 'sonner';
import { IconArrowLeft, IconCheck, IconPrinter } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { dataSP, diaSP, reais } from '@/lib/datas';
import { useAtualizarDocumento, usePerfilFiscal, useRecebimento } from './dados';

// Recibo simples de prestação de serviço, para quem atende sem CNPJ (ou
// quer dar um comprovante ao cliente). Não é nota fiscal.
export function Recibo({ id }: { id: string }) {
  const rec = useRecebimento(id);
  const perfil = usePerfilFiscal();
  const atualizar = useAtualizarDocumento();

  if (rec.isLoading || perfil.isLoading) return <Skeleton className='m-6 h-96 rounded-xl' />;
  const r = rec.data;
  if (!r) return <p className='text-muted-foreground p-6'>Recebimento não encontrado.</p>;

  const t = perfil.data?.terapeuta;
  const p = perfil.data?.perfil;
  const marcado = r.documento_tipo === 'recibo';

  async function marcar() {
    try {
      await atualizar.mutateAsync({ id, documento_tipo: 'recibo', documento_em: diaSP(new Date()) });
      toast.success('Marcado como recibo emitido.');
    } catch {
      toast.error('Não foi possível marcar.');
    }
  }

  return (
    <div className='flex flex-col items-center gap-4 p-4 md:p-8'>
      <style>{`@media print { body * { visibility: hidden !important; } #recibo, #recibo * { visibility: visible !important; } #recibo { position: absolute; left: 0; top: 0; width: 100%; border: 0 !important; box-shadow: none !important; } }`}</style>
      <div className='flex w-full max-w-2xl flex-wrap items-center justify-between gap-2'>
        <Link href='/dashboard/nota-fiscal' className='text-muted-foreground hover:text-foreground flex items-center gap-1 text-sm'>
          <IconArrowLeft className='size-4' /> Fiscal e notas
        </Link>
        <div className='flex gap-2'>
          <Button variant='outline' onClick={marcar} disabled={marcado || atualizar.isPending}>
            <IconCheck /> {marcado ? 'Recibo registrado' : 'Marcar como emitido'}
          </Button>
          <Button onClick={() => window.print()}>
            <IconPrinter /> Imprimir ou salvar PDF
          </Button>
        </div>
      </div>

      <div id='recibo' className='w-full max-w-2xl rounded-2xl border bg-white p-8 text-[#101B2D] shadow-sm md:p-12'>
        <div className='flex items-start justify-between gap-4 border-b pb-6'>
          <div>
            <div className='font-titulo text-4xl'>Recibo</div>
            <div className='mt-1 text-sm text-[#5C6B8A]'>Prestação de serviço</div>
          </div>
          <div className='text-right'>
            <div className='text-sm text-[#5C6B8A]'>Valor</div>
            <div className='text-2xl font-bold tabular-nums'>{reais(Number(r.valor), true)}</div>
          </div>
        </div>
        <p className='mt-6 leading-relaxed'>
          Recebi de <strong>{r.cliente?.nome ?? '________________'}</strong>
          {r.cliente?.cpf ? `, CPF ${r.cliente.cpf},` : ''} a importância de <strong>{reais(Number(r.valor), true)}</strong>, referente a{' '}
          <strong>{r.descricao}</strong>, pago em {dataSP(r.pago_em)}.
        </p>
        <div className='mt-14 grid gap-1 text-sm'>
          <div className='w-72 max-w-full border-t border-[#101B2D] pt-2 font-semibold'>{t?.nome || '________________'}</div>
          {t?.abordagem && t.abordagem !== 'Outra abordagem' && <div className='text-[#5C6B8A]'>{t.abordagem}</div>}
          {p?.documento && <div className='text-[#5C6B8A]'>CPF/CNPJ {p.documento}</div>}
          {t?.registro_profissional && <div className='text-[#5C6B8A]'>Registro {t.registro_profissional}</div>}
          <div className='mt-3 text-[#5C6B8A]'>
            {p?.municipio ? `${p.municipio}, ` : ''}
            {dataSP(new Date(), { day: '2-digit', month: 'long', year: 'numeric' })}
          </div>
        </div>
      </div>
      <p className='text-muted-foreground max-w-2xl text-center text-xs'>
        Recibo não é nota fiscal. Se a sua profissão está no Receita Saúde, o recibo para pessoa física sai obrigatoriamente pelo app ou site da Receita.{' '}
        <Link href='/ajuda/nota-fiscal' target='_blank' className='underline'>
          Entenda
        </Link>
      </p>
    </div>
  );
}
