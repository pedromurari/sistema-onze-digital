export type Lang = "pt";
export const LANGS: Lang[] = ["pt"];

export const MONTHS: Record<Lang, string[]> = {
  pt: ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"],
};

export const PRICE = { now: "R$ 17" };

const pt = {
  meta: {
    title: "Seu 2027 não começa no Réveillon · Calcule seu Ano Pessoal 2027",
    description:
      "Na numerologia, o seu Ano Pessoal muda no dia do seu aniversário, não em 1º de janeiro. Calcule grátis o seu Ano Pessoal 2027, veja seu melhor mês e entre no Ano Mestre 11 sabendo o que ele pede de você.",
  },
  brand: "Ano Mestre 2027",
  hero: {
    eyebrow: "Numerologia Pitagórica · 2 + 0 + 2 + 7 = 11",
    title: "Seu 2027 não começa no Réveillon.",
    lead: "Começa no seu aniversário. Calcule em 30 segundos qual ciclo você vai viver em 2027 e descubra quais meses são para avançar e quais são para esperar.",
    cta: "Calcular meu Ano Pessoal grátis",
    note: "Grátis · 30 segundos · sem e-mail",
  },
  steps: {
    name: { q: "Qual é o seu nome?", hint: "Usamos só para personalizar a sua leitura.", placeholder: "Seu nome" },
    birth: { q: "Quando você nasceu?", hint: "O dia e o mês definem o seu Ano Pessoal.", day: "Dia", month: "Mês", year: "Ano (opcional)" },
    focus: {
      q: "O que você mais quer que dê certo em 2027?",
      options: { love: "Amor e relacionamentos", work: "Trabalho e dinheiro", inner: "Paz interior e decisões", all: "O meu ano inteiro" },
    },
    next: "Continuar",
    back: "Voltar",
    invalid: "Confira a data.",
  },
  calculating: [
    "Somando o dia do seu nascimento…",
    "Somando o seu mês…",
    "Cruzando com 2027 (2+0+2+7 = 11)…",
    "Marcando o mês do seu aniversário…",
    "Organizando os seus 12 meses…",
  ],
  reveal: {
    hello: (n: string) => `${n}, em 2027 você vive um`,
    year: "Ano Pessoal",
    master: "",
    universal: "Dentro do Ano Universal 11, um ano mestre",
    freeMonth: "Seu primeiro mês, liberado",
    locked: "Bloqueado",
    lockedHint: "Os seus outros 11 meses já estão calculados, com a regra do aniversário. Libere todos no seu Mapa 2027.",
    readMore: "Ver o que vem no seu Mapa",
  },
  offer: {
    title: "Seu Mapa do Ano Mestre 2027",
    lead: "Você já sabe qual ano vai viver. O que decide se 2027 vai fluir é saber o que fazer em cada mês. O seu Mapa mostra isso, calculado com a sua data e com o método NPS do numerólogo Rodrygo Murari.",
    items: [
      "Seu Ano Pessoal 2027 lido a fundo pelo método NPS: a luz, a sombra e o que ele pede de você",
      "Seus 12 Meses Pessoais com a regra do aniversário: o que fazer e o que evitar em cada um",
      "Amor, trabalho e dinheiro, e paz interior: o que avança e o que pede calma este ano",
      "O desafio do seu ano e 3 ações concretas para atravessá-lo",
      "Sua afirmação do ano e o seu Mapa em PDF para imprimir ou guardar",
    ],
    cta: "Quero meu Mapa 2027 por R$ 17",
    secure: "Pagamento único · sem assinatura · acesso imediato · Pix ou cartão",
    guarantee: "Garantia incondicional de 7 dias: se o seu Mapa não fizer sentido para você, é só pedir e devolvemos 100% do valor. Sem perguntas.",
  },
  faq: {
    title: "Perguntas frequentes",
    items: [
      [
        "Meu ano muda mesmo no meu aniversário?",
        "Sim. Na numerologia pitagórica, o seu Ano Pessoal se renova no dia do seu aniversário, não em 1º de janeiro. Se você faz aniversário em outubro, vai passar quase todo 2027 ainda na energia de 2026. O seu Mapa leva isso em conta mês a mês.",
      ],
      [
        "Por que outra calculadora me deu outro número?",
        "Existem várias escolas. Usamos a numerologia pitagórica com o método NPS: dia + mês + 2027, somados e reduzidos a um número de 1 a 9. É uma conta, não uma adivinhação.",
      ],
      [
        "É uma previsão do futuro?",
        "Não. A numerologia não diz o que vai acontecer: ela mostra o terreno. Se o seu ciclo pede para começar, construir ou encerrar. Quem caminha é você. Se você procura alguém que adivinhe o seu 2027, este Mapa não é para você.",
      ],
      ["Quando e como eu recebo?", "Na hora, logo depois do pagamento: o Mapa abre na sua tela e você ainda pode salvar em PDF."],
      ["Tem assinatura ou cobrança escondida?", "Não. É um pagamento único, por Pix ou cartão. Nada se renova e nada mais é cobrado."],
    ] as [string, string][],
  },
  legal:
    "Conteúdo de autoconhecimento e entretenimento. Não substitui orientação profissional (médica, psicológica, jurídica ou financeira). Ao comprar, você concorda com a entrega imediata do conteúdo digital.",
  sales: {
    painTitle: "Por que as metas de janeiro somem em março",
    pain: [
      "Todo ano é igual: lista de metas no Réveillon, roupa da cor certa, sete ondas puladas, energia lá em cima. E em março está tudo parado. A explicação de sempre é falta de disciplina.",
      "A numerologia tem outra: você está usando o calendário errado. O seu ano pessoal não vira no dia 1º de janeiro, vira no dia do seu aniversário. Quem faz aniversário em outubro passa quase todo 2027 ainda no tema de 2026, e tenta começar coisas novas num ciclo que pede para encerrar.",
      "Fazer a coisa certa na hora errada cansa tanto quanto fazer a coisa errada.",
    ],
    mechTitle: "É uma conta, não uma adivinhação",
    mech: "Some o dia do seu nascimento, some o seu mês e some 11 (2+0+2+7). Reduza a um único número de 1 a 9: esse é o seu Ano Pessoal 2027. Cada número é um tema: começar, unir, se expressar, construir, mudar, cuidar, aprofundar, colher ou encerrar. E 2027 tem algo especial: soma 11, um número mestre. Não tínhamos um desde 2018 e o próximo só vem em 2036.",
    authorTitle: "Quem está por trás do método",
    author:
      "O Mapa é calculado com a NPS, a Numerologia Pitagórica Sistêmica, criada por Rodrygo Murari, numerólogo e fundador do Instituto Despertamente, onde forma numerólogos e ensina a usar os números na vida prática.",
    forTitle: "É para você se…",
    forItems: [
      "Você quer entender por que alguns anos fluem e outros emperram",
      "Você quer planejar 2027 com outro critério que não seja a pressa de janeiro",
      "Você já conhece o seu número e quer saber o que fazer com ele, mês a mês",
    ],
    notFor: "Não é para você se procura alguém que diga o que vai acontecer. Aqui não tem previsão: tem um calendário para você decidir melhor.",
  },
  map: {
    title: (n: string) => `Mapa do Ano Mestre 2027 de ${n}`,
    print: "Baixar PDF",
    love: "Amor",
    work: "Trabalho e propósito",
    inner: "Interior",
    challenge: "Seu desafio",
    advice: "3 ações para o seu ano",
    affirmation: "Sua afirmação",
    months: "Seus 12 meses",
    do: "Faça",
    avoid: "Evite",
    demo: "Visualização de demonstração: em produção esta página abre depois do pagamento.",
  },
};

export const COPY: Record<Lang, typeof pt> = { pt };
export type Copy = typeof pt;
