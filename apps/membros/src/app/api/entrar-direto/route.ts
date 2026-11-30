import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

const encoder = new TextEncoder()

// Link estável de acesso (sem expirar em 1h como o magic link puro do Supabase)
// -- pedido do Pedro (30/11/2026) depois do link de acesso expirar antes do
// aluno abrir o e-mail algumas vezes. A chave aqui nunca expira (é HMAC do
// e-mail com CRIAR_USUARIO_API_KEY, mesmo segredo que já protege
// /api/liberar-acesso); o link curto de verdade (Supabase) só é gerado na
// hora do clique, então o 1h dele nunca chega a correr contra o aluno.
async function hmacHex(value: string, secret: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const bytes = await crypto.subtle.sign('HMAC', key, encoder.encode(value))
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const email = (searchParams.get('email') || '').trim().toLowerCase()
  const chave = searchParams.get('chave') || ''
  const secret = process.env.CRIAR_USUARIO_API_KEY

  if (!email || !chave || !secret) {
    return NextResponse.redirect(`${origin}/login?error=link_invalido`)
  }

  const esperada = await hmacHex(`entrar-direto:${email}`, secret)
  if (chave !== esperada) {
    return NextResponse.redirect(`${origin}/login?error=link_invalido`)
  }

  const admin = createAdminClient()

  // Precheck: só pra saber se a pessoa já logou de verdade alguma vez --
  // generateLink não loga ninguém nem manda e-mail, é seguro chamar 2x.
  const precheck = await admin.auth.admin.generateLink({ type: 'magiclink', email })
  const primeiroAcesso = !precheck.data?.user?.last_sign_in_at

  const next = primeiroAcesso ? '/reset-password' : '/mentoria-nps'
  const { data, error } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
    options: { redirectTo: `${origin}/api/auth/callback?next=${next}` },
  })

  if (error || !data?.properties?.action_link) {
    return NextResponse.redirect(`${origin}/login?error=link_invalido`)
  }

  return NextResponse.redirect(data.properties.action_link)
}
