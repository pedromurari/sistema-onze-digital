# Plataforma para terapeutas — instruções para agentes

Leia também o `AGENTS.md` da raiz do monorepo.

- Projeto Next.js 16 separado do CRM e do site do IDM: deploy próprio na
  Vercel, domínio próprio (usesetting.com.br), e vai ter Supabase próprio
  (nunca usar o banco do CRM para dados de terapeuta/paciente).
- Marca provisória "Setting by IDM": o nome mora só em `src/config/marca.ts`.
- Texto público: sem gíria, sem número de resultado ou depoimento que não
  exista de verdade, sem afirmar certificação/auditoria de segurança que não
  tenha sido feita.
- Lista de espera: `src/app/api/lista-espera` repassa para
  `www.idmpsi.com.br/api/lista-espera` (produto `plataforma-terapeutas`).
