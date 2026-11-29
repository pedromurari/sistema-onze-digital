# Despertaweb (plataforma de gestão para terapeutas, "by IDM"): plano de construção

Nome e domínio decididos em 30/11/2026: **Despertaweb**, despertaweb.com.br.

Criado em 29/11/2026. Base: conversa com o Pedro + pesquisa de mercado em
`reports/mercado/plataforma-terapeutas-2026-11-29.md`.

## 1. O produto em uma frase

Um software de assinatura onde o terapeuta gerencia a carreira inteira:
agenda, link de agendamento, cobrança, nota fiscal, painel financeiro,
link da bio e site profissional gerado sozinho. Marca própria, assinada
"by IDM", vendida para o mercado todo (não só para ex-alunos).

## 2. Oferta e preço

| Produto | Preço | O que entrega |
|---|---|---|
| **Plataforma** | R$ 49,90/mês | Todas as funções liberadas, um plano só |
| **Sociedade IDM** | R$ 150/mês | Plataforma completa **+** supervisão, aperfeiçoamento, networking **+** liberação para atender pelo Divã IDM (com curadoria) |

- Teste grátis de 7 dias (padrão do mercado: 7 a 30).
- **Upsell no checkout:** quem vai assinar a plataforma vê a oferta "por
  mais R$ 100,10 você leva a Sociedade inteira".
- Quem já é da Sociedade (hoje 12 associados) ganha a plataforma
  automaticamente.

### Plano anual desde o lançamento (decisão do Pedro, 29/11/2026)

- Anual parcelado em **até 12x no cartão**, mais barato que o mensal, e
  ele é a oferta principal da página (o mensal fica como alternativa).
- Sugestão de preço: **12x R$ 39,90** (R$ 478,80/ano) contra R$ 49,90 no
  mensal (R$ 598,80/ano), economia de 2 meses. Valor final a fechar
  depois de somar os custos variáveis (seção 6).
- Referência: a WebPsi cobra 12x R$ 49,90 no anual contra R$ 79,90 no
  mensal.
- **Por que é bom para nós:** o parcelado prende o limite do cartão pelo
  valor do ano inteiro, então o cliente não cancela no segundo mês.
  Cancelamento só com reembolso nos 7 dias de garantia.
- **Atenção à taxa:** parcelado "sem juros" para o cliente significa que
  nós pagamos a taxa de parcelamento ou recebemos mês a mês. Escolher no
  gateway se vamos antecipar (custo) ou receber parcelado.
- **Sociedade também com anual:** 12x no cartão, com a plataforma
  inclusa. Upsell no checkout fica "Anual da plataforma 12x R$ 39,90" ou
  "Anual da Sociedade completa 12x R$ X".

Comparação: WebPsi R$ 79,90, Terapee R$ 79, Psicoplanner R$ 59 a 79,
Mais Terapias R$ 39,90 a 59,90. Nosso R$ 49,90 com tudo liberado fica
competitivo.

## 3. Funções (tudo o que o Pedro pediu)

### 3.1 Agenda
- Agenda do terapeuta (dia, semana, mês), presencial e online.
- Horários de atendimento configuráveis, bloqueios, férias.
- Sessão avulsa, pacote (ex.: 4 sessões) e mensalidade.
- Sincronização com Google Agenda.

### 3.2 Link de agendamento
- Página pública `nome.<dominio>/agendar`: o paciente escolhe o horário
  livre e marca sozinho.
- Pode exigir pagamento antecipado para confirmar (configurável).
- Confirmação e lembrete automático pelo WhatsApp (24h e 2h antes) e
  e-mail.

### 3.3 Financeiro, checkout próprio e conectores de pagamento
(pedido do Pedro, 29/11/2026)

**Checkout próprio de cada terapeuta:** página de pagamento com a marca
dele (`nome.<dominio>/pagar/...`), Pix e cartão, para sessão, pacote ou
mensalidade. O paciente paga ali e o dinheiro cai **na conta do próprio
terapeuta**, pela conta de pagamento que ele conectou. A plataforma nunca
segura dinheiro de paciente.

**Tela "Formas de pagamento" com conectores prontos.** O terapeuta clica,
autoriza na conta dele e o sistema já passa a gerar Pix e cartão no
checkout. Situação de cada gateway (taxas de 2026, a confirmar na página
oficial antes de lançar):

| Gateway | Como conecta | Pix | Cartão à vista | Prioridade |
|---|---|---|---|---|
| **Mercado Pago** | Botão "Conectar" (OAuth): um clique. **Já fazemos isso no Divã** (`diva-terapeuta-conectar-mp`) | 0,99% | 4,99% na hora / 3,99% em 30 dias | **1º, entra no lançamento** |
| **PagBank** | Tem autorização de aplicativo (a confirmar na documentação) | 0,99% a 1,89% (fontes divergem) | a confirmar | 2º |
| **Asaas** | Sem botão: o terapeuta cola a chave de API da conta dele | R$ 1,99 fixo (compensa acima de ~R$ 200) | 2,99% + R$ 0,49 | 2º (bom para quem cobra sessão cara) |
| **InfinitePay** | A confirmar se tem API para terceiros | 0% | a partir de 2,69% | Investigar: Pix de graça é argumento forte |
| **Efí** | Chave + certificado: difícil para leigo | 1,19% | 3,49% | Depois |
| **Stripe** | Botão (Stripe Connect) | Pix no Brasil só por convite | ~4% | Não agora |
| **Pix manual** | O terapeuta só informa a chave Pix | 0% | — | Sempre disponível como opção básica (sem baixa automática: ele marca como pago) |

