'use client';

import { useQuery } from '@tanstack/react-query';
import { BotaoAjuda } from '@/components/botao-ajuda';
import { toast } from 'sonner';
import { IconCheck, IconCircleDashed, IconCopy, IconShieldCheck } from '@tabler/icons-react';
import PageContainer from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dataSP, horaSP } from '@/lib/datas';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { criarClienteNavegador } from '@/lib/supabase/client';

// Só afirmações verdadeiras hoje. Quando algo da lista "ainda não temos"
// ficar pronto, ele sobe para "o que já protege você".
const PROTEGE = [
  ['Cada terapeuta só vê os próprios dados', 'A separação é feita no próprio banco de dados (Row Level Security): mesmo que alguém tente pedir dados de outra conta, o banco recusa.'],
  ['Conexão sempre criptografada', 'Todo acesso à plataforma passa por HTTPS.'],
  ['Banco de dados no Brasil', 'Os dados ficam em servidor do Supabase em São Paulo, com o disco criptografado pelo provedor.'],
  ['Senha guardada só em formato embaralhado', 'Ninguém da equipe consegue ver a sua senha. Se esquecer, você cria outra.'],
  ['Registro de acesso às fichas', 'Toda vez que uma ficha de cliente é aberta ou uma anotação é escrita, fica registrado com data e hora. Você vê o registro aqui embaixo.'],
  ['Autorização do cliente registrada', 'Na ficha, você marca que o cliente autorizou o uso dos dados (LGPD) e a data fica salva.'],
  ['Dinheiro direto na sua conta', 'No Pix, a Despertaweb guarda só a sua chave, que já é pública. Nunca pedimos senha, token ou acesso ao seu banco.'],
  ['Divã IDM sem guardar o seu PIN', 'Ao conectar o Divã, guardamos só um acesso temporário de 30 dias, não o seu PIN.'],
  ['Admin sem dados de pacientes', 'A área da equipe IDM mostra quantos clientes e sessões cada conta tem, mas nunca nomes, anotações ou pagamentos de pacientes.']
] as const;

const AINDA_NAO = [
  'Anotações com criptografia própria, além da criptografia do disco.',
  'Verificação em duas etapas no login.',
  'Auditoria de segurança feita por empresa externa.'
];

const ACOES: Record<string, string> = { abriu_ficha: 'Abriu a ficha', escreveu_anotacao: 'Escreveu anotação' };

function declaracao(nome: string) {
  return `Declaração de cuidado com os seus dados

Eu, ${nome || '[seu nome]'}, uso a plataforma Despertaweb by IDM para organizar o meu consultório.

- Os seus dados (contato, sessões, pagamentos e anotações) ficam numa conta que só eu acesso, protegida por senha.
- A plataforma separa os dados de cada profissional no próprio banco de dados, que fica no Brasil.
- Toda vez que a sua ficha é aberta, isso fica registrado com data e hora.
- Os seus dados são usados só para o seu atendimento. Não vendo nem compartilho com ninguém.
- Você pode pedir, a qualquer momento, para ver, corrigir ou apagar os seus dados.

Qualquer dúvida, fale comigo.`;
}

