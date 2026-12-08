import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'
import { marcarAcessoNoCrm } from '@/lib/sistema11'

const encoder = new TextEncoder()

// Link estável de acesso (sem expirar em 1h como o magic link puro do Supabase)
// -- pedido do Pedro (30/11/2026). A chave aqui nunca expira (é HMAC do
// e-mail com CRIAR_USUARIO_API_KEY, mesmo segredo que já protege
// /api/liberar-acesso).
//
// Achado 04/12/2026 com a Cristina: redirecionar o navegador pro /verify do
// Supabase e dali pro nosso /api/auth/callback NÃO funciona pra link gerado
// via admin.generateLink -- o Supabase devolve os tokens no fragmento da URL
// (#access_token=...), e fragmento nunca chega no servidor (só em JS no
// navegador). Nosso callback só sabe ler ?code=, então sempre caía em
// link_invalido. Resolvido verificando o token_hash direto aqui no servidor
// (verifyOtp) e setando o cookie de sessão na mão -- sem passar pelo
// redirect do Supabase nenhuma vez.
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
  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email })

  if (error || !data?.properties?.hashed_token) {
    return NextResponse.redirect(`${origin}/login?error=link_invalido`)
  }

  // Pedido do Pedro (04/12/2026): esse link e o "ultimo recurso" pra quem
  // nao consegue entrar -- sempre cai na tela de redefinir senha, nunca
  // decide sozinho mandar direto pro hub. (Antes decidia por last_sign_in_at,
  // mas isso e so "ja clicou nesse link alguma vez", nao "tem uma senha que
  // lembra" -- qualquer clique anterior, inclusive de teste, ja destravava.)
  // ?next= (fora da chave, só caminho interno): o produto comprado, para onde
  // a pessoa vai depois de criar a senha. Pós-compra, 08/12/2026.
  const nextParam = searchParams.get('next') || ''
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : ''
  const destino = next ? `/reset-password?next=${encodeURIComponent(next)}` : '/reset-password'

  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        },
      },
    }
  )

  const { error: verifyError } = await supabase.auth.verifyOtp({
    type: 'magiclink',
    token_hash: data.properties.hashed_token,
  })

  if (verifyError) {
    return NextResponse.redirect(`${origin}/login?error=link_invalido`)
  }

  // Esse fluxo nunca passa por /api/auth/callback (nao ha redirect hospedado
  // do Supabase no meio), entao e aqui que marca o "realmente acessou" no CRM.
  await marcarAcessoNoCrm(email)

  return NextResponse.redirect(`${origin}${destino}`)
}
