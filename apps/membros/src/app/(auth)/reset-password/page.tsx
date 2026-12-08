import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm'

// ?next= vem do link de primeiro acesso da compra (/api/entrar-direto): depois
// de criar a senha, a pessoa cai direto no produto que comprou.
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  return <ResetPasswordForm next={next} />
}
