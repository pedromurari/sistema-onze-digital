import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase, CRM_URL } from '../lib/supabase'
import { formatar, horaBrasilia, type Unidade } from '../lib/formato'
import MetaBarra from '../components/Meta'

type Frente = { id: string; slug: string; nome: string; status: string; descricao: string | null }
type Metrica = { chave: string; rotulo: string; unidade: Unidade; ordem: number }
type Snap = { chave: string; periodo: string; valor: number | null; coletado_em: string }
type MetaLinha = { chave: string; alvo: number }

export default function Frente() {
  const { slug } = useParams()
  const [frente, setFrente] = useState<Frente | null>(null)
  const [metricas, setMetricas] = useState<Metrica[]>([])
  const [snaps, setSnaps] = useState<Snap[]>([])
  const [metas, setMetas] = useState<MetaLinha[]>([])

  useEffect(() => {
    void (async () => {
      const { data: f } = await supabase.from('painel_frentes').select('*').eq('slug', slug!).maybeSingle()
      if (!f) return
      setFrente(f as Frente)
      const mesAtual = new Date().toISOString().slice(0, 7) + '-01'
      const [m, s, g] = await Promise.all([
        supabase.from('painel_metricas').select('chave,rotulo,unidade,ordem').eq('frente_id', f.id).order('ordem'),
        supabase
          .from('painel_snapshots')
          .select('chave,periodo,valor,coletado_em')
          .eq('frente_id', f.id)
          .order('periodo', { ascending: false })
          .limit(200),
        supabase.from('painel_metas').select('chave,alvo').eq('frente_id', f.id).eq('mes', mesAtual),
      ])
      setMetricas((m.data as Metrica[]) ?? [])
      setSnaps((s.data as Snap[]) ?? [])
      setMetas((g.data as MetaLinha[]) ?? [])
    })()
  }, [slug])

  if (!frente) return <p className="text-slate-500">Carregando…</p>

  const hoje = snaps.length ? snaps[0].periodo : null
  const doDia = snaps.filter((s) => s.periodo === hoje)
  const embutirCrm = frente.slug === 'idm' && CRM_URL

  return (
    <>
      <Link to="/" className="text-sm text-slate-500 hover:text-slate-300">
        ← todas as frentes
      </Link>
      <h1 className="mt-3 text-2xl font-semibold text-slate-100">{frente.nome}</h1>
      {frente.descricao && <p className="mt-1 text-sm text-slate-500">{frente.descricao}</p>}

      {frente.status === 'em_montagem' ? (
        <div className="mt-6 rounded-xl border border-amber-300/20 bg-amber-400/5 p-5">
          <p className="text-sm text-amber-200">
            Esta frente ainda não vendeu. Ela aparece aqui como <strong>em montagem</strong>, com as
            pendências — nunca como faturamento R$ 0.
          </p>
        </div>
      ) : metricas.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">Coletor ainda não construído para esta frente.</p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {metricas.map((m) => {
              const v = doDia.find((s) => s.chave === m.chave)
              const serie = snaps.filter((s) => s.chave === m.chave).slice(0, 14).reverse()
              return (
                <div key={m.chave} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                  <div className="text-[11px] uppercase tracking-wide text-slate-500">{m.rotulo}</div>
                  <div className="mt-1 text-2xl text-slate-100">{formatar(v?.valor ?? null, m.unidade)}</div>
                  {(() => {
                    const meta = metas.find((g) => g.chave === m.chave)
                    return meta ? (
                      <MetaBarra feito={Number(v?.valor ?? 0)} alvo={Number(meta.alvo)} unidade={m.unidade} />
                    ) : null
                  })()}
                  <Faixa serie={serie.map((s) => Number(s.valor ?? 0))} />
                </div>
              )
            })}
          </div>
          <div className="mt-4 text-[11px] text-slate-600">
            atualizado {horaBrasilia(doDia[0]?.coletado_em ?? null)}
          </div>
        </>
      )}

      {embutirCrm && (
        <div className="mt-8">
          <h2 className="mb-3 text-sm font-medium text-slate-400">O sistema, aqui dentro</h2>
          <iframe
            src={CRM_URL}
            title="Sistema IDM"
            className="h-[70vh] w-full rounded-xl border border-white/10 bg-white"
          />
        </div>
      )}
    </>
  )
}

/** Barrinha simples dos ultimos dias -- so pra dar o sentido de subida ou queda. */
function Faixa({ serie }: { serie: number[] }) {
  if (serie.length < 2) return <div className="mt-3 h-8" />
  const max = Math.max(...serie, 1)
  return (
    <div className="mt-3 flex h-8 items-end gap-[3px]">
      {serie.map((v, i) => (
        <div
          key={i}
          className="flex-1 rounded-sm bg-amber-300/40"
          style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
        />
      ))}
    </div>
  )
}
