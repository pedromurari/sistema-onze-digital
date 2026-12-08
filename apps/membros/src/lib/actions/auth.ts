'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { marcarAcessoNoCrm } from '@/lib/sistema11'

// Só aceita caminhos internos (evita open redirect via ?next=https://...)
function safeNext(next: FormDataEntryValue | null): string {
  if (typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')) return next
  return '/dashboard'
}

export async function signIn(formData: FormData) {
  const supabase = await createClient()
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { error: 'E-mail ou senha inválidos.' }

  await marcarAcessoNoCrm(email)

  // Volta pra onde a pessoa estava indo — admins acessam /admin pelo menu quando quiserem
  redirect(safeNext(formData.get('next')))
}

export async function signUp(formData: FormData) {
  const email    = formData.get('email') as string
  const password = formData.get('password') as string
  const fullName = formData.get('full_name') as string

  // Cria já com e-mail confirmado — sem etapa de verificação por e-mail
  const admin = createAdminClient()
  const { error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  })

  if (createError) {
    // Quem comprou já tem conta com o e-mail da compra (criada no pós-compra,
    // com senha aleatória). Em vez de beco sem saída, manda para "esqueci a
    // senha": ali a pessoa cria a senha e cai na mesma conta, com o que comprou.
    if (createError.message.includes('already been registered') || createError.message.includes('already exists')) {
      return { error: 'Esse e-mail já tem uma conta (se você comprou algo do Instituto, ela foi criada na compra). Toque em "Criar minha senha" abaixo para receber o link e definir sua senha.', jaExiste: true }
    }
    return { error: createError.message }
  }

  const supabase = await createClient()
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
  if (signInError) return { error: 'Conta criada, mas houve um erro ao entrar. Tente fazer login.' }

  redirect(safeNext(formData.get('next')))
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export async function sendPasswordReset(formData: FormData) {
  const supabase = await createClient()
  const email = formData.get('email') as string

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/api/auth/callback?next=/reset-password`,
  })

  if (error) return { error: error.message }
  return { success: 'E-mail de redefinição enviado. Verifique sua caixa de entrada.' }
}

export async function updatePassword(formData: FormData) {
  const supabase = await createClient()
  const password = formData.get('password') as string
  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { error: error.message }

  // Mesma marcacao do signIn/callback -- quem cai aqui via "esqueci a senha"
  // (link magico expirado, por ex.) tambem estava completando o primeiro
  // acesso de verdade, e esse caminho nao passava por nenhum dos outros dois.
  const { data } = await supabase.auth.getUser()
  if (data.user?.email) await marcarAcessoNoCrm(data.user.email)

  redirect(safeNext(formData.get('next')))
}
