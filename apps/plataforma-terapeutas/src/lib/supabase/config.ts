// Enquanto o projeto Supabase não existir (variáveis vazias), o painel roda
// em modo demonstração, sem login. Com as variáveis preenchidas, o /dashboard
// passa a exigir login.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const supabaseConfigurado = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
