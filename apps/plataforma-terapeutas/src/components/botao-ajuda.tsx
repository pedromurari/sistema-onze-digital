import Link from 'next/link';
import { IconHelpCircle } from '@tabler/icons-react';
import { cn } from '@/lib/utils';

/** Botão "Como funciona" que abre o artigo da central de ajuda em outra aba. */
export function BotaoAjuda({ artigo, className, rotulo = 'Como funciona' }: { artigo: string; className?: string; rotulo?: string }) {
  return (
    <Link
      href={`/ajuda/${artigo}`}
      target='_blank'
      className={cn(
        'text-muted-foreground hover:text-foreground hover:bg-muted inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition',
        className
      )}
    >
      <IconHelpCircle className='size-4' /> {rotulo}
    </Link>
  );
}
