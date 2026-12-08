/**
 * Mapa da Prosperidade 2027 — conteúdo dos materiais do Rodrygo Murari
 * (Mentoria NPS: Prosperidade, Destino e Desafios da Caminhada, Número de Imagem,
 * Fazedor/Controlador/Desfrutador e Manifesto do Talento).
 */
import { reduce, personalMonths } from "./numerology.ts";
import { lifePath, nameNumbers, reduceMaster } from "./life.ts";

const digitSum = (n: number) => String(n).split("").reduce((s, d) => s + Number(d), 0);

/** Número Pessoal do Dinheiro: soma dos dígitos do dia + mês de nascimento (27/01 → 9 + 1 = 10 → 1). */
export const moneyNumber = (day: number, month: number) => reduceMaster(digitSum(day) + digitSum(month));

/** Desafios da caminhada: |dia − mês|, |mês − ano| e o maior, a diferença entre os dois. */
export function challenges(day: number, month: number, year: number) {
  const d = reduce(day), m = reduce(month), y = reduce(year);
  const first = Math.abs(d - m);
  const second = Math.abs(m - y);
  return { first, second, major: Math.abs(first - second) };
}

// Chaves internas mantidas (hacedor/controlador/disfrutador); os rótulos visíveis estão em GROUPS.
export type Group = "hacedor" | "controlador" | "disfrutador";
export const groupOf = (n: number): Group =>
  [1, 8, 11, 22].includes(n) ? "hacedor" : [2, 4, 6, 7, 33].includes(n) ? "controlador" : "disfrutador";

export function prosperityMap(name: string, birth: { day: number; month: number; year: number }) {
  const nn = nameNumbers(name);
  const money = moneyNumber(birth.day, birth.month);
  const destiny = lifePath(birth.day, birth.month, birth.year);
  const nums = { money, soul: nn.soul, expression: nn.expression, destiny, image: nn.personality };
  const count: Record<Group, number> = { hacedor: 0, controlador: 0, disfrutador: 0 };
  Object.values(nums).forEach((n) => count[groupOf(n)]++);
  const order = (Object.keys(count) as Group[]).sort((a, b) => count[b] - count[a]);
  return {
    ...nums,
    count,
    dominant: order[0],
    absent: (Object.keys(count) as Group[]).filter((g) => count[g] === 0),
    challenges: challenges(birth.day, birth.month, birth.year),
    months: personalMonths(birth),
  };
}

/** Chave de texto: 33 é lido como 6 com nota de maestria onde não há texto próprio. */
export const key = (n: number) => String(n === 33 ? 6 : n);

