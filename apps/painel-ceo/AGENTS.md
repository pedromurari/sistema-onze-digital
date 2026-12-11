# Painel do CEO — instruções para agentes

App **separado** (Vite + React + TS + Tailwind), fora do build do CRM da raiz.
Plano completo: `docs/painel-ceo/PLANO.md`. Mapa no Obsidian:
`Cerebro Onze Digital/Portfólio/Painel do CEO.md`.

## O que é

A camada acima de todas as frentes do Pedro: IDM, low ticket Brasil,
Franquia IDM PSI, Despertaweb e dropshipping Europa. Dashboard de cada
frente, a agenda de CEO, e as decisões que os agentes não podem tomar
sozinhos.

## Banco

**Não tem banco próprio.** Decisão do Pedro em 11/12/2026: mora no Supabase
do CRM (`usqiyekfmwwnvkmkdlej`, "Plataforma 11ds"), nas tabelas `painel_*`.
Login é o mesmo do CRM — quem libera o acesso é a RLS pelo recurso
`painel_ceo`, não o app. O app não checa permissão na mão: se a consulta
voltar vazia, mostra a tela de "sem acesso".

## Regras que não mudam

- O painel **só guarda snapshot**. Cada frente continua dona do banco dela;
  o painel nunca vira dono do dado de outro sistema.
- Frente `em_montagem` (hoje, o dropshipping) **nunca** aparece como
  faturamento R$ 0 — aparece com o chip "em montagem" e as pendências.
- Horário sempre em Brasília na tela (`horaBrasilia` em `src/lib/formato.ts`).
- Nada de `service_role` aqui — é navegador.

## Coletores

Um por frente, gravando em `painel_snapshots`. O do IDM é função SQL
(`painel_coletar_idm`, por pg_cron de hora em hora) porque o IDM mora no
mesmo banco. As outras frentes têm banco próprio e vão precisar de coletor
que chega por API.

## Rodar

`npm run dev --prefix apps/painel-ceo` (porta 8130), ou o perfil
`painel-ceo` do `.claude/launch.json`.
