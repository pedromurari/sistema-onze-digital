'use client';

import { useState } from 'react';
import { BotaoAjuda } from '@/components/botao-ajuda';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useConectarDiva } from './diva';

export function DialogoConectarDiva({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const conectar = useConectarDiva();
  const [whatsapp, setWhatsapp] = useState('');
  const [pin, setPin] = useState('');
  const [erro, setErro] = useState('');

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    if (!whatsapp.trim() || pin.length < 4) {
      setErro('Preencha o WhatsApp e o PIN.');
      return;
    }
    try {
      await conectar.mutateAsync({ whatsapp, pin });
      toast.success('Agenda do Divã conectada.');
      setPin('');
      aoFechar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível conectar.');
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent className='sm:max-w-sm'>
        <form onSubmit={enviar} className='grid gap-4'>
          <DialogHeader>
            <DialogTitle>Conectar ao Divã IDM</DialogTitle>
            <DialogDescription>
              Use o mesmo WhatsApp e PIN do seu painel do Divã. As sessões vendidas pelo Divã passam a aparecer na sua agenda.
            </DialogDescription>
            <BotaoAjuda artigo='diva' className='w-fit' />
          </DialogHeader>
          <div className='grid gap-1.5'>
            <Label htmlFor='d-wpp'>WhatsApp</Label>
            <Input id='d-wpp' inputMode='tel' autoFocus value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder='(11) 99999-9999' />
          </div>
          <div className='grid gap-1.5'>
            <Label htmlFor='d-pin'>PIN do Divã</Label>
            <Input
              id='d-pin'
              inputMode='numeric'
              autoComplete='one-time-code'
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder='6 dígitos'
            />
            <p className='text-muted-foreground text-xs'>Não tem PIN? Peça para a equipe do IDM gerar um.</p>
          </div>
          {erro && <p className='text-destructive text-sm'>{erro}</p>}
          <DialogFooter>
            <Button type='button' variant='outline' onClick={aoFechar}>
              Cancelar
            </Button>
            <Button type='submit' disabled={conectar.isPending}>
              {conectar.isPending ? 'Conectando...' : 'Conectar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
