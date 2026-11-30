'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { IconBrandWhatsapp, IconSearch } from '@tabler/icons-react';
import PageContainer from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { criarClienteNavegador } from '@/lib/supabase/client';
import { dataSP } from '@/lib/datas';
import { linkWhatsapp } from '@/features/clientes/dados';
import { selectClasse } from '@/features/clientes/formulario-cliente';
import { useEhAdmin } from '@/lib/admin';

type LinhaAdmin = {
  id: string;
  nome: string;
  email: string;
  whatsapp: string | null;
  abordagem: string | null;
  plano: string;
  teste_ate: string | null;
  admin: boolean;
  criado_em: string;
  ultimo_acesso: string | null;
  clientes: number;
  sessoes_30d: number;
  diva_conectado: boolean;
  nome_diva: string | null;
};

const PLANOS: Record<string, string> = {
  teste: 'Teste grátis',
  mensal: 'Mensal',
  anual: 'Anual',
  sociedade: 'Sociedade IDM',
  cancelado: 'Cancelado'
};

export function AreaAdmin() {
  const { data: ehAdmin, isLoading: carregandoAdmin } = useEhAdmin();
  const qc = useQueryClient();
  const [busca, setBusca] = useState('');

  const lista = useQuery({
    queryKey: ['admin-terapeutas'],
    enabled: ehAdmin === true,
    queryFn: async (): Promise<LinhaAdmin[]> => {
      const { data, error } = await criarClienteNavegador().rpc('admin_terapeutas');
      if (error) throw new Error(error.message);
      return (data ?? []) as LinhaAdmin[];
    }
  });

  const mudarPlano = useMutation({
    mutationFn: async ({ id, plano }: { id: string; plano: string }) => {
      const { error } = await criarClienteNavegador().rpc('admin_definir_plano', { p_terapeuta: id, p_plano: plano });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-terapeutas'] });
      toast.success('Plano atualizado.');
    },
    onError: () => toast.error('Não foi possível mudar o plano.')
  });

  const filtrados = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return (lista.data ?? []).filter((l) => !t || l.nome.toLowerCase().includes(t) || l.email.toLowerCase().includes(t));
  }, [lista.data, busca]);

  const numeros = useMemo(() => {
    const l = lista.data ?? [];
    return [
      ['Terapeutas cadastrados', l.filter((x) => !x.admin).length],
      ['Em teste grátis', l.filter((x) => !x.admin && x.plano === 'teste').length],
      ['Pagantes', l.filter((x) => ['mensal', 'anual', 'sociedade'].includes(x.plano)).length],
      ['Conectados ao Divã', l.filter((x) => x.diva_conectado).length]
    ] as const;
  }, [lista.data]);

  if (carregandoAdmin) return <PageContainer isLoading>{null}</PageContainer>;
  if (!ehAdmin) {
    return (
      <PageContainer>
        <p className='text-muted-foreground'>Esta área é só da equipe IDM.</p>
      </PageContainer>
    );
  }

  return (
    <PageContainer pageTitle='Admin' pageDescription='Terapeutas da Despertaweb. Só a equipe IDM vê esta tela; dados de pacientes não aparecem aqui.'>
      <div className='flex flex-col gap-4'>
        <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
          {numeros.map(([rotulo, valor]) => (
            <Card key={rotulo} className='gap-1 py-4'>
              <CardHeader className='px-4'>
                <CardDescription>{rotulo}</CardDescription>
                <CardTitle className='text-2xl tabular-nums'>{lista.isLoading ? '…' : valor}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>

        <div className='relative w-full max-w-sm'>
          <IconSearch className='text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2' />
          <Input className='pl-9' placeholder='Buscar por nome ou e-mail' value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>

        {lista.isLoading ? (
          <Skeleton className='h-64 w-full rounded-xl' />
        ) : lista.isError ? (
          <p className='text-destructive text-sm'>Não foi possível carregar a lista.</p>
        ) : (
          <div className='overflow-x-auto rounded-xl border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Terapeuta</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead className='text-right'>Clientes</TableHead>
                  <TableHead className='text-right'>Sessões 30 dias</TableHead>
                  <TableHead>Divã</TableHead>
                  <TableHead>Último acesso</TableHead>
                  <TableHead className='w-10' />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtrados.map((l) => {
                  const wa = linkWhatsapp(l.whatsapp);
                  return (
                    <TableRow key={l.id}>
                      <TableCell>
                        <div className='flex items-center gap-2 font-medium'>
                          {l.nome || 'Sem nome'}
                          {l.admin && <Badge variant='secondary'>Equipe</Badge>}
                        </div>
                        <div className='text-muted-foreground text-xs'>
                          {l.email}
                          {l.abordagem ? ` · ${l.abordagem}` : ''} · desde {dataSP(l.criado_em)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <select
                          className={`${selectClasse} w-auto`}
                          value={l.plano}
                          disabled={mudarPlano.isPending}
                          onChange={(e) => mudarPlano.mutate({ id: l.id, plano: e.target.value })}
                        >
                          {Object.entries(PLANOS).map(([v, r]) => (
                            <option key={v} value={v}>
                              {r}
                            </option>
                          ))}
                        </select>
                        {l.plano === 'teste' && l.teste_ate && (
                          <div className='text-muted-foreground mt-1 text-xs'>até {dataSP(l.teste_ate)}</div>
                        )}
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>{l.clientes}</TableCell>
                      <TableCell className='text-right tabular-nums'>{l.sessoes_30d}</TableCell>
                      <TableCell>
                        {l.diva_conectado ? <Badge>{l.nome_diva ?? 'Conectado'}</Badge> : <span className='text-muted-foreground text-sm'>—</span>}
                      </TableCell>
                      <TableCell className='text-muted-foreground text-sm'>{l.ultimo_acesso ? dataSP(l.ultimo_acesso) : '—'}</TableCell>
                      <TableCell>
                        {wa && (
                          <a href={wa} target='_blank' rel='noreferrer' aria-label={`WhatsApp de ${l.nome}`} className='text-muted-foreground hover:text-primary'>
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
    </PageContainer>
  );
}