export const MONEY: Record<string, { tone: "positivo" | "neutro" | "desafiante"; title: string; traits: string[]; blocks: string; practice: string[]; affirmation: string }> = {
  "1": {
    tone: "desafiante",
    title: "A vibração ansiosa do dinheiro",
    traits: ["Você quer resultado para ontem e tem dificuldade de esperar o dinheiro amadurecer", "Você reage rápido: decide gastos e investimentos por impulso ou por orgulho", "Você tem força de líder, mas organização com dinheiro não é o seu forte"],
    blocks: "A reatividade, a desorganização e a indisciplina com o dinheiro. Quando algo dá errado, você quer resolver tudo de uma vez e sozinho.",
    practice: ["Ative o seu «eu comercial»: coloque preço no que você sabe fazer e cobre sem pedir desculpas", "Antes de qualquer gasto grande, espere 48 horas", "Mantenha uma única planilha com o que entra e o que sai a cada semana"],
    affirmation: "Minha força vira prosperidade quando eu a uso com paciência e organização.",
  },
  "2": {
    tone: "neutro",
    title: "A energia receptiva do dinheiro",
    traits: ["Você tem aversão a cobrar: fica sem jeito de dar preço ou de pedir o que é seu", "Você pensa primeiro nos outros e só depois no próprio bolso", "Sua atitude é receptiva: o dinheiro chega melhor por meio de parcerias"],
    blocks: "Dar demais, cobrar de menos e esperar que os outros reconheçam o seu valor.",
    practice: ["Escreva o seu preço e diga em voz alta antes de cada conversa sobre dinheiro", "Busque um sócio ou parceiro: sua prosperidade cresce a dois", "Todo mês, guarde primeiro uma parte para você antes de ajudar qualquer pessoa"],
    affirmation: "Receber também é um ato de amor. Eu mereço cobrar pelo que dou.",
  },
  "3": {
    tone: "positivo",
    title: "A vibração criativa e comunicativa do dinheiro",
    traits: ["Você ganha dinheiro comunicando, vendendo e criando", "Expansivo, persuasivo e popular: as pessoas compram o seu entusiasmo", "Você tem a energia da criança interior que não quer ficar na vontade"],
    blocks: "A dispersão: começar mil coisas e gastar assim que o dinheiro entra. As palavras abrem portas, mas também podem fazer você prometer demais.",
    practice: ["Monetize a sua voz: venda, ensine, comunique o que você sabe", "Defina um teto mensal para os «mimos» e respeite", "Termine um projeto antes de abrir o próximo"],
    affirmation: "Minha criatividade atrai dinheiro quando eu dou forma e constância a ela.",
  },
  "4": {
    tone: "neutro",
    title: "A energia da retenção",
    traits: ["Apego à segurança: você tem dificuldade de soltar o dinheiro, mesmo para crescer", "Disciplina natural para poupar e organizar", "Você constrói aos poucos, tijolo por tijolo"],
    blocks: "O medo de perder. Você segura tanto que às vezes deixa oportunidades passarem ou não aproveita o que já tem.",
    practice: ["Reserve 10% para investir em você (formação, ferramentas) sem culpa", "Revise seus números uma vez por mês, não todo dia", "Permita-se um pequeno risco calculado por trimestre"],
    affirmation: "A segurança que eu busco nasce de confiar em mim, não de reter.",
  },
  "5": {
    tone: "neutro",
    title: "A energia da mudança e do risco",
    traits: ["Impulsivo com dinheiro: você é atraído pelo novo e pelo rápido", "Por amor à mudança, você pode correr riscos desnecessários", "Você tem talento para enxergar oportunidade onde os outros não veem nada"],
    blocks: "A falta de responsabilidade com o dinheiro: entra e sai sem plano.",
    practice: ["Separe seu dinheiro em três potes: viver, investir e aventura", "Antes de arriscar, pergunte-se: «e se der errado, eu consigo bancar?»", "Automatize a poupança para que ela não dependa do seu humor"],
    affirmation: "Minha liberdade cresce quando o meu dinheiro tem um plano.",
  },
  "6": {
    tone: "positivo",
    title: "A vibração amorosa do dinheiro",
    traits: ["Sua ambição é pela família, pelo bem-estar e pelo conforto", "Autorresponsabilidade e exigência: você cumpre o que promete", "Prestígio e qualidade atraem dinheiro para a sua vida"],
    blocks: "Carregar as responsabilidades financeiras de todo mundo e se esquecer de você.",
    practice: ["Cobre pela qualidade que você entrega, não pela necessidade do outro", "Coloque limite no que você empresta ou dá de presente", "Invista na sua casa e na sua imagem: para você é investimento, não gasto"],
    affirmation: "Quando eu cuido de mim, tenho ainda mais para cuidar dos meus.",
  },
  "7": {
    tone: "desafiante",
    title: "A vibração conservadora do dinheiro",
    traits: ["Espiritual, introspectivo e analítico com o dinheiro", "Você tem dificuldade de misturar o que ama com o que cobra", "Você pesquisa muito antes de decidir, às vezes demais"],
    blocks: "Acreditar que dinheiro e espiritualidade não combinam. Analisar tanto que a oportunidade vai embora.",
    practice: ["Ative o seu «eu comercial»: o seu conhecimento vale dinheiro, coloque preço nele", "Dê prazo para as suas análises e decida", "Venda a sua experiência: cursos, consultas, conteúdo"],
    affirmation: "Minha sabedoria merece ser bem paga.",
  },
  "8": {
    tone: "positivo",
    title: "A vibração da atração do dinheiro",
    traits: ["Mentalidade material, empreendedora e ambiciosa", "Autoconfiante, com autoridade e racional com o dinheiro", "Você nasceu com o número do poder material: o dinheiro responde à sua decisão"],
    blocks: "Medir o seu valor só pelo que você tem, e a prepotência quando as coisas vão bem.",
    practice: ["Pense grande: negocie, suba preços, lidere", "Una ambição e coração: o 8 se completa quando o dinheiro serve a algo maior", "Reserve tempo para aproveitar o que você conquista"],
    affirmation: "O dinheiro flui para mim quando eu o uso com poder e com amor.",
  },
  "9": {
    tone: "neutro",
    title: "O altruísta da prosperidade",
    traits: ["Para você, o dinheiro não é seu: é de todos", "Generoso, você dá sem olhar a quem", "Você prospera quando o seu trabalho tem um propósito humano"],
    blocks: "Em desequilíbrio, ser «bonzinho demais» com o dinheiro: perdoar dívidas, não cobrar, dar o seu tempo de graça.",
    practice: ["Cobre o justo e depois doe por escolha, não por culpa", "Feche ciclos: cobre o que está pendente e solte o que não rende mais", "Conecte a sua renda a uma causa que mova você"],
    affirmation: "Quanto mais eu recebo, mais eu posso dar.",
  },
  "11": {
    tone: "positivo",
    title: "A maestria inspiradora da prosperidade",
    traits: ["Adaptável, carismático e ambicioso para fazer dinheiro", "A energia da motivação, da inspiração e da espiritualidade prática", "Você ganha quando inspira: ensinar, guiar e mostrar o caminho"],
    blocks: "Viver no ideal e esquecer de manter os pés no chão; desprezar o material.",
    practice: ["Transforme a sua intuição em um produto ou serviço concreto", "Tenha alguém prático ao seu lado para cuidar dos números", "2027 vibra no 11 como você: é o seu ano de se mostrar"],
    affirmation: "Minha inspiração se materializa e me sustenta.",
  },
  "22": {
    tone: "positivo",
    title: "A maestria construtora da prosperidade",
    traits: ["Prático, racional e ambicioso para fazer dinheiro", "A energia do construtor, da grandeza e da espiritualidade prática", "Você nasceu para erguer algo grande que sirva a muitos"],
    blocks: "O peso da responsabilidade: querer fazer tudo perfeito e sozinho.",
    practice: ["Pense em estruturas: negócios, equipes, sistemas", "Delegue o que não é seu", "Meça as suas metas em anos, não em semanas"],
    affirmation: "Eu construo prosperidade para mim e para quem vem depois.",
  },
};