Regras:
- Cada conector guarda o token criptografado e renova sozinho (o do
  Mercado Pago vence em ~6 meses).
- O webhook de cada gateway dá baixa automática no pagamento, gera
  recibo e dispara a nota fiscal.
- Opcional, decisão futura: cobrar uma pequena taxa da plataforma por
  transação (o Mercado Pago permite via `application_fee`). Não é o
  plano agora; o modelo é assinatura.

**Ficha financeira de cada cliente:** linha do tempo com todas as
sessões, pagamentos, saldo de pacote (ex.: "usou 3 de 4"), pendências,
recibos e notas emitidas. Botão "cobrar agora" que manda o link de
pagamento pelo WhatsApp.

**Painel financeiro:** entradas por forma de pagamento e por gateway,
taxas pagas, a receber no mês, inadimplência, relatório anual para o
Imposto de Renda (carnê-leão para quem é pessoa física).

### 3.4 Nota fiscal e conectores de emissor
- Emissão automática quando o pagamento é confirmado, ou manual com um
  clique; cancelamento automático se o pagamento for estornado.
- **Tela "Nota fiscal" com conectores**, mesmo esquema do pagamento:
  - **Emissor integrado da plataforma** (padrão): usamos a API de um
    emissor (Focus NFe, NFE.io, PlugNotas ou Spedy) e o terapeuta só
    envia o certificado digital A1 e os dados do CNPJ. A **Focus NFe tem
    programa de afiliados que paga até 20% da mensalidade** de cada
    cliente indicado, todo mês.
  - **Emissor Nacional (gov.br)**: avaliar a API do padrão nacional da
    NFS-e direto, sem custo por nota. Depende de o município do
    terapeuta estar no padrão nacional (verificar a cobertura em 2026).
  - **Conectar o emissor que ele já usa** (eNotas, NFE.io): ele cola a
    chave de API e a plataforma manda os dados de cada pagamento.
- **Sem CNPJ ainda?** Botão "Abra seu CNPJ" com link de indicação de
  contabilidade online (Agilize, que já é a contabilidade do IDM, ou
  outra com programa de indicação). A gente ganha a comissão.
- Para quem é pessoa física: recibo e declaração para o Imposto de Renda
  do paciente (Receita Saúde).

### 3.10 Guardião: segurança dos dados dos pacientes
Diferencial de venda, com nome próprio ("Guardião").

O que o sistema faz de verdade:
- Prontuário e anotações criptografados; só o terapeuta lê (nem o
  suporte da plataforma).
- Login com verificação em duas etapas.
- **Registro de acesso**: quem abriu cada ficha e quando, visível para o
  terapeuta.
- Backup diário automático.
- LGPD: termo de consentimento que o paciente assina pelo link,
  exportar os dados de um paciente, apagar quando ele pedir.
- Encarregado de dados (DPO) nomeado pela empresa.

**Declaração de segurança para o terapeuta mandar ao paciente:** PDF
gerado pelo sistema, com a data, o nome do terapeuta e as proteções que
estão de fato ativas na conta dele (criptografia, duas etapas, backup,
termo de consentimento assinado).

**Regra:** a declaração só afirma o que é verdade e pode ser comprovado.
Frases como "auditado/supervisionado periodicamente" só entram depois de
contratarmos uma auditoria ou teste de invasão externo de verdade (ex.:
um por ano), com a data do último na declaração. Afirmar sem ter é
propaganda enganosa e risco com a LGPD.

### 3.11 Receita extra por indicação (links de afiliado)
Na tela de cada conector, o botão "Ainda não tem conta?" usa o nosso
link de indicação:
- Emissor de nota: Focus NFe (até 20% recorrente, confirmado no site).
- Contabilidade para abrir CNPJ: a definir (Agilize, Contabilizei etc.).
- Gateways: verificar quais pagam por indicação (Mercado Pago, PagBank,
  InfinitePay, Asaas).
- Certificado digital A1: certificadoras costumam ter programa de
  parceiros.

### 3.5 Painel (dashboard)
- Quanto entrou, quanto está em aberto, quanto vai entrar no mês.
- Sessões realizadas, faltas, taxa de comparecimento.
- Pacientes ativos, novos e que pararam de vir.
- Origem do paciente (link da bio, site, Divã, indicação).

### 3.6 Link da bio (padrão para o Instagram)
- Página única `nome.<dominio>` com foto, especialidade, mini bio e
  botões: Agendar, WhatsApp, Instagram, site, artigos.
- Modelos prontos no padrão visual da plataforma, com a cor do terapeuta.
- Contador de cliques em cada botão (aparece no painel).

