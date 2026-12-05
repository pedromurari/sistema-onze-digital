'use client';

import { useEffect, useState } from 'react';
import { BotaoAjuda } from '@/components/botao-ajuda';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { IconBuildingBank, IconCreditCard, IconLock, IconShieldCheck } from '@tabler/icons-react';
import PageContainer from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { selectClasse } from '@/features/clientes/formulario-cliente';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { criarClienteNavegador } from '@/lib/supabase/client';
import { TIPOS_CHAVE, normalizarChave, textoPix, validarChave, type TipoChave } from '@/lib/pix';
import { DialogoConectarDiva } from '@/features/agenda/conectar-diva';
import { useConexaoDiva, usePainelDiva } from '@/features/agenda/diva';

type Pix = { tipo_chave: TipoChave; chave: string; nome_recebedor: string; cidade: string };

export function Conectores() {
  const qc = useQueryClient();
  const sb = criarClienteNavegador();
  const [form, setForm] = useState<Pix>({ tipo_chave: 'cpf', chave: '', nome_recebedor: '', cidade: '' });
  const [salvando, setSalvando] = useState(false);
  const [editando, setEditando] = useState(false);

  const pix = useQuery({
    queryKey: ['conector-pix'],
    enabled: supabaseConfigurado,
    queryFn: async () => {
      const { data } = await sb.from('conectores_pix').select('tipo_chave, chave, nome_recebedor, cidade').maybeSingle();
      return data as Pix | null;
    }
  });

  useEffect(() => {
    if (pix.data) setForm(pix.data);
  }, [pix.data]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const erro = validarChave(form.tipo_chave, form.chave);
    if (erro) return toast.error(erro);
    const nome = textoPix(form.nome_recebedor, 25);
    const cidade = textoPix(form.cidade, 15);
    if (nome.length < 2 || cidade.length < 2) return toast.error('Preencha o nome e a cidade como estão no banco.');
    setSalvando(true);
    const {
      data: { user }
    } = await sb.auth.getUser();
    const { error } = await sb.from('conectores_pix').upsert({
      terapeuta_id: user!.id,
      tipo_chave: form.tipo_chave,
      chave: normalizarChave(form.tipo_chave, form.chave),
      nome_recebedor: nome,
      cidade
    });
    setSalvando(false);
    if (error) return toast.error('Não foi possível salvar.');
    toast.success('Pix conectado. Os links de pagamento já saem com a sua chave.');
    setEditando(false);
    qc.invalidateQueries({ queryKey: ['conector-pix'] });
  }

  async function desconectar() {
    if (!window.confirm('Tirar a sua chave Pix? Os links de pagamento param de funcionar até você cadastrar de novo.')) return;
    await sb.from('conectores_pix').delete().not('terapeuta_id', 'is', null);
    qc.invalidateQueries({ queryKey: ['conector-pix'] });
    setForm({ tipo_chave: 'cpf', chave: '', nome_recebedor: '', cidade: '' });
  }

  const conectado = Boolean(pix.data);
  const mostrarForm = !conectado || editando;

  return (
    <PageContainer pageTitle='Conectores' pageDescription='Ligue a sua conta para receber. O dinheiro vai direto para você, a Despertaweb não passa a mão nele.' pageHeaderAction={<BotaoAjuda artigo='conectores' className='h-9' />}>
      <div className='grid gap-4 lg:grid-cols-2'>
        <Card>
          <CardHeader>
            <CardTitle className='flex items-center gap-2 text-base'>
              <IconBuildingBank className='size-5' /> Pix da sua conta
              {conectado ? <Badge>Conectado</Badge> : <Badge variant='outline'>Não conectado</Badge>}
            </CardTitle>
            <CardDescription>
              Com a sua chave Pix, cada cobrança ganha um link de pagamento com QR Code e Pix Copia e Cola. O cliente paga e o valor cai na sua conta, em
              nome do seu banco. Funciona com qualquer banco.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pix.isLoading ? (
              <Skeleton className='h-40 w-full' />
            ) : mostrarForm ? (
              <form onSubmit={salvar} className='grid gap-4'>
                <div className='grid grid-cols-[140px_1fr] gap-3'>
                  <div className='grid gap-1.5'>
                    <Label htmlFor='p-tipo'>Tipo de chave</Label>
                    <select
                      id='p-tipo'
                      className={selectClasse}
                      value={form.tipo_chave}
                      onChange={(e) => setForm({ ...form, tipo_chave: e.target.value as TipoChave })}
                    >
                      {Object.entries(TIPOS_CHAVE).map(([v, r]) => (
                        <option key={v} value={v}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className='grid gap-1.5'>
                    <Label htmlFor='p-chave'>Chave Pix</Label>
                    <Input id='p-chave' value={form.chave} onChange={(e) => setForm({ ...form, chave: e.target.value })} />
                  </div>
                </div>
                <div className='grid grid-cols-[1fr_140px] gap-3'>
                  <div className='grid gap-1.5'>
                    <Label htmlFor='p-nome'>Nome do titular</Label>
                    <Input
                      id='p-nome'
                      maxLength={25}
                      value={form.nome_recebedor}
                      onChange={(e) => setForm({ ...form, nome_recebedor: e.target.value })}
                      placeholder='Como aparece no banco'
                    />
                  </div>
                  <div className='grid gap-1.5'>
                    <Label htmlFor='p-cidade'>Cidade</Label>
                    <Input id='p-cidade' maxLength={15} value={form.cidade} onChange={(e) => setForm({ ...form, cidade: e.target.value })} />
                  </div>
                </div>
                <p className='text-muted-foreground flex items-start gap-1.5 text-xs'>
                  <IconLock className='mt-0.5 size-3.5 shrink-0' /> Pedimos só a chave, que é pública por natureza. Nunca pedimos senha, token ou acesso ao
                  seu banco.
                </p>
                <div className='flex gap-2'>
                  <Button type='submit' disabled={salvando}>
                    {salvando ? 'Salvando...' : 'Conectar Pix'}
                  </Button>
                  {editando && (
                    <Button type='button' variant='outline' onClick={() => setEditando(false)}>
                      Cancelar
                    </Button>
                  )}
                </div>
              </form>
            ) : (
              <div className='space-y-3 text-sm'>
                <div className='flex justify-between gap-3'>
                  <span className='text-muted-foreground'>Chave ({TIPOS_CHAVE[pix.data!.tipo_chave]})</span>
                  <span className='font-medium break-all'>{pix.data!.chave}</span>
                </div>
                <div className='flex justify-between gap-3'>
                  <span className='text-muted-foreground'>Titular</span>
                  <span className='font-medium'>{pix.data!.nome_recebedor}</span>
                </div>
                <p className='text-muted-foreground text-xs'>
                  Para gerar um link, abra a ficha do cliente, registre o pagamento como &quot;em aberto&quot; e clique em &quot;Link de pagamento&quot;.
                  Quando o cliente pagar, confira no seu banco e marque como pago.
                </p>
                <div className='flex gap-2'>
                  <Button variant='outline' size='sm' onClick={() => setEditando(true)}>
                    Trocar chave
                  </Button>
                  <Button variant='ghost' size='sm' className='text-muted-foreground' onClick={desconectar}>
                    Desconectar
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <CartaoMercadoPago />

        <Card className='lg:col-span-2'>
          <CardHeader>
            <CardTitle className='flex items-center gap-2 text-base'>
              <IconShieldCheck className='size-5' /> Antes de conectar
            </CardTitle>
            <CardDescription>
              Veja no{' '}
              <Link href='/dashboard/guardiao' className='text-primary font-medium hover:underline'>
                Guardião
              </Link>{' '}
              o que a Despertaweb guarda, o que não guarda e como os seus dados são protegidos.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </PageContainer>
  );
}

/** Mercado Pago: quem já conectou a conta no Divã IDM vê aqui que está conectado. */
function CartaoMercadoPago() {
  const conexao = useConexaoDiva();
  const painel = usePainelDiva(conexao.data);
  const [aberto, setAberto] = useState(false);
  const conectado = Boolean(painel.data?.terapeuta.mp_conectado);
  const carregando = conexao.isLoading || (Boolean(conexao.data) && painel.isLoading);
  return (
    <Card>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 text-base'>
          <IconCreditCard className='size-5' /> Mercado Pago
          {carregando ? null : conectado ? <Badge>Conectado</Badge> : <Badge variant='outline'>Não conectado</Badge>}
        </CardTitle>
        <CardDescription>
          {conectado
            ? 'A sua conta do Mercado Pago está conectada pelo Divã IDM: as sessões vendidas pelo Divã caem direto nela. A Despertaweb só vê que está conectada, nunca a sua senha ou o seu saldo.'
            : 'Para receber no cartão, direto na sua conta. Se você atende pelo Divã IDM e já conectou o Mercado Pago lá, ligue o Divã aqui e a conexão aparece sozinha.'}
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-3'>
        {carregando ? (
          <Skeleton className='h-9 w-48' />
        ) : conectado ? (
          <p className='text-muted-foreground text-sm'>Cobrar no cartão pela Despertaweb, com baixa automática, chega em breve usando esta mesma conexão.</p>
        ) : conexao.data ? (
          <p className='text-muted-foreground text-sm'>O Divã está ligado, mas o Mercado Pago ainda não foi conectado lá. Fale com a equipe do IDM para conectar.</p>
        ) : (
          <Button variant='outline' onClick={() => setAberto(true)} disabled={!supabaseConfigurado}>
            Ligar o Divã IDM
          </Button>
        )}
      </CardContent>
      <DialogoConectarDiva aberto={aberto} aoFechar={() => setAberto(false)} />
    </Card>
  );
}