export const TONE_LABEL = { positivo: "Número positivo para o dinheiro", neutro: "Número neutro para o dinheiro", desafiante: "Número desafiador para o dinheiro" };

/** Tríade da Prosperidade: Motivo (Alma), Atitude (Expressão) e Permissão (Destino). */
export const TRIAD = {
  motivo: { label: "Motivo", calc: "Número da Alma · vogais do seu nome", lead: "O sentido do dinheiro na sua vida: para que você realmente o quer." },
  actitud: { label: "Atitude", calc: "Número de Expressão · todas as letras do seu nome", lead: "Sua principal tarefa com a prosperidade: como você ganha dinheiro." },
  permiso: { label: "Permissão", calc: "Número de Destino · sua data de nascimento", lead: "A vida trata você como você se trata: o que você se permite receber." },
};

export const TRIAD_TEXT: Record<"motivo" | "actitud" | "permiso", Record<string, string>> = {
  motivo: {
    "1": "Você quer dinheiro para ser livre e independente. Nada motiva você mais do que não depender de ninguém.",
    "2": "Você quer dinheiro para se sentir em paz e dividir a vida com alguém. O que move você é a harmonia.",
    "3": "Você quer dinheiro para aproveitar, se expressar e viver com alegria. O que move você é a experiência.",
    "4": "Você quer dinheiro para se sentir seguro. O que move você é a estabilidade e um futuro previsível.",
    "5": "Você quer dinheiro para ter liberdade de movimento: viajar, mudar, experimentar.",
    "6": "Você quer dinheiro para cuidar dos seus e ter um lar bonito e em paz.",
    "7": "Você quer dinheiro para ter tempo: estudar, pensar e não precisar pedir licença.",
    "8": "Você quer dinheiro porque ele é poder de realização. O que move você é a conquista e o reconhecimento.",
    "9": "Você quer dinheiro para ajudar e deixar a sua marca. O que move você é um propósito maior que você.",
  },
  actitud: {
    "1": "Você ganha dinheiro liderando e começando coisas. Seu caminho é empreender ou ter autonomia.",
    "2": "Você ganha dinheiro colaborando: parcerias, equipes, mediação e cuidado com os detalhes.",
    "3": "Você ganha dinheiro comunicando: vendas, redes sociais, ensino, arte, tudo o que usa a sua voz.",
    "4": "Você ganha dinheiro com constância: método, trabalho bem-feito e paciência.",
    "5": "Você ganha dinheiro com versatilidade: comércio, viagens, mudanças e oportunidades rápidas.",
    "6": "Você ganha dinheiro servindo com qualidade: saúde, beleza, lar, educação, família.",
    "7": "Você ganha dinheiro com conhecimento: análise, pesquisa, consultoria, especialização.",
    "8": "Você ganha dinheiro gerindo e negociando: negócios, finanças, gestão.",
    "9": "Você ganha dinheiro com propósito: projetos humanos, arte, ensino, causas.",
    "11": "Você ganha dinheiro inspirando: guiar, ensinar, comunicar uma visão.",
    "22": "Você ganha dinheiro construindo em grande escala: empresas, projetos, estruturas.",
  },
  permiso: {
    "1": "Você se permite receber quando acredita em si. Sua prosperidade depende da sua própria vontade.",
    "2": "Você se permite receber quando para de se comparar e aceita a sua sensibilidade como um valor.",
    "3": "Você se permite receber quando fala do seu valor sem medo do que os outros vão pensar.",
    "4": "Você se permite receber quando entende que o seu valor não se mede só pelo quanto você trabalha.",
    "5": "Você se permite receber quando se compromete: a liberdade também precisa de raízes.",
    "6": "Você se permite receber quando solta feridas antigas e para de carregar todo mundo.",
    "7": "Você se permite receber quando confia na vida, e não só na sua cabeça.",
    "8": "Você se permite receber quando une ambição e amor: o 8 não se completa sem o coração.",
    "9": "Você se permite receber quando aceita que merece tanto quanto dá.",
    "11": "Você se permite receber quando traz a sua visão para a terra com humildade.",
    "22": "Você se permite receber quando aceita que construir grande é a sua missão, não um peso.",
  },
};

