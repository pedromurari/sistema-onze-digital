// Endereço público do site. Enquanto o domínio próprio não entra, vale a
// URL da Vercel; trocar aqui ajusta sitemap, robots, canonical e OG.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://plataforma-terapeutas-snowy.vercel.app').replace(/\/$/, '');
