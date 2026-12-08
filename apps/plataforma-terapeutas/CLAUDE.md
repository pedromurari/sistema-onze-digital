# Plataforma para terapeutas — instruções para agentes

Leia também o `AGENTS.md` da raiz do monorepo.

- Projeto Next.js 16 separado do CRM e do site do IDM: deploy próprio na
  Vercel, domínio próprio (despertaweb.com.br), e vai ter Supabase próprio
  (nunca usar o banco do CRM para dados de terapeuta/paciente).
- Marca "Despertaweb by IDM": o nome mora só em `src/config/marca.ts`.
- Texto público: sem gíria, sem número de resultado ou depoimento que não
  exista de verdade, sem afirmar certificação/auditoria de segurança que não
  tenha sido feita.
- Banco: projeto Supabase `svhherbceqsccikhyqmq` (era o "Gratuito #24", parado desde
  ago/2026, reaproveitado em 30/11/2026 para não criar projeto novo enquanto
  havia fatura em atraso). Tabelas da plataforma: terapeutas, clientes,
  sessoes, cobrancas, anotacoes, registro_acesso (migration em
  `supabase/migrations`). As tabelas antigas do protótipo continuam lá: não mexer.
- Lista de espera: `src/app/api/lista-espera` repassa para
  `institutodespertamente.com.br/api/lista-espera` (produto `plataforma-terapeutas`).