export const GROUPS: Record<Group, { title: string; nums: string; lead: string; challenges: string; systemic: string; risk: string; tip: string; exercise: string }> = {
  hacedor: {
    title: "Fazedor · quem faz acontecer",
    nums: "1, 8, 11 e 22",
    lead: "Você tem uma mente voltada para a ação, os resultados e a construção. Empreendedor por natureza, para você o dinheiro é uma ferramenta de poder e de progresso.",
    challenges: "Excesso de cobrança, impaciência e não saber parar para aproveitar.",
    systemic: "Você pode carregar o peso de ter que provar o seu valor para a família ou compensar fracassos passados do sistema.",
    risk: "Se matar de trabalhar e nunca sentir que é suficiente.",
    tip: "Pergunte-se: «Eu estou me permitindo aproveitar o que conquistei?»",
    exercise: "Pratique o merecimento: dê a si mesmo recompensas conscientes e planeje as suas pausas.",
  },
  controlador: {
    title: "Controlador · quem organiza e mantém",
    nums: "2, 4, 6 e 7",
    lead: "Você valoriza a ordem, a segurança e a estabilidade. Tem visão de longo prazo e controla bem os recursos.",
    challenges: "Medo de arriscar, rigidez ou apego ao controle.",
    systemic: "Você pode estar sendo leal a histórias familiares de escassez, perdas ou medo da instabilidade.",
    risk: "Viver com medo de perder o que tem ou não viver nada novo.",
    tip: "Pergunte-se: «Eu estou controlando tanto que perdi a alegria ou as oportunidades?»",
    exercise: "Permita-se pequenos riscos e momentos de prazer sem culpa.",
  },
  disfrutador: {
    title: "Desfrutador · quem vive e compartilha",
    nums: "3, 5 e 9",
    lead: "Você tem uma relação leve com o dinheiro. Gosta de gastá-lo com prazer, liberdade e experiências.",
    challenges: "Impulsividade, falta de planejamento e instabilidade.",
    systemic: "Você pode estar repetindo padrões de autoindulgência ou compensando dores do sistema com prazer imediato.",
    risk: "Gastar tudo sem pensar no futuro ou fugir das responsabilidades.",
    tip: "Pergunte-se: «Eu estou fugindo de algo que preciso encarar ou construir?»",
    exercise: "Crie um plano simples de organização e procure alguém de confiança para ser seu parceiro de foco.",
  },
};

