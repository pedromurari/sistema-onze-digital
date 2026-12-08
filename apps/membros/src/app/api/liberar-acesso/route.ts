import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { criarAcessoMembro } from '@/lib/memberAccess'

// ─────────────────────────────────────────────────────────────────────────────
// Chamado pelo financeiro/CRM (Supabase da 11ds) quando um pagamento é
// confirmado ou um aluno fica elegível: cria a conta (se não existir),
// matricula no produto e define até quando o acesso vale. Também revoga
// (acao: 'revogar'). Autenticado por bearer key -- a variável configurada na
// Vercel hoje é CRIAR_USUARIO_API_KEY (precisa bater com AREA_MEMBROS_API_KEY
// guardado nas functions do CRM); LIBERAR_ACESSO_KEY é um nome alternativo
// aceito se um dia a env for renomeada.
// ─────────────────────────────────────────────────────────────────────────────

const LIMPA_INVISIVEIS = /[﻿​-‍]/g

export async function POST(request: NextRequest) {
  const esperada = (process.env.CRIAR_USUARIO_API_KEY ?? process.env.LIBERAR_ACESSO_KEY)?.replace(LIMPA_INVISIVEIS, '').trim()
  const recebida = request.headers.get('authorization')?.replace(LIMPA_INVISIVEIS, '').trim()
  if (!esperada || recebida !== `Bearer ${esperada}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const email = String(body?.email ?? '').trim().toLowerCase()
  const nome = String(body?.nome ?? '').trim() || email.split('@')[0]
  const whatsapp = body?.whatsapp ? String(body.whatsapp) : undefined
  const produtoSlug = String(body?.produtoSlug ?? '').trim()
  const acao = body?.acao === 'revogar' ? 'revogar' : 'liberar'
  // turmaCrmId/crmPessoaId só vêm do provisionamento real a partir do CRM
  // (membros-provisionar-acesso) -- o fluxo antigo de lead (NPA) não manda.
  const turmaCrmId = body?.turmaCrmId ? String(body.turmaCrmId) : undefined
  const turmaCrmNome = body?.turmaCrmNome ? String(body.turmaCrmNome) : undefined
  const crmPessoaId = body?.crmPessoaId ? String(body.crmPessoaId) : undefined

  if (!email || !produtoSlug) {
    return NextResponse.json({ error: 'email e produtoSlug são obrigatórios' }, { status: 400 })
  }

  let expiraEm: Date | undefined
  if (body?.expiraEm) {
    expiraEm = new Date(body.expiraEm)
    if (Number.isNaN(expiraEm.getTime())) {
      return NextResponse.json({ error: 'expiraEm inválido' }, { status: 400 })
    }
  }

  const admin = createAdminClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: produto } = await (admin.from('products') as any)
    .select('id')
    .eq('slug', produtoSlug)
    .maybeSingle()
  if (!produto) {
    return NextResponse.json({ error: 'produto não encontrado' }, { status: 404 })
  }

  try {
    if (acao === 'revogar') {
      const { data: lista } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
      const usuario = lista?.users.find(u => u.email?.toLowerCase() === email)
      if (!usuario) return NextResponse.json({ ok: true, revogado: false })
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (admin.from('enrollments') as any)
        .update({ is_active: false })
        .eq('user_id', usuario.id)
        .eq('product_id', produto.id)
      return NextResponse.json({ ok: true, revogado: true })
    }

    let turmaId: string | undefined
    if (turmaCrmId) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: turmaExistente } = await (admin.from('turmas') as any)
        .select('id')
        .eq('source_turma_id', turmaCrmId)
        .maybeSingle()

      if (turmaExistente) {
        turmaId = turmaExistente.id
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: turmaNova, error: turmaError } = await (admin.from('turmas') as any)
          .insert({
            product_id: produto.id,
            code: turmaCrmNome || turmaCrmId.slice(0, 8),
            name: turmaCrmNome || `Turma ${turmaCrmId.slice(0, 8)}`,
            is_active: true,
            source_turma_id: turmaCrmId,
          })
          .select('id')
          .single()
        if (turmaError) {
          console.error('[liberar-acesso] falha ao criar turma local:', turmaError.message)
        } else {
          turmaId = turmaNova?.id
        }
      }
    }

    const { userId, loginUrl } = await criarAcessoMembro({
      email,
      nome,
      whatsapp,
      produtoId: produto.id,
      expiraEm,
      turmaId,
      crmPessoaId,
    })
    // Entregas pessoais da compra (links do mapa, grupo do workshop...): ficam
    // na página do produto, só para esta conta. Ver migration
    // 20261208120000_entregas_compra.sql.
    const entregas = (Array.isArray(body?.entregas) ? body.entregas : [])
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((e: any) => ({ titulo: String(e?.titulo ?? '').trim().slice(0, 200), url: String(e?.url ?? '').trim().slice(0, 2000) }))
      .filter((e: { titulo: string; url: string }) => e.titulo && /^https:\/\//.test(e.url))
      .slice(0, 20)
    if (entregas.length) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: entErr } = await (admin.from('entregas') as any).upsert(
        entregas.map((e: { titulo: string; url: string }) => ({
          user_id: userId,
          product_id: produto.id,
          titulo: e.titulo,
          url: e.url,
          origem: body?.origem ? String(body.origem).slice(0, 40) : null,
          ref_id: body?.refId ? String(body.refId).slice(0, 80) : null,
        })),
        { onConflict: 'user_id,product_id,url', ignoreDuplicates: false },
      )
      if (entErr) console.error('[liberar-acesso] falha ao gravar entregas:', entErr.message)
    }

    return NextResponse.json({ ok: true, userId, loginUrl, expiraEm: expiraEm?.toISOString() ?? null, entregas: entregas.length })
  } catch (err) {
    console.error('[liberar-acesso] erro:', err)
    return NextResponse.json({ error: 'falha ao liberar acesso' }, { status: 500 })
  }
}