### 3.7 Site / landing page gerada sozinha
- O terapeuta responde um formulário (nome, foto, abordagem, para quem
  atende, como funciona a sessão, valores opcionais, depoimentos,
  perguntas frequentes, formação).
- O sistema gera a página profissional completa, já com o botão de
  agendamento e o pixel de anúncio dele.
- Texto sugerido por IA a partir das respostas, que ele revisa antes de
  publicar.
- Domínio próprio opcional (`www.nomedoterapeuta.com.br`).

### 3.8 Pacientes e prontuário
- Ficha completa do cliente: dados, anamnese, anotações de cada sessão,
  documentos, e o **histórico inteiro numa linha do tempo** (sessões,
  faltas, pagamentos, notas, mensagens enviadas).
- Dado sensível de saúde: criptografado e só o terapeuta lê (ver 3.10
  Guardião).

### 3.9 Ligação com o ecossistema IDM
- Associado da Sociedade: selo "Membro da Sociedade IDM" na página e no
  link da bio.
- Associado aprovado no Divã: a mesma página vira o perfil dele no Divã,
  e os pacientes do Divã caem direto na agenda da plataforma.
- Conteúdo da Sociedade (aulas, supervisão) acessível dentro da
  plataforma.

## 4. Fases

### Fase 0: decisão e marca (1 a 2 semanas)
- Escolher o nome e checar INPI + domínio.
- Página de lista de espera no ar.
- Conversar com 10 a 15 terapeutas (Sociedade, Divã, ex-alunos):
  o que usam hoje, quanto pagam, o que mais dói.
- Criar conta de teste em 2 ou 3 concorrentes (WebPsi, Terapee, Mais
  Terapias) e anotar o fluxo de cadastro e as telas.

### Fase 1: primeira versão vendável (6 a 8 semanas)
- Cadastro do terapeuta + assinatura da plataforma + upsell da Sociedade.
- Agenda + link de agendamento + lembrete pelo WhatsApp.
- Checkout próprio do terapeuta (Pix e cartão, avulso e pacote) com o
  conector do Mercado Pago + Pix manual; ficha financeira de cada cliente.
- Guardião básico: criptografia, duas etapas, registro de acesso,
  termo de consentimento e declaração de segurança.
- **Link da bio** (gerado no cadastro).
- Ficha do paciente e anotações de sessão.
- Painel financeiro básico.
- Beta fechado com os associados da Sociedade, de graça.

### Fase 2: o que diferencia (4 a 6 semanas)
- **Site gerado por formulário** (com texto sugerido por IA).
- **Nota fiscal automática.**
- Mensalidade recorrente.
- Painel completo (faltas, origem do paciente, previsão do mês).
- Lançamento público e tráfego pago.

### Fase 3: ecossistema
- Integração com o Divã (perfil único, pacientes caindo na agenda).
- Conteúdo da Sociedade dentro da plataforma.
- Sala de vídeo própria, IA de resumo de sessão, app do paciente.
- Plano para clínicas (vários terapeutas).

## 5. Arquitetura

- **Projeto separado** do sistema do IDM: repositório, banco (Supabase
  novo), Vercel e domínio próprios. É produto para cliente externo, com
  milhares de contas que não podem enxergar dados uns dos outros.
- **Stack:** a mesma que já dominamos (React/Next + Supabase + edge
  functions), multi-inquilino com RLS por terapeuta.
- **WhatsApp:** API oficial da Meta (Cloud API), não a Evolution. Com
  centenas de terapeutas, a Evolution leva a banimento. A API oficial
  cobra por mensagem: precisa de cota por plano (a WebPsi dá 30 por
  semana) ou de custo embutido no preço.
- **Pagamento:** gateway com subconta / marketplace (Mercado Pago, que
  já usamos no split do Divã, ou Efí / Asaas). O terapeuta recebe
  direto.
- **Nota fiscal:** provedor de API, custo por nota.
- **Páginas públicas** (link da bio e site): geradas no servidor, rápidas,
  com SEO, em subdomínio `nome.<dominio>`.

### O que reaproveitamos do sistema do IDM
- Divã: agenda do terapeuta, painel do terapeuta, split do Mercado Pago.
- Rotina de lembretes automáticos (mesmo esqueleto dos avisos de aula).
- Contrato com assinatura digital (Autentique).
- Integração de nota fiscal (o que aprendemos com a Spedy).
- Design system do site institucional.

## 6. Custos variáveis a conferir antes de fechar o preço

- WhatsApp oficial: custo por mensagem de lembrete.
- Nota fiscal: custo por nota no provedor.
- Gateway: taxa da subconta / split.
- IA (texto do site, resumo de sessão): custo por uso.

## 7. Decisões pendentes do Pedro

1. Nome da plataforma (ideias: Setting, Sessio, Elo, Clínica Viva).
2. Público: só terapeuta não-psicólogo, ou psicólogo com CRP também
   (CRP exige regras do Conselho para o prontuário)?
3. Gateway de pagamento do terapeuta: Mercado Pago (já conhecemos pelo
   Divã) ou outro.
4. Quem constrói e quem dá suporte depois do lançamento.
