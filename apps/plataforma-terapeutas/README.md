# Plataforma para terapeutas (nome provisório: Setting by IDM)

Software de gestão para terapeutas: agenda, link de agendamento, checkout
próprio com conectores de pagamento, nota fiscal, ficha de clientes, link da
bio e site profissional. Produto do IDM (Instituto Despertamente) com marca
própria.

- Plano: `docs/plataforma-terapeutas/PLANO.md` (na raiz do monorepo)
- Mapa no Obsidian: `Cerebro Onze Digital/Produto/Plataforma Terapeutas`
- Nome da marca: `src/config/marca.ts` (trocar aqui muda tudo)

Base do painel: [next-shadcn-dashboard-starter](https://github.com/Kiranism/next-shadcn-dashboard-starter)
(MIT, ver `LICENSE`), adaptado: login da Clerk, Sentry e telas de demonstração
removidos. O login vai ser Supabase (projeto próprio, separado do CRM).

Rodar: `npm install` e `npm run dev`.
