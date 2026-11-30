'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { diaSP } from '@/lib/datas';
import { FORMAS, STATUS_SESSAO, useExcluir, useSalvarCobranca, useSalvarSessao, type Cobranca, type Sessao } from './dados';
import { selectClasse } from './formulario-cliente';

const agoraHora = () =>
  new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });

/** Junta data + hora de Brasília num instante ISO. */
const instante = (data: string, hora: string) => new Date(`${data}T${hora}:00-03:00`).toISOString();

export function DialogoSessao({
  aberto,
  aoFechar,
  clienteId,
  valorPadrao,
  sessao,
  clientes,
  inicioSugerido
}: {
  aberto: boolean;
  aoFechar: () => void;
  clienteId?: string | null;
  valorPadrao?: number | null;
  sessao?: Sessao | null;
  /** Na agenda: lista para escolher o cliente. */
  clientes?: { id: string; nome: string; valor_sessao: number | null }[];
  /** Na agenda: dia e hora do quadro clicado. */
  inicioSugerido?: { data: string; hora: string } | null;
}) {
  const salvar = useSalvarSessao();
  const excluir = useExcluir('sessoes');
  const [cliente, setCliente] = useState('');
  const [data, setData] = useState('');
  const [hora, setHora] = useState('');
  const [duracao, setDuracao] = useState(50);
  const [modalidade, setModalidade] = useState<Sessao['modalidade']>('presencial');
  const [status, setStatus] = useState<Sessao['status']>('realizada');
  const [valor, setValor] = useState('');

  useEffect(() => {
    if (!aberto) return;
    if (sessao) {
      setData(diaSP(sessao.inicio));
      setHora(new Date(sessao.inicio).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }));
      setDuracao(Math.round((new Date(sessao.fim).getTime() - new Date(sessao.inicio).getTime()) / 60000));
      setModalidade(sessao.modalidade);
      setStatus(sessao.status);
      setValor(sessao.valor?.toString() ?? '');
      setCliente(sessao.cliente_id ?? '');
    } else {
      setData(inicioSugerido?.data ?? diaSP(new Date()));
      setHora(inicioSugerido?.hora ?? agoraHora());
      setDuracao(50);
      setModalidade('presencial');
      // marcando para o futuro, a sessão nasce "agendada"
      setStatus(inicioSugerido && new Date(instante(inicioSugerido.data, inicioSugerido.hora)) > new Date() ? 'agendada' : 'realizada');
      setValor(valorPadrao?.toString() ?? '');
      setCliente(clienteId ?? '');
    }
  }, [aberto, sessao, valorPadrao, clienteId, inicioSugerido]);

  function escolherCliente(id: string) {
    setCliente(id);
    const c = clientes?.find((x) => x.id === id);
    if (c?.valor_sessao && valor === '') setValor(String(c.valor_sessao));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !hora || duracao < 5) {
      toast.error('Preencha data, horário e duração.');
      return;
    }
    const inicio = instante(data, hora);
    const fim = new Date(new Date(inicio).getTime() + duracao * 60000).toISOString();
    try {
      await salvar.mutateAsync({
        id: sessao?.id,
        cliente_id: cliente || null,
        inicio,
        fim,
        modalidade,
        status,
        valor: valor === '' ? null : Number(valor)
      });
      toast.success(sessao ? 'Sessão atualizada.' : 'Sessão registrada.');
      aoFechar();
    } catch {
      toast.error('Não foi possível salvar a sessão.');
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent className='sm:max-w-md'>
        <form onSubmit={enviar} className='grid gap-4'>
          <DialogHeader>
            <DialogTitle>{sessao ? 'Editar sessão' : 'Registrar sessão'}</DialogTitle>
            <DialogDescription>Horário de Brasília.</DialogDescription>
          </DialogHeader>
          {clientes && (
            <div className='grid gap-1.5'>
              <Label htmlFor='s-cliente'>Cliente</Label>
              <select id='s-cliente' className={selectClasse} value={cliente} onChange={(e) => escolherCliente(e.target.value)}>
                <option value=''>Sem cliente (compromisso)</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className='grid grid-cols-3 gap-3'>
            <div className='col-span-1 grid gap-1.5'>
              <Label htmlFor='s-data'>Data</Label>
              <Input id='s-data' type='date' value={data} onChange={(e) => setData(e.target.value)} />
            </div>
            <div className='grid gap-1.5'>
              <Label htmlFor='s-hora'>Início</Label>
              <Input id='s-hora' type='time' value={hora} onChange={(e) => setHora(e.target.value)} />
            </div>
            <div className='grid gap-1.5'>
              <Label htmlFor='s-dur'>Minutos</Label>
              <Input id='s-dur' type='number' min='5' step='5' value={duracao} onChange={(e) => setDuracao(Number(e.target.value))} />
            </div>
          </div>
          <div className='grid grid-cols-3 gap-3'>
            <div className='grid gap-1.5'>
              <Label htmlFor='s-mod'>Modalidade</Label>
              <select id='s-mod' className={selectClasse} value={modalidade} onChange={(e) => setModalidade(e.target.value as Sessao['modalidade'])}>
                <option value='presencial'>Presencial</option>
                <option value='online'>Online</option>
              </select>
            </div>
            <div className='grid gap-1.5'>
              <Label htmlFor='s-status'>Situação</Label>
              <select id='s-status' className={selectClasse} value={status} onChange={(e) => setStatus(e.target.value as Sessao['status'])}>
                {Object.entries(STATUS_SESSAO).map(([v, r]) => (
                  <option key={v} value={v}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className='grid gap-1.5'>
              <Label htmlFor='s-valor'>Valor (R$)</Label>
              <Input id='s-valor' type='number' min='0' step='0.01' value={valor} onChange={(e) => setValor(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            {sessao && clientes && (
              <Button
                type='button'
                variant='ghost'
                className='text-destructive mr-auto'
                onClick={async () => {
                  if (!window.confirm('Apagar esta sessão?')) return;
                  await excluir.mutateAsync(sessao.id);
                  toast.success('Sessão apagada.');
                  aoFechar();
                }}
              >
                Apagar
              </Button>
            )}
            <Button type='button' variant='outline' onClick={aoFechar}>
              Cancelar
            </Button>
            <Button type='submit' disabled={salvar.isPending}>
              {salvar.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DialogoCobranca({
  aberto,
  aoFechar,
  clienteId,
  valorPadrao,
  cobranca
}: {
  aberto: boolean;
  aoFechar: () => void;
  clienteId: string;
  valorPadrao: number | null;
  cobranca?: Cobranca | null;
}) {
  const salvar = useSalvarCobranca();
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [vencimento, setVencimento] = useState('');
  const [pago, setPago] = useState(false);
  const [forma, setForma] = useState<NonNullable<Cobranca['forma']>>('pix_manual');
  const [pagoEm, setPagoEm] = useState('');

  useEffect(() => {
    if (!aberto) return;
    setDescricao(cobranca?.descricao ?? 'Sessão');
    setValor(cobranca?.valor?.toString() ?? valorPadrao?.toString() ?? '');
    setVencimento(cobranca?.vencimento ?? diaSP(new Date()));
    setPago(cobranca ? cobranca.status === 'paga' : true);
    setForma(cobranca?.forma ?? 'pix_manual');
    setPagoEm(cobranca?.pago_em ? diaSP(cobranca.pago_em) : diaSP(new Date()));
  }, [aberto, cobranca, valorPadrao]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!descricao.trim() || !(Number(valor) > 0)) {
      toast.error('Preencha a descrição e um valor maior que zero.');
      return;
    }
    try {
      await salvar.mutateAsync({
        id: cobranca?.id,
        cliente_id: clienteId,
        sessao_id: cobranca?.sessao_id ?? null,
        descricao: descricao.trim(),
        valor: Number(valor),
        vencimento: vencimento || null,
        status: pago ? 'paga' : cobranca?.status === 'cancelada' ? 'cancelada' : 'aberta',
        forma: pago ? forma : null,
        pago_em: pago ? new Date(`${pagoEm}T12:00:00-03:00`).toISOString() : null
      });
      toast.success(cobranca ? 'Pagamento atualizado.' : 'Pagamento registrado.');
      aoFechar();
    } catch {
      toast.error('Não foi possível salvar.');
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent className='sm:max-w-md'>
        <form onSubmit={enviar} className='grid gap-4'>
          <DialogHeader>
            <DialogTitle>{cobranca ? 'Editar pagamento' : 'Registrar pagamento'}</DialogTitle>
            <DialogDescription>Registro manual. A cobrança automática por Pix e cartão chega com os conectores.</DialogDescription>
          </DialogHeader>
          <div className='grid grid-cols-3 gap-3'>
            <div className='col-span-2 grid gap-1.5'>
              <Label htmlFor='c-desc'>Descrição</Label>
              <Input id='c-desc' value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder='Sessão, pacote de 4 sessões...' />
            </div>
            <div className='grid gap-1.5'>
              <Label htmlFor='c-valor'>Valor (R$)</Label>
              <Input id='c-valor' type='number' min='0' step='0.01' value={valor} onChange={(e) => setValor(e.target.value)} />
            </div>
          </div>
          <div className='grid gap-1.5'>
            <Label htmlFor='c-venc'>Vencimento</Label>
            <Input id='c-venc' type='date' value={vencimento} onChange={(e) => setVencimento(e.target.value)} />
          </div>
          <div className='flex gap-2'>
            <Button type='button' variant={pago ? 'default' : 'outline'} className='flex-1' onClick={() => setPago(true)}>
              Já foi pago
            </Button>
            <Button type='button' variant={!pago ? 'default' : 'outline'} className='flex-1' onClick={() => setPago(false)}>
              Ainda em aberto
            </Button>
          </div>
          {pago && (
            <div className='grid grid-cols-2 gap-3'>
              <div className='grid gap-1.5'>
                <Label htmlFor='c-forma'>Forma</Label>
                <select id='c-forma' className={selectClasse} value={forma} onChange={(e) => setForma(e.target.value as NonNullable<Cobranca['forma']>)}>
                  {Object.entries(FORMAS).map(([v, r]) => (
                    <option key={v} value={v}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className='grid gap-1.5'>
                <Label htmlFor='c-pago'>Pago em</Label>
                <Input id='c-pago' type='date' value={pagoEm} onChange={(e) => setPagoEm(e.target.value)} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type='button' variant='outline' onClick={aoFechar}>
              Cancelar
            </Button>
            <Button type='submit' disabled={salvar.isPending}>
              {salvar.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
