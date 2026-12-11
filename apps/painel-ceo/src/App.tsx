import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Home from './pages/Home'
import Frente from './pages/Frente'
import Agenda from './pages/Agenda'
import Decisoes from './pages/Decisoes'
import Agentes from './pages/Agentes'

type Estado = 'carregando' | 'deslogado' | 'sem_permissao' | 'ok'

export default function App() {
  const [sessao, setSessao] = useState<Session | null>(null)
  const [estado, setEstado] = useState<Estado>('carregando')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (sessao === null) {
      setEstado((e) => (e === 'carregando' ? 'carregando' : 'deslogado'))
      // getSession ja resolveu e veio vazio
      supabase.auth.getSession().then(({ data }) => {
        if (!data.session) setEstado('deslogado')
      })
      return
    }
    // A permissao e checada pelo proprio banco: se a RLS deixar ler, tem acesso.
    supabase
      .from('painel_frentes')
      .select('id')
      .limit(1)
      .then(({ error, data }) => {
        if (error) setEstado('sem_permissao')
        else if (!data?.length) setEstado('sem_permissao')
        else setEstado('ok')
      })
  }, [sessao])

  if (estado === 'carregando') return <Centro>Carregando…</Centro>
  if (estado === 'deslogado') return <Login />
  if (estado === 'sem_permissao')
    return (
      <Centro>
        <p className="mb-2 text-lg text-slate-100">Esta conta não tem acesso ao Painel do CEO.</p>
        <p className="text-sm text-slate-400">
          O painel é restrito ao recurso <code className="text-amber-300">painel_ceo</code>.
        </p>
        <button onClick={() => supabase.auth.signOut()} className="mt-6 text-sm text-slate-400 underline">
          Sair
        </button>
      </Centro>
    )

  return (
    <div className="min-h-screen">
      <header className="border-b border-white/5 bg-[#0a1020]/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-1 px-5 py-3">
          <span className="mr-5 text-sm font-semibold tracking-wide text-amber-300">
            Painel do CEO
          </span>
          <Aba para="/">Início</Aba>
          <Aba para="/agenda">Minha agenda</Aba>
          <Aba para="/decisoes">Decisões</Aba>
          <Aba para="/agentes">Agentes</Aba>
          <button
            onClick={() => supabase.auth.signOut()}
            className="ml-auto text-xs text-slate-500 hover:text-slate-300"
          >
            Sair
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-7">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/frente/:slug" element={<Frente />} />
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/decisoes" element={<Decisoes />} />
          <Route path="/agentes" element={<Agentes />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function Aba({ para, children }: { para: string; children: React.ReactNode }) {
  return (
    <NavLink
      to={para}
      end={para === '/'}
      className={({ isActive }) =>
        `rounded-md px-3 py-1.5 text-sm transition ${
          isActive ? 'bg-white/10 text-slate-100' : 'text-slate-400 hover:text-slate-200'
        }`
      }
    >
      {children}
    </NavLink>
  )
}

function Centro({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      {children}
    </div>
  )
}
