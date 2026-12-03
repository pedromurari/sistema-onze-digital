'use client'

/**
 * Formulário da lista de espera do Cicatrizes que Curam.
 *
 * Usa a mesma rota da página antiga (/api/leads/cicatrizes, tabela
 * leads_cicatrizes), mas com `lista_espera: true`: a rota manda um e-mail e
 * um WhatsApp curtos ("a data está sendo definida, você recebe primeiro"),
 * sem falar em vaga garantida. O sucesso aparece aqui mesmo, sem levar para
 * /cicatrizes/obrigado (que fala em "vaga garantida").
 */

import { useState } from 'react'
import { CheckCircle, Loader2, X } from 'lucide-react'

function maskPhone(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11)
  return d.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{4})$/, '$1-$2')
}

export function ListaEsperaModal({ open, onClose, preco }: { open: boolean; onClose: () => void; preco: string }) {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [enviado, setEnviado] = useState(false)

  if (!open) return null

  const valido = !!nome.trim() && !!email.trim() && whatsapp.replace(/\D/g, '').length >= 10

  const submeter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!valido || enviando) return
    setErro('')
    setEnviando(true)
    try {
      const utm = new URLSearchParams(window.location.search)
      const res = await fetch('/api/leads/cicatrizes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome, email, whatsapp,
          lista_espera: true,
          utm_source: utm.get('utm_source'),
          utm_medium: utm.get('utm_medium'),
          utm_campaign: utm.get('utm_campaign'),
          utm_content: utm.get('utm_content'),
        }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        setErro(json.error || 'Erro ao enviar. Tente novamente.')
        setEnviando(false)
        return
      }
      setEnviado(true)
      setEnviando(false)
    } catch {
      setErro('Erro ao conectar. Tente novamente.')
      setEnviando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="lista-espera-titulo">
      <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(4px)' }} onClick={onClose} />
      <div
        className="relative w-full sm:max-w-md"
        style={{ background: 'var(--fds-bg)', border: '1px solid var(--fds-line)', borderRadius: 'var(--fds-r-card)', padding: 'var(--fds-8)' }}
      >
        <button onClick={onClose} className="absolute right-4 top-4 transition-colors" style={{ color: 'var(--fds-ink-3)' }} aria-label="Fechar">
          <X className="h-5 w-5" />
        </button>

        {enviado ? (
          <div className="py-2 text-center">
            <CheckCircle className="mx-auto h-8 w-8" style={{ color: 'var(--fds-accent)' }} />
            <h2 id="lista-espera-titulo" className="fds-h3 mt-5" style={{ fontSize: '1.5rem' }}>Você está na lista</h2>
            <p className="fds-small mt-4">
              Assim que a data da próxima turma for definida, você recebe a data e o link de inscrição antes da
              divulgação geral, por e-mail e no WhatsApp.
            </p>
            <p className="fds-meta mt-6">Ingresso: {preco}</p>
            <button onClick={onClose} className="fds-btn fds-btn--ghost mt-8 w-full">Fechar</button>
          </div>
        ) : (
          <form onSubmit={submeter} noValidate>
            <p className="fds-eyebrow block">Lista de espera</p>
            <h2 id="lista-espera-titulo" className="fds-h3 mt-3" style={{ fontSize: '1.5rem' }}>
              Quero ser avisada da próxima turma
            </h2>
            <p className="fds-small mt-3">
              A data está sendo definida. Deixe seus dados e você recebe a data e o link de inscrição primeiro.
            </p>
            <div className="mt-6 space-y-3">
              <input className="fds-field" value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome completo" autoComplete="name" />
              <input className="fds-field" value={email} onChange={e => setEmail(e.target.value)} placeholder="E-mail" type="email" autoComplete="email" />
              <input className="fds-field" value={whatsapp} onChange={e => setWhatsapp(maskPhone(e.target.value))} placeholder="WhatsApp com DDD" inputMode="numeric" autoComplete="tel" />
            </div>
            {erro && <p className="fds-small mt-4" style={{ color: '#fca5a5' }}>{erro}</p>}
            <button type="submit" disabled={!valido || enviando} className="fds-btn fds-btn--primary mt-6 w-full" style={{ fontSize: '1rem', padding: '16px 24px' }}>
              {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
              {enviando ? 'Enviando...' : 'Entrar na lista de espera'}
            </button>
            <p className="fds-meta mt-5 text-center" style={{ display: 'block' }}>
              Sem custo para entrar na lista. Ingresso da turma: {preco}.
            </p>
          </form>
        )}
      </div>
    </div>
  )
}