export const QUIZ: { q: string; a: [string, string, string] }[] = [
  { q: "Quando o assunto é dinheiro, você prefere:", a: ["Criar projetos e liderar algo lucrativo", "Planejar, organizar e controlar os gastos", "Aproveitar, gastar com experiências ou com algo que te faça feliz"] },
  { q: "Você se sente mais motivado quando:", a: ["Está superando desafios e conquistando metas", "Está com tudo sob controle e seguro", "Está livre, vivendo o momento e se divertindo"] },
  { q: "Qual frase define você melhor?", a: ["«Quem quer, faz.»", "«Antes de agir, eu analiso.»", "«Viver é aproveitar cada momento.»"] },
  { q: "Qual é a sua atitude diante de investir?", a: ["Invisto no que me dá poder, retorno e autonomia", "Pesquiso muito, busco segurança e previsibilidade", "Gosto de experimentar coisas novas, mesmo com risco"] },
  { q: "Se você ganhasse R$ 100 mil agora, o que faria?", a: ["Abriria um negócio ou investiria em algo grande", "Guardaria, dividiria ou buscaria uma orientação segura", "Viajaria, me daria um presente ou ajudaria alguém"] },
  { q: "Como você reage a uma crise financeira?", a: ["Ativo o modo «resolver» e parto para a ação", "Corto gastos, analiso tudo e tento manter o equilíbrio", "Fico preocupado, mas tento seguir otimista e em frente"] },
];

