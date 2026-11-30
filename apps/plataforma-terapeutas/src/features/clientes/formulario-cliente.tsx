'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ORIGENS, STATUS_CLIENTE, useSalvarCliente, type Cliente, type NovoCliente } from './dados';

export const selectClasse =
  'border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-2.5 text-sm outline-none focus-visible:ring-3';

const vazio: NovoCliente = {
  nome: '',
  whatsapp: null,
  email: null,
  cpf: null,
  data_nascimento: null,
  origem: null,
  status: 'ativo',
  valor_sessao: null,
  consentimento_lgpd_em: null
};

type Props = {
  aberto: boolean;
  aoFechar: () => void;
  cliente?: Cliente | null;
  aoSalvar?: (id: string) => void;
};

export function FormularioCliente({ aberto, aoFechar, cliente, aoSalvar }: Props) {
  const [dados, setDados] = useState<NovoCliente>(vazio);
  const salvar = useSalvarCliente();

  useEffect(() => {
    if (!aberto) return;
    if (cliente) {
      const { id: _id, criado_em: _c, ...resto } = cliente;
      setDados(resto);
    } else setDados(vazio);
  }, [aberto, cliente]);

  const muda = <K extends keyof NovoCliente>(campo: K, valor: NovoCliente[K]) => setDados((d) => ({ ...d, [campo]: valor }));
  const texto = (v: string) => (v.trim() === '' ? null : v);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!dados.nome.trim()) {
      toast.error('Coloque o nome do cliente.');
      return;
    }
    try {
      const r = await salvar.mutateAsync({ id: cliente?.id, dados: { ...dados, nome: dados.nome.trim() } });
      toast.success(cliente ? 'Cliente atualizado.' : 'Cliente cadastrado.');
      aoFechar();
      aoSalvar?.(r.id);
    } catch {
      toast.error('Não foi possível salvar. Tente de novo.');
    }
  }

  return (
    <Sheet open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <SheetContent className='w-full overflow-y-auto sm:max-w-md'>
        <form onSubmit={enviar} className='flex h-full flex-col'>
          <SheetHeader>
            <SheetTitle>{cliente ? 'Editar cliente' : 'Novo cliente'}</SheetTitle>
            <SheetDescription>Só você vê esses dados.</SheetDescription>
          </SheetHeader>

          <div className='grid gap-4 px-4 pb-4'>
            <div className='grid gap-1.5'>
              <Label htmlFor='nome'>Nome</Label>
              <Input id='nome' autoFocus value={dados.nome} onChange={(e) => muda('nome', e.target.value)} placeholder='Nome completo' />
            </div>
            <div className='grid grid-cols-2 gap-3'>
              <div className='grid gap-1.5'>
                <Label htmlFor='whatsapp'>WhatsApp</Label>
                <Input
                  id='whatsapp'
                  inputMode='tel'
                  value={dados.whatsapp ?? ''}
                  onChange={(e) => muda('whatsapp', texto(e.target.value))}
                  placeholder='(11) 99999-9999'
                />
              </div>
              <div className='grid gap-1.5'>
                <Label htmlFor='nascimento'>Nascimento</Label>
                <Input
                  id='nascimento'
                  type='date'
                  value={dados.data_nascimento ?? ''}
                  onChange={(e) => muda('data_nascimento', texto(e.target.value))}
                />
              </div>
            </div>
            <div className='grid gap-1.5'>
              <Label htmlFor='email'>E-mail</Label>
              <Input id='email' type='email' value={dados.email ?? ''} onChange={(e) => muda('email', texto(e.target.value))} />
            </div>
            <div className='grid grid-cols-2 gap-3'>
              <div className='grid gap-1.5'>
                <Label htmlFor='cpf'>CPF</Label>
                <Input id='cpf' inputMode='numeric' value={dados.cpf ?? ''} onChange={(e) => muda('cpf', texto(e.target.value))} placeholder='Para a nota fiscal' />
              </div>
              <div className='grid gap-1.5'>
                <Label htmlFor='valor'>Valor da sessão (R$)</Label>
                <Input
                  id='valor'
                  type='number'
                  min='0'
                  step='0.01'
                  value={dados.valor_sessao ?? ''}
                  onChange={(e) => muda('valor_sessao', e.target.value === '' ? null : Number(e.target.value))}
                />
              </div>
            </div>
            <div className='grid grid-cols-2 gap-3'>
              <div className='grid gap-1.5'>
                <Label htmlFor='origem'>Como chegou</Label>
                <select
                  id='origem'
                  className={selectClasse}
                  value={dados.origem ?? ''}
                  onChange={(e) => muda('origem', (e.target.value || null) as NovoCliente['origem'])}
                >
                  <option value=''>Não informado</option>
                  {Object.entries(ORIGENS).map(([v, r]) => (
                    <option key={v} value={v}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className='grid gap-1.5'>
                <Label htmlFor='status'>Situação</Label>
                <select
                  id='status'
                  className={selectClasse}
                  value={dados.status}
                  onChange={(e) => muda('status', e.target.value as NovoCliente['status'])}
                >
                  {Object.entries(STATUS_CLIENTE).map(([v, r]) => (
                    <option key={v} value={v}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <label className='bg-muted/50 flex items-start gap-3 rounded-lg border p-3 text-sm'>
              <Checkbox
                checked={Boolean(dados.consentimento_lgpd_em)}
                onCheckedChange={(v) => muda('consentimento_lgpd_em', v ? (dados.consentimento_lgpd_em ?? new Date().toISOString()) : null)}
              />
              <span>
                O cliente autorizou o uso dos dados dele para o atendimento (LGPD).
                <span className='text-muted-foreground block text-xs'>Fica registrado com data.</span>
              </span>
            </label>
          </div>

          <SheetFooter className='mt-auto'>
            <Button type='submit' disabled={salvar.isPending}>
              {salvar.isPending ? 'Salvando...' : cliente ? 'Salvar alterações' : 'Cadastrar cliente'}
            </Button>
            <Button type='button' variant='outline' onClick={aoFechar}>
              Cancelar
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
