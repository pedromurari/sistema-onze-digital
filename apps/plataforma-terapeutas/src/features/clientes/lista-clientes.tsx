'use client';

import { useMemo, useState } from 'react';
import { BotaoAjuda } from '@/components/botao-ajuda';
import { useRouter } from 'next/navigation';
import { IconBrandWhatsapp, IconPlus, IconSearch, IconUsers } from '@tabler/icons-react';
import PageContainer from '@/components/layout/page-container';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { dataSP, reais } from '@/lib/datas';
import { ORIGENS, STATUS_CLIENTE, linkWhatsapp, useClientes } from './dados';
import { FormularioCliente, selectClasse } from './formulario-cliente';

export function iniciais(nome: string) {
  return nome
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export const corStatus: Record<string, 'default' | 'secondary' | 'outline'> = {
  ativo: 'default',
  pausado: 'secondary',
  alta: 'outline',
  inativo: 'outline'
};

export function ListaClientes() {
  const router = useRouter();
  const { data, isLoading, isError } = useClientes();
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('ativo');
  const [novo, setNovo] = useState(false);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const digitos = termo.replace(/\D/g, '');
    const bate = (c: { nome: string; whatsapp: string | null }) =>
      !termo || c.nome.toLowerCase().includes(termo) || (digitos !== '' && (c.whatsapp ?? '').replace(/\D/g, '').includes(digitos));
    return (data ?? []).filter((c) => (status === 'todos' || c.status === status) && bate(c));
  }, [data, busca, status]);

  const contagem = (s: string) => (data ?? []).filter((c) => s === 'todos' || c.status === s).length;

  return (
    <PageContainer
      pageTitle='Clientes'
      pageDescription='A ficha de cada cliente, com sessões, pagamentos e anotações.'
      pageHeaderAction={
        <>
          <BotaoAjuda artigo='clientes' className='h-9' />
          <Button onClick={() => setNovo(true)} disabled={!supabaseConfigurado}>
            <IconPlus /> Novo cliente
          </Button>
        </>
      }
    >
      {!supabaseConfigurado ? (
        <p className='text-muted-foreground rounded-xl border p-6 text-sm'>Entre com a sua conta para cadastrar clientes.</p>
      ) : (
        <div className='flex flex-col gap-4'>
          <div className='flex flex-wrap items-center gap-3'>
            <div className='relative w-full max-w-sm'>
              <IconSearch className='text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2' />
              <Input className='pl-9' placeholder='Buscar por nome ou WhatsApp' value={busca} onChange={(e) => setBusca(e.target.value)} />
            </div>
            <select className={`${selectClasse} w-auto`} value={status} onChange={(e) => setStatus(e.target.value)}>
              {Object.entries(STATUS_CLIENTE).map(([v, r]) => (
                <option key={v} value={v}>
                  {r}s ({contagem(v)})
                </option>
              ))}
              <option value='todos'>Todos ({contagem('todos')})</option>
            </select>
          </div>

          {isLoading ? (
            <div className='space-y-2'>
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className='h-14 w-full rounded-lg' />
              ))}
            </div>
          ) : isError ? (
            <p className='text-destructive text-sm'>Não foi possível carregar os clientes. Atualize a página.</p>
          ) : filtrados.length === 0 ? (
            <div className='flex flex-col items-center gap-3 rounded-2xl border border-dashed p-12 text-center'>
              <div className='bg-primary/10 text-primary grid size-12 place-items-center rounded-xl'>
                <IconUsers className='size-6' />
              </div>
              <h3 className='font-semibold'>{(data ?? []).length === 0 ? 'Nenhum cliente ainda' : 'Nenhum cliente encontrado'}</h3>
              <p className='text-muted-foreground max-w-sm text-sm'>
                {(data ?? []).length === 0
                  ? 'Cadastre o primeiro cliente para começar a registrar sessões, pagamentos e anotações.'
                  : 'Mude a busca ou o filtro de situação.'}
              </p>
              {(data ?? []).length === 0 && (
                <Button onClick={() => setNovo(true)}>
                  <IconPlus /> Cadastrar cliente
                </Button>
              )}
            </div>
          ) : (
            <div className='overflow-hidden rounded-xl border'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead className='hidden md:table-cell'>Como chegou</TableHead>
                    <TableHead className='hidden sm:table-cell'>Última sessão</TableHead>
                    <TableHead className='text-right'>Em aberto</TableHead>
                    <TableHead className='w-10' />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtrados.map((c) => {
                    const wa = linkWhatsapp(c.whatsapp);
                    return (
                      <TableRow key={c.id} className='cursor-pointer' onClick={() => router.push(`/dashboard/clientes/${c.id}`)}>
                        <TableCell>
                          <div className='flex items-center gap-3'>
                            <Avatar className='size-9'>
                              <AvatarFallback className='bg-primary/10 text-primary text-xs font-semibold'>{iniciais(c.nome)}</AvatarFallback>
                            </Avatar>
                            <div className='min-w-0'>
                              <div className='flex items-center gap-2'>
                                <span className='truncate font-medium'>{c.nome}</span>
                                {c.status !== 'ativo' && <Badge variant={corStatus[c.status]}>{STATUS_CLIENTE[c.status]}</Badge>}
                              </div>
                              <div className='text-muted-foreground text-xs'>{c.whatsapp ?? c.email ?? 'Sem contato'}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className='text-muted-foreground hidden md:table-cell'>{c.origem ? ORIGENS[c.origem] : '—'}</TableCell>
                        <TableCell className='text-muted-foreground hidden sm:table-cell'>{c.ultima_sessao ? dataSP(c.ultima_sessao) : '—'}</TableCell>
                        <TableCell className='text-right tabular-nums'>
                          {c.em_aberto > 0 ? <span className='font-medium text-amber-600 dark:text-amber-400'>{reais(c.em_aberto, true)}</span> : '—'}
                        </TableCell>
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          {wa && (
                            <a href={wa} target='_blank' rel='noreferrer' aria-label={`WhatsApp de ${c.nome}`} className='text-muted-foreground hover:text-primary'>
                              <IconBrandWhatsapp className='size-5' />
                            </a>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}

      <FormularioCliente aberto={novo} aoFechar={() => setNovo(false)} aoSalvar={(id) => router.push(`/dashboard/clientes/${id}`)} />
    </PageContainer>
  );
}