export const DESTINY: Record<string, { title: string; text: string; quote: string }> = {
  "1": { title: "O caminho do Pioneiro", text: "Seu caminho ensina você a acreditar em si e a satisfazer a sua necessidade de independência. Você quer conduzir a própria vida e atrai o sucesso com a sua originalidade. O 1 é o número do progresso: avançar passo a passo rumo a metas cada vez mais altas. Sua força-mãe é a vontade.", quote: "Às vezes, a única pessoa que você pode liderar é você." },
  "2": { title: "O caminho do Sensitivo", text: "Você veio aprender a consciência emocional, a intuição, a cooperação, a paciência, a diplomacia e a atenção aos detalhes. Nesta nova era, as pessoas 2 assumem a liderança pela capacidade de persuadir, inspirar no campo emocional e, sobretudo, pelo desejo de trazer paz.", quote: "Sua sensibilidade é o seu poder, não a sua fraqueza." },
  "3": { title: "O caminho do Comunicador", text: "A comunicação é o seu grande propósito. Aprender a se comunicar com eficácia é uma das suas maiores lições: as palavras são o segredo do seu sucesso e da sua felicidade, mas também podem ser o motivo da sua queda. Cuidado com dois extremos: se preocupar demais com como os outros veem você (vaidade) e não saber ouvir.", quote: "Suas palavras constroem a sua realidade." },
  "4": { title: "O caminho do Avanço", text: "O seu é o destino da grande realização pelo trabalho duro, pela atenção aos detalhes e pela confiança em si. Um 4 não suporta a dúvida nem a desordem, embora saiba que nada na vida é garantido. Sua lição: a sua identidade não se mede pelo trabalho que você faz.", quote: "Você constrói devagar, mas o que constrói dura." },
  "5": { title: "O caminho da Experiência", text: "Você veio viver a liberdade, a mudança e a aventura, e aprender com cada experiência. Seu caminho pede que você se adapte, explore e comunique o que descobre. Sua lição: usar a liberdade com responsabilidade, se comprometer sem se sentir preso e não fugir quando as coisas ficam sérias.", quote: "A liberdade de verdade precisa de direção." },
  "6": { title: "O caminho do Equilíbrio", text: "Você está aqui para criar e aprender que a criatividade tem muitas formas: ela nasce de expressar fora o que você sente dentro. Sua grande lição é o equilíbrio. Imagine uma estrada de três faixas: amor, paz e compreensão. Os extremos são as feridas não resolvidas, os conflitos e a dependência.", quote: "Busque o amor e concentre-se nele." },
  "7": { title: "O caminho do Intelecto", text: "O caminho do 7 é o da sabedoria, da verdade, da perfeição e da fé. Ele leva você a uma jornada extraordinária, em que a sua busca por compreensão está por trás de tudo o que você faz. Sua mente é investigadora, como a de um analista ou de um cientista, e você surpreende com ideias pouco comuns.", quote: "As pessoas 7 buscam a perfeição." },
  "8": { title: "O caminho da Autonomia", text: "Seu destino é investir em você e superar os julgamentos que separam você das suas grandes ambições. A energia do 8, embora guiada pelo material, alcança o seu verdadeiro potencial quando você entende também o seu lado espiritual e emocional. O amor não dói: o que dói é perdê-lo.", quote: "Você está aqui para descobrir a satisfação que só chega com intenção amorosa." },
  "9": { title: "O caminho da Renúncia", text: "É o caminho da percepção, da generosidade, da emoção, da compaixão e da consciência global. O 9 contém um pouco de todos os números, o que torna você versátil e incomum. Seu destino permite uma vida cheia de amor e realização, se você aceitar que veio expressar e compreender os sentimentos.", quote: "Seu destino é emocional: sinta, compreenda, solte." },
  "11": { title: "O caminho da Inspiração", text: "Você é fonte de inspiração para si e para os outros. Tem uma visão ampla e idealista, mas precisa aprender a manter os pés no chão e a não fazer do material o seu único objetivo. Seu objetivo é ser mestre: apontar o caminho. Inteligência, idealismo e intuição são as suas qualidades.", quote: "Vivido no positivo, o seu destino é marcado pelo sucesso e pela glória." },
  "22": { title: "O caminho da Construção", text: "Você veio transformar sonhos em realidade, com grandes realizações que contribuam na mesma medida para o bem de todos. Como Número Mestre 22, você combina os poderes do mundo material e do espiritual: é o mestre construtor que supera os limites comuns.", quote: "O engenheiro da humanidade." },
  "33": { title: "O caminho do Mestre do Amor", text: "O 33 une a sensibilidade do 6 à maestria: você veio cuidar, ensinar e curar por meio do amor. Seu caminho pede servir sem se anular e colocar limites com ternura.", quote: "Amar também é saber dizer não." },
};