export function Guardiao() {
  const sb = criarClienteNavegador();

  const dados = useQuery({
    queryKey: ['guardiao'],
    enabled: supabaseConfigurado,
    queryFn: async () => {
      const {
        data: { user }
      } = await sb.auth.getUser();
      const [registro, perfil, clientes] = await Promise.all([
        sb.from('registro_acesso').select('id, acao, criado_em, clientes(nome)').order('criado_em', { ascending: false }).limit(50),
        sb.from('terapeutas').select('nome').eq('id', user!.id).maybeSingle(),
        sb.from('clientes').select('id, consentimento_lgpd_em')
      ]);
      const lista = clientes.data ?? [];
      return {
        registro: (registro.data ?? []) as unknown as { id: number; acao: string; criado_em: string; clientes: { nome: string } | null }[],
        nome: perfil.data?.nome ?? '',
        totalClientes: lista.length,
        comAutorizacao: lista.filter((c) => c.consentimento_lgpd_em).length
      };
    }
  });

  const texto = declaracao(dados.data?.nome ?? '');

  return (
    <PageContainer pageTitle='Guardião' pageDescription='O que a Despertaweb faz para proteger você e os seus clientes. Só o que já funciona de verdade.' pageHeaderAction={<BotaoAjuda artigo='guardiao' className='h-9' />}>
      <div className='grid gap-4 lg:grid-cols-3'>
        <Card className='lg:col-span-2'>
          <CardHeader>
            <CardTitle className='flex items-center gap-2 text-base'>
              <IconShieldCheck className='text-primary size-5' /> O que já protege você
            </CardTitle>
          </CardHeader>
          <CardContent className='grid gap-4 sm:grid-cols-2'>
            {PROTEGE.map(([titulo, texto]) => (
              <div key={titulo} className='flex gap-3'>
                <IconCheck className='text-primary mt-0.5 size-5 shrink-0' />
                <div>
                  <div className='text-sm font-semibold'>{titulo}</div>
                  <p className='text-muted-foreground text-sm'>{texto}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className='flex flex-col gap-4'>
          <Card>
            <CardHeader>
              <CardTitle className='text-base'>Autorização dos clientes</CardTitle>
              <CardDescription>Clientes com a autorização de uso de dados registrada na ficha.</CardDescription>
            </CardHeader>
            <CardContent>
              {dados.isLoading ? (
                <Skeleton className='h-10 w-24' />
              ) : (
                <div className='text-3xl font-bold tabular-nums'>
                  {dados.data?.comAutorizacao ?? 0}
                  <span className='text-muted-foreground text-lg font-normal'> de {dados.data?.totalClientes ?? 0}</span>
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className='text-base'>Ainda não temos</CardTitle>
              <CardDescription>Contamos o que falta em vez de prometer.</CardDescription>
            </CardHeader>
            <CardContent className='space-y-2'>
              {AINDA_NAO.map((t) => (
                <div key={t} className='text-muted-foreground flex gap-2 text-sm'>
                  <IconCircleDashed className='mt-0.5 size-4 shrink-0' /> {t}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card className='lg:col-span-2'>
          <CardHeader>
            <CardTitle className='text-base'>Registro de acesso</CardTitle>
            <CardDescription>As últimas 50 vezes que uma ficha foi aberta ou recebeu anotação. Não dá para apagar este registro.</CardDescription>
          </CardHeader>
          <CardContent>
            {dados.isLoading ? (
              <Skeleton className='h-40 w-full' />
            ) : (dados.data?.registro ?? []).length === 0 ? (
              <p className='text-muted-foreground py-6 text-center text-sm'>Nenhum acesso registrado ainda.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quando</TableHead>
                    <TableHead>O que</TableHead>
                    <TableHead>Cliente</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dados.data!.registro.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className='tabular-nums'>
                        {dataSP(r.criado_em)} {horaSP(r.criado_em)}
                      </TableCell>
                      <TableCell>{ACOES[r.acao] ?? r.acao}</TableCell>
                      <TableCell>{r.clientes?.nome ?? <Badge variant='outline'>Cliente apagado</Badge>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className='text-base'>Declaração para o cliente</CardTitle>
            <CardDescription>Um texto para mandar aos seus clientes explicando como você cuida dos dados deles.</CardDescription>
          </CardHeader>
          <CardContent className='space-y-3'>
            <pre className='bg-muted max-h-64 overflow-y-auto rounded-lg p-3 text-xs whitespace-pre-wrap'>{texto}</pre>
            <Button
              variant='outline'
              className='w-full'
              onClick={() => {
                navigator.clipboard.writeText(texto);
                toast.success('Declaração copiada.');
              }}
            >
              <IconCopy /> Copiar declaração
            </Button>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
