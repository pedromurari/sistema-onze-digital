'use client';

// Conta do terapeuta: os dados que aparecem para o cliente e a troca de
// senha. A senha é trocada pelo próprio Supabase Auth, no navegador: nem a
// equipe do IDM vê o que foi digitado.

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { IconExternalLink, IconEye, IconEyeOff, IconLock, IconUser } from '@tabler/icons-react';
import { BotaoAjuda } from '@/components/botao-ajuda';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { selectClasse } from '@/features/clientes/formulario-cliente';
import { criarClienteNavegador } from '@/lib/supabase/client';
import { supabaseConfigurado } from '@/lib/supabase/config';

const ABORDAGENS = ['Psicanalista', 'Terapeuta integrativo', 'Constelador', 'Hipnoterapeuta', 'Numerólogo', 'Psicólogo', 'Outra abordagem'];

type Perfil = { nome: string; abordagem: string | null; whatsapp: string | null };

function mascaraZap(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function Configuracoes() {
  const qc = useQueryClient();
  const sb = criarClienteNavegador();

  const [form, setForm] = useState<Perfil>({ nome: '', abordagem: ABORDAGENS[0], whatsapp: '' });
  const [salvando, setSalvando] = useState(false);
  const [senha, setSenha] = useState('');
  const [repete, setRepete] = useState('');
  const [ver, setVer] = useState(false);
  const [trocando, setTrocando] = useState(false);

  const perfil = useQuery({
    queryKey: ['perfil-terapeuta'],
    enabled: supabaseConfigurado,
    queryFn: async () => {
      const {
        data: { user }
      } = await sb.auth.getUser();
      if (!user) return null;
      const { data } = await sb.from('terapeutas').select('nome, abordagem, whatsapp').eq('id', user.id).maybeSingle();
      return { email: user.email ?? '', ...(data as Perfil | null) } as Perfil & { email: string };
    }
  });

  useEffect(() => {
    if (perfil.data) setForm({ nome: perfil.data.nome ?? '', abordagem: perfil.data.abordagem ?? ABORDAGENS[0], whatsapp: perfil.data.whatsapp ?? '' });
  }, [perfil.data]);

  async function salvarPerfil(e: React.FormEvent) {
    e.preventDefault();
    if (form.nome.trim().length < 2) return toast.error('Escreva o seu nome.');
    setSalvando(true);
    const {
      data: { user }
    } = await sb.auth.getUser();
    const { error } = await sb
      .from('terapeutas')
      .update({ nome: form.nome.trim(), abordagem: form.abordagem, whatsapp: form.whatsapp?.replace(/\D/g, '') || null })
      .eq('id', user!.id);
    setSalvando(false);
    if (error) return toast.error('Não deu para salvar agora. Tente de novo.');
    toast.success('Dados salvos.');
    qc.invalidateQueries({ queryKey: ['perfil-terapeuta'] });
  }

  async function trocarSenha(e: React.FormEvent) {
    e.preventDefault();
    if (senha.length < 8) return toast.error('A senha precisa ter pelo menos 8 caracteres.');
    if (senha !== repete) return toast.error('As duas senhas não são iguais.');
    setTrocando(true);
    const { error } = await sb.auth.updateUser({ password: senha });
    setTrocando(false);
    if (error) return toast.error('Não deu para trocar a senha agora. Saia e entre de novo, depois tente outra vez.');
    setSenha('');
    setRepete('');
    toast.success('Senha trocada. Use a nova da próxima vez que entrar.');
  }

  return (
    <PageContainer
      pageTitle='Configurações'
      pageDescription='Os seus dados e a sua senha.'
      pageHeaderAction={<BotaoAjuda artigo='primeiros-passos' className='h-9' />}
    >
      <div className='grid gap-6 lg:grid-cols-2'>
        <Card>
          <CardHeader>
            <CardTitle className='flex items-center gap-2'>
              <IconUser className='size-5' /> Os seus dados
            </CardTitle>
            <CardDescription>É o que aparece para o cliente no link de agendamento e no link da bio.</CardDescription>
          </CardHeader>
          <CardContent>
            {perfil.isLoading ? (
              <div className='grid gap-3'>
                <Skeleton className='h-10' />
                <Skeleton className='h-10' />
                <Skeleton className='h-10' />
              </div>
            ) : (
              <form onSubmit={salvarPerfil} className='grid gap-4'>
                <div>
                  <Label htmlFor='nome'>Nome</Label>
                  <Input id='nome' className='mt-1.5' value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required />
                </div>
                <div>
                  <Label htmlFor='abordagem'>Como você se apresenta</Label>
                  <select id='abordagem' className={`${selectClasse} mt-1.5`} value={form.abordagem ?? ''} onChange={(e) => setForm({ ...form, abordagem: e.target.value })}>
                    {ABORDAGENS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor='whatsapp'>WhatsApp</Label>
                  <Input
                    id='whatsapp'
                    className='mt-1.5'
                    inputMode='numeric'
                    value={mascaraZap(form.whatsapp ?? '')}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    placeholder='(11) 90000-0000'
                  />
                </div>
                <div className='text-muted-foreground rounded-xl border px-4 py-3 text-sm'>
                  E-mail de acesso: <span className='text-foreground font-medium break-all'>{perfil.data?.email}</span>
                  <div className='mt-1 text-xs'>Para trocar o e-mail, fale com a equipe do IDM.</div>
                </div>
                <Button type='submit' disabled={salvando} className='justify-self-start'>
                  {salvando ? 'Salvando…' : 'Salvar'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <div className='grid content-start gap-6'>
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2'>
                <IconLock className='size-5' /> Trocar a senha
              </CardTitle>
              <CardDescription>A senha é só sua. Nem a equipe do IDM consegue ver.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={trocarSenha} className='grid gap-4'>
                <div>
                  <Label htmlFor='senha-nova'>Nova senha</Label>
                  <div className='relative'>
                    <Input
                      id='senha-nova'
                      className='mt-1.5 pr-10'
                      type={ver ? 'text' : 'password'}
                      autoComplete='new-password'
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      placeholder='Pelo menos 8 caracteres'
                      required
                    />
                    <button
                      type='button'
                      onClick={() => setVer((v) => !v)}
                      className='text-muted-foreground absolute top-1/2 right-3 mt-0.5 -translate-y-1/2'
                      aria-label={ver ? 'Esconder senha' : 'Mostrar senha'}
                    >
                      {ver ? <IconEyeOff className='size-5' /> : <IconEye className='size-5' />}
                    </button>
                  </div>
                </div>
                <div>
                  <Label htmlFor='senha-repete'>Repita a nova senha</Label>
                  <Input
                    id='senha-repete'
                    className='mt-1.5'
                    type={ver ? 'text' : 'password'}
                    autoComplete='new-password'
                    value={repete}
                    onChange={(e) => setRepete(e.target.value)}
                    required
                  />
                </div>
                <Button type='submit' disabled={trocando} className='justify-self-start'>
                  {trocando ? 'Trocando…' : 'Trocar a senha'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Assinatura</CardTitle>
              <CardDescription>Plano, pagamento e recibos.</CardDescription>
            </CardHeader>
            <CardContent className='flex flex-wrap gap-3'>
              <Link href='/dashboard/sociedade' className='hover:bg-muted inline-flex items-center rounded-md border px-4 py-2 text-sm font-medium transition'>
                Ver planos <IconExternalLink className='ml-1.5 size-4' />
              </Link>
              <Link href='/dashboard/guardiao' className='hover:bg-muted inline-flex items-center rounded-md border px-4 py-2 text-sm font-medium transition'>
                Meus dados e LGPD
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
