'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { IconArrowRight, IconCheck, IconLock } from '@tabler/icons-react';
import { MARCA } from '@/config/marca';
import { Logotipo } from '@/components/logo';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { criarClienteNavegador } from '@/lib/supabase/client';

type Modo = 'entrar' | 'criar';

const ABORDAGENS = ['Psicanalista', 'Terapeuta integrativo', 'Constelador', 'Hipnoterapeuta', 'Numerólogo', 'Psicólogo', 'Outra abordagem'];

const campo =
  'bg-background focus:border-primary focus:ring-primary/20 mt-2 w-full rounded-xl border px-4 py-3 outline-none transition focus:ring-4';

function traduzirErro(msg: string) {
  if (/invalid login credentials/i.test(msg)) return 'E-mail ou senha incorretos.';
  if (/already registered|already exists/i.test(msg)) return 'Já existe uma conta com esse e-mail. Entre com a sua senha.';
  if (/password should be at least/i.test(msg)) return 'A senha precisa ter pelo menos 8 caracteres.';
  if (/email not confirmed/i.test(msg)) return 'Confirme o seu e-mail pelo link que enviamos antes de entrar.';
  return 'Não foi possível concluir agora. Tente de novo em instantes.';
}

export function FormularioAcesso({ modo }: { modo: Modo }) {
  const router = useRouter();
  const params = useSearchParams();
  const voltar = params.get('voltar') ?? '/dashboard/overview';

  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [abordagem, setAbordagem] = useState(ABORDAGENS[0]);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    setAviso('');
    if (!supabaseConfigurado) {
      router.push('/dashboard/overview');
      return;
    }
    setCarregando(true);
    const supabase = criarClienteNavegador();
    if (modo === 'entrar') {
      const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
      setCarregando(false);
      if (error) return setErro(traduzirErro(error.message));
      router.push(voltar);
      router.refresh();
      return;
    }
    if (senha.length < 8) {
      setCarregando(false);
      return setErro('A senha precisa ter pelo menos 8 caracteres.');
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: {
        data: { nome, whatsapp: whatsapp.replace(/\D/g, ''), abordagem },
        emailRedirectTo: `${window.location.origin}/auth/callback`
      }
    });
    setCarregando(false);
    if (error) return setErro(traduzirErro(error.message));
    if (data.session) {
      router.push('/dashboard/overview');
      router.refresh();
    } else {
      setAviso('Conta criada. Enviamos um link de confirmação para o seu e-mail.');
    }
  }

  async function esqueciSenha() {
    setErro('');
    if (!email) return setErro('Escreva o seu e-mail acima e clique de novo.');
    if (!supabaseConfigurado) return;
    // Envio proprio (function senha-recuperar), porque o e-mail padrao do
    // Supabase nao entrega para endereco de fora do time.
    await criarClienteNavegador()
      .functions.invoke('senha-recuperar', { body: { email } })
      .catch(() => null);
    setAviso('Se existir uma conta com esse e-mail, o link para criar uma nova senha chega em instantes. Ele vale por 1 hora.');
  }

  return (
    <div className='grid min-h-screen lg:grid-cols-2'>
      <div className='relative hidden overflow-hidden bg-[linear-gradient(170deg,#101B2D_0%,#1F3352_62%,#2F4A6D_100%)] p-12 text-[#FBF7F2] lg:flex lg:flex-col lg:justify-between'>
        <div className='absolute -right-24 -bottom-48 size-[28rem] rounded-full bg-[#F2A68B]/25 blur-3xl' />
        <div className='absolute -bottom-24 left-10 size-72 rounded-full bg-[#F6C667]/15 blur-3xl' />
        <Link href='/' className='relative flex items-center'>
          <Logotipo sobreEscuro className='text-4xl' />
        </Link>
        <div className='relative max-w-md'>
          <h2 className='font-titulo text-5xl leading-[1.05]'>
            {modo === 'entrar' ? 'Bom te ver de volta.' : 'Seu consultório começa aqui.'}
          </h2>
          <ul className='mt-8 space-y-3 text-sm opacity-90'>
            {['Agenda com link de agendamento', 'Cobrança por Pix e cartão', 'Ficha completa de cada cliente', 'Site e link da bio prontos'].map((t) => (
              <li key={t} className='flex items-center gap-2.5'>
                <IconCheck className='size-5' /> {t}
              </li>
            ))}
          </ul>
        </div>
        <p className='relative flex items-center gap-2 text-xs opacity-75'>
          <IconLock className='size-4' /> Dados protegidos pelo Guardião, de acordo com a LGPD.
        </p>
      </div>

      <div className='flex items-center justify-center p-6'>
        <div className='w-full max-w-sm'>
          <h1 className='text-2xl font-bold tracking-tight'>{modo === 'entrar' ? 'Entrar' : 'Criar sua conta'}</h1>
          <p className='text-muted-foreground mt-2 text-sm'>
            {modo === 'entrar' ? (
              <>
                Ainda não tem conta?{' '}
                <Link href='/criar-conta' className='text-primary font-semibold'>
                  Criar conta
                </Link>
              </>
            ) : (
              <>
                Já tem conta?{' '}
                <Link href='/entrar' className='text-primary font-semibold'>
                  Entrar
                </Link>
              </>
            )}
          </p>

          {!supabaseConfigurado && (
            <div className='bg-accent text-accent-foreground mt-6 rounded-xl px-4 py-3 text-sm'>
              Modo demonstração: o login ainda não está ligado. Clique no botão para ver o painel.
            </div>
          )}

          <form onSubmit={enviar} className='mt-6 space-y-4'>
            {modo === 'criar' && (
              <>
                <div>
                  <label className='text-sm font-semibold' htmlFor='nome'>Nome</label>
                  <input id='nome' required={supabaseConfigurado} value={nome} onChange={(e) => setNome(e.target.value)} className={campo} autoComplete='name' />
                </div>
                <div>
                  <label className='text-sm font-semibold' htmlFor='whatsapp'>WhatsApp com DDD</label>
                  <input id='whatsapp' inputMode='tel' value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={campo} placeholder='(11) 91234-5678' />
                </div>
                <div>
                  <label className='text-sm font-semibold' htmlFor='abordagem'>Como você atende</label>
                  <select id='abordagem' value={abordagem} onChange={(e) => setAbordagem(e.target.value)} className={campo}>
                    {ABORDAGENS.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </div>
              </>
            )}
            <div>
              <label className='text-sm font-semibold' htmlFor='email'>E-mail</label>
              <input id='email' type='email' required={supabaseConfigurado} value={email} onChange={(e) => setEmail(e.target.value)} className={campo} autoComplete='email' />
            </div>
            <div>
              <div className='flex items-center justify-between'>
                <label className='text-sm font-semibold' htmlFor='senha'>Senha</label>
                {modo === 'entrar' && (
                  <button type='button' onClick={esqueciSenha} className='text-primary text-xs font-semibold'>
                    Esqueci a senha
                  </button>
                )}
              </div>
              <input
                id='senha'
                type='password'
                required={supabaseConfigurado}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className={campo}
                autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
                placeholder={modo === 'criar' ? 'Pelo menos 8 caracteres' : ''}
              />
            </div>

            {erro && <p className='text-destructive text-sm'>{erro}</p>}
            {aviso && <p className='text-primary text-sm font-medium'>{aviso}</p>}

            <button
              type='submit'
              disabled={carregando}
              className='group bg-primary text-primary-foreground shadow-primary/25 flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-semibold shadow-lg transition hover:opacity-90 disabled:opacity-60'
            >
              {carregando ? 'Aguarde…' : modo === 'entrar' ? 'Entrar' : 'Começar 7 dias grátis'}
              {!carregando && <IconArrowRight className='size-5 transition group-hover:translate-x-1' />}
            </button>
            {modo === 'criar' && (
              <p className='text-muted-foreground text-center text-xs'>
                Ao criar a conta você concorda com os{' '}
                <Link href='/termos' target='_blank' className='underline'>
                  termos de uso
                </Link>{' '}
                e a{' '}
                <Link href='/privacidade' target='_blank' className='underline'>
                  política de privacidade
                </Link>
                .
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
