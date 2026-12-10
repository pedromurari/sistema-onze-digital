'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { IconEye, IconEyeOff, IconLock } from '@tabler/icons-react';
import { Logotipo } from '@/components/logo';
import { criarClienteNavegador } from '@/lib/supabase/client';

type Info = { nome: string; email: string; valido: boolean; tipo?: string };

const campo =
  'mt-1.5 w-full rounded-xl border border-[#E1DACE] bg-white px-4 py-3 text-[#101B2D] outline-none transition focus:border-[#2F4A6D] focus:ring-4 focus:ring-[#2F4A6D]/15';

/** Primeiro acesso: a própria pessoa cria a senha pelo link que recebeu. */
export function PrimeiroAcesso({ token }: { token: string }) {
  const router = useRouter();
  const [info, setInfo] = useState<Info | null | undefined>(undefined);
  const [senha, setSenha] = useState('');
  const [repete, setRepete] = useState('');
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    criarClienteNavegador()
      .rpc('convite_info', { p_token: token })
      .then(({ data }) => setInfo(Array.isArray(data) && data[0] ? (data[0] as Info) : null));
  }, [token]);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.');
    if (senha !== repete) return setErro('As duas senhas não são iguais.');
    setEnviando(true);
    const sb = criarClienteNavegador();
    const { data, error } = await sb.rpc('usar_convite', { p_token: token, p_senha: senha });
    const r = Array.isArray(data) ? data[0] : null;
    if (error || !r?.ok) {
      setEnviando(false);
      return setErro(r?.mensagem ?? 'Não foi possível criar a senha agora. Tente de novo.');
    }
    const { error: e2 } = await sb.auth.signInWithPassword({ email: r.email, password: senha });
    if (e2) {
      setEnviando(false);
      return setErro('Senha criada. Agora entre com o seu e-mail e a senha nova.');
    }
    router.replace('/dashboard/overview');
  }

  const primeiroNome = info?.nome?.split(' ')[0];

  return (
    <div className='min-h-dvh bg-[#FBF7F2] text-[#101B2D]'>
      <header className='bg-[linear-gradient(170deg,#101B2D_0%,#1F3352_70%,#2F4A6D_100%)] px-5 pt-10 pb-20 text-center text-[#FBF7F2]'>
        <Logotipo sobreEscuro className='justify-center text-[30px]' />
      </header>
      <main className='mx-auto -mt-12 max-w-md px-4 pb-12'>
        <div className='rounded-3xl bg-white p-6 shadow-lg md:p-8'>
          {info === undefined ? (
            <p className='py-8 text-center text-[#5C6B8A]'>Carregando...</p>
          ) : !info || !info.valido ? (
            <div className='py-4 text-center'>
              <h1 className='font-titulo text-3xl'>{info ? (info.tipo === 'recuperacao' ? 'Este link expirou ou já foi usado.' : 'Este link já foi usado.') : 'Link inválido.'}</h1>
              <p className='mt-2 text-[#5C6B8A]'>
                {info
                  ? info.tipo === 'recuperacao'
                    ? 'O link de nova senha vale por 1 hora e só funciona uma vez. Peça outro na tela de entrar.'
                    : 'A sua senha já foi criada. Entre com o seu e-mail e senha.'
                  : 'Confira se copiou o link inteiro ou peça um novo para a equipe do IDM.'}
              </p>
              <Link href='/entrar' className='mt-6 inline-block rounded-full bg-[#101B2D] px-6 py-3 font-semibold text-[#FBF7F2]'>
                Entrar
              </Link>
            </div>
          ) : (
            <form onSubmit={criar} className='grid gap-4'>
              <div>
                <h1 className='font-titulo text-3xl'>Olá{primeiroNome ? `, ${primeiroNome}` : ''}.</h1>
                <p className='mt-1 text-[#5C6B8A]'>
                  {info.tipo === 'recuperacao'
                    ? 'Escolha a sua nova senha. Ela é só sua: nem a equipe do IDM fica sabendo.'
                    : 'O seu consultório na Despertaweb já está pronto. Crie a sua senha para entrar. Ela é só sua: nem a equipe do IDM fica sabendo.'}
                </p>
              </div>
              <div className='rounded-xl bg-[#EAEEF5] px-4 py-3 text-sm'>
                <span className='text-[#5C6B8A]'>Seu e-mail de acesso: </span>
                <span className='font-semibold break-all'>{info.email}</span>
              </div>
              <label className='text-sm font-medium'>
                {info.tipo === 'recuperacao' ? 'Nova senha' : 'Crie uma senha'}
                <div className='relative'>
                  <input className={campo} type={ver ? 'text' : 'password'} autoComplete='new-password' value={senha} onChange={(e) => setSenha(e.target.value)} placeholder='Pelo menos 8 caracteres' required />
                  <button type='button' onClick={() => setVer((v) => !v)} className='absolute top-1/2 right-3 mt-0.5 -translate-y-1/2 text-[#5C6B8A]' aria-label={ver ? 'Esconder senha' : 'Mostrar senha'}>
                    {ver ? <IconEyeOff className='size-5' /> : <IconEye className='size-5' />}
                  </button>
                </div>
              </label>
              <label className='text-sm font-medium'>
                Repita a senha
                <input className={campo} type={ver ? 'text' : 'password'} autoComplete='new-password' value={repete} onChange={(e) => setRepete(e.target.value)} required />
              </label>
              {erro && <p className='rounded-xl bg-[#FCE8DF] px-4 py-3 text-sm text-[#8A3B22]'>{erro}</p>}
              <button type='submit' disabled={enviando} className='rounded-full bg-[#101B2D] px-6 py-4 font-semibold text-[#FBF7F2] transition hover:bg-[#1F3352] disabled:opacity-60'>
                {enviando ? 'Criando...' : 'Criar senha e entrar'}
              </button>
              <p className='flex items-center justify-center gap-1.5 text-xs text-[#5C6B8A]'>
                <IconLock className='size-3.5' /> Ao entrar você aceita os{' '}
                <Link href='/termos' target='_blank' className='underline'>
                  termos de uso
                </Link>{' '}
                e a{' '}
                <Link href='/privacidade' target='_blank' className='underline'>
                  privacidade
                </Link>
                .
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