export const CHALLENGE: Record<string, { title: string; text: string }> = {
  "0": { title: "O desafio da escolha", text: "Não há um obstáculo fixo: você tem liberdade total, e esse é o desafio. Escolher um caminho e se comprometer com ele sem se dispersar." },
  "1": { title: "O desafio da vontade", text: "Aprender a se afirmar sem se impor. Parar de esperar permissão e, ao mesmo tempo, não passar por cima de ninguém." },
  "2": { title: "O desafio da sensibilidade", text: "Não levar tudo para o lado pessoal. Colaborar sem depender da aprovação dos outros." },
  "3": { title: "O desafio da expressão", text: "Dizer o que você sente sem medo do julgamento, e não dispersar a sua energia em mil coisas." },
  "4": { title: "O desafio da ordem", text: "Encontrar o equilíbrio entre a disciplina e a flexibilidade. Terminar o que você começa sem ficar rígido." },
  "5": { title: "O desafio da liberdade", text: "Usar a liberdade com responsabilidade. Não fugir do compromisso nem da rotina que sustenta você." },
  "6": { title: "O desafio da responsabilidade", text: "Cuidar sem controlar. Soltar a necessidade de que tudo e todos estejam perfeitos." },
  "7": { title: "O desafio da confiança", text: "Confiar na vida e nas pessoas. Sair da cabeça e abrir o coração." },
  "8": { title: "O desafio do poder", text: "Lidar com o dinheiro e com a autoridade sem medo e sem abuso. Nem rejeitar o poder, nem deixar que ele domine você." },
};

export const IMAGE: Record<string, { projects: string; traits: string; style: string; tip: string }> = {
  "1": { projects: "força, liderança e independência", traits: "Liderança natural, autoconfiança e iniciativa. Você transmite autoridade e independência; as pessoas veem você como alguém inovador e decidido.", style: "Você gosta de se destacar: roupas elegantes e bem cortadas, estilo moderno ou minimalista.", tip: "Seja assertivo, mas evite parecer autoritário. Mostre iniciativa e criatividade com humildade." },
  "2": { projects: "sensibilidade, empatia e diplomacia", traits: "Gentileza e cooperação. As pessoas veem você como diplomático, compreensivo e bom ouvinte.", style: "Estilo clássico e harmonioso, tons suaves e acessórios delicados.", tip: "Use a sua empatia para criar conexões. Equilibre a sua gentileza com assertividade para não parecer passivo." },
  "3": { projects: "criatividade, carisma e comunicação", traits: "Carismático, extrovertido e criativo. As pessoas percebem você como otimista e comunicativo: você leva alegria ao ambiente.", style: "Cores vivas, combinações ousadas, estilo moderno ou artístico.", tip: "Inspire com a sua energia criativa, mas cuidado com a dispersão. Seja constante." },
  "4": { projects: "seriedade, confiança e estabilidade", traits: "Você transmite confiabilidade, estabilidade e pragmatismo. As pessoas veem você como organizado e disciplinado.", style: "Estilo funcional e clássico, roupas práticas e de boa qualidade.", tip: "Mostre a sua capacidade de construir e planejar. Acrescente toques de leveza para não parecer rígido." },
  "5": { projects: "dinamismo, versatilidade e inovação", traits: "Energia vibrante, versatilidade e entusiasmo. As pessoas veem você como aventureiro e curioso.", style: "Estilos que chamam atenção, acessórios marcantes e cores diferentes.", tip: "Canalize a sua energia para transmitir dinamismo, evitando excessos ou instabilidade." },
  "6": { projects: "cuidado, harmonia e magnetismo social", traits: "Você transmite acolhimento, equilíbrio e beleza. As pessoas veem você como confiável e responsável.", style: "Estilo sofisticado e harmonioso, roupas bem ajustadas em tons equilibrados.", tip: "Mostre cuidado e compromisso, sem assumir responsabilidades demais nem parecer controlador." },
  "7": { projects: "mistério, introspecção e inteligência", traits: "Introspectivo, intelectual e reservado. As pessoas veem você como sábio e enigmático.", style: "Estilo discreto, cores neutras, roupas funcionais, mas elegantes.", tip: "Mostre a sua sabedoria e a sua calma, sem parecer distante. Valorize as interações autênticas." },
  "8": { projects: "poder, ambição e autoridade", traits: "Energia de poder e ambição. As pessoas veem você como próspero e influente. Em desequilíbrio: antipatia, insensibilidade, prepotência.", style: "Roupas de qualidade, estilo imponente e profissional, acessórios que simbolizam status.", tip: "Demonstre a sua capacidade de liderar e realizar sem arrogância. Cuide da conexão emocional." },
  "9": { projects: "inspiração, humanidade e profundidade espiritual", traits: "Humanitário, altruísta e inspirador. As pessoas veem você como universal e compassivo.", style: "Estilo eclético, com peças culturais e simbólicas que refletem os seus valores.", tip: "Conecte e inspire, sem se perder em causas alheias nem esquecer as suas próprias necessidades." },
};

