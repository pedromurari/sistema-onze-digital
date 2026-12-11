import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [indo, setIndo] = useState(false)

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    setIndo(true)
    setErro(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    if (error) setErro('E-mail ou senha não conferem.')
    setIndo(false)
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <form onSubmit={entrar} className="w-full max-w-sm">
        <h1 className="mb-1 text-xl font-semibold text-amber-300">Painel do CEO</h1>
        <p className="mb-7 text-sm text-slate-500">Mesma conta que você usa no sistema.</p>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-mail"
          autoComplete="username"
          className="mb-3 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm outline-none focus:border-amber-300/50"
        />
        <input
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          placeholder="Senha"
          autoComplete="current-password"
          className="mb-4 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm outline-none focus:border-amber-300/50"
        />
        {erro && <p className="mb-3 text-sm text-rose-400">{erro}</p>}
        <button
          disabled={indo}
          className="w-full rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-[#0a1020] disabled:opacity-60"
        >
          {indo ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