export const MONEY_MONTH: Record<number, { tag: string; action: string }> = {
  1: { tag: "Semear", action: "Lance, comece, peça. Bom mês para abrir uma nova fonte de renda." },
  2: { tag: "Associar-se", action: "Negocie com calma, busque sócios e acordos. Não force fechamentos." },
  3: { tag: "Vender", action: "Comunique, publique, venda. Sua voz traz dinheiro; fique de olho nos gastos por impulso." },
  4: { tag: "Organizar", action: "Orçamento, dívidas, papelada. Poupe e coloque a casa em ordem." },
  5: { tag: "Movimentar", action: "Oportunidades rápidas e mudanças. Arrisque só o que você pode perder." },
  6: { tag: "Cuidar", action: "Invista em casa, família e imagem. Cobre pela qualidade que você entrega." },
  7: { tag: "Estudar", action: "Analise antes de assinar. Mês para se formar, não para gastar no escuro." },
  8: { tag: "Colher", action: "Seu mês forte do dinheiro: cobre, negocie, suba preços, assine." },
  9: { tag: "Encerrar", action: "Cobre o que está pendente, feche o que não rende e solte. Prepare o próximo ciclo." },
};

export const MANIFIESTO = `Hoje eu reconheço o que sempre esteve em mim.
O talento que esteve escondido não era ausência.
Era proteção. Era espera. Era amadurecimento.
Eu manifesto a coragem de me ver por inteiro.
Eu manifesto a consciência de que o meu talento não é acaso:
é missão, é código, é vibração.
Eu manifesto que o medo não define quem eu sou;
ele só revela onde eu cresço.
Eu não nego o medo, mas já não entrego a ele o controle da minha vida.
Eu manifesto que o meu talento merece espaço, voz, ação e movimento.
Mesmo imperfeito. Mesmo aprendendo. Mesmo em construção.
Eu honro o número do meu Talento, sua energia, seus desafios e seus dons.
O que antes eu escondia, agora eu integro.
Eu paro de adiar quem eu posso ser.
Eu paro de me fazer pequeno para caber.
Eu paro de silenciar o que nasceu para se expressar.
A partir de hoje, eu escolho agir em alinhamento com o meu talento.
Não quando o medo acabar, mas quando a consciência despertar.
Hoje eu me autorizo. Hoje eu me assumo. Hoje eu ativo o meu talento.
E assim é.`;
