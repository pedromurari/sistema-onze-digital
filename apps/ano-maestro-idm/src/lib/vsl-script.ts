/*
 * Roteiro da VSL interativa do Mapa 2027 (topo da landing).
 * Os textos são exatamente os trechos que o Rodrygo grava. Enquanto o áudio não chega,
 * a legenda roda no tempo estimado da fala; quando houver /vsl/audio/<id>.mp3, a legenda
 * segue o áudio (ver VOICE_READY).
 */

export type SegId =
  | "saudacao" | "data" | "conta"
  | "ano1" | "ano2" | "ano3" | "ano4" | "ano5" | "ano6" | "ano7" | "ano8" | "ano9"
  | "ponte" | "historia" | "painel" | "oferta";

/** Áudios em public/vsl/audio/<id>.mp3: voz clonada do Rodrygo (ElevenLabs), gerados por idm-motion/tools/eleven_vsl.py. */
export const VOICE_READY = true;

export const SCRIPT: Record<SegId, string> = {
  saudacao:
    "Se a sua meta morre no meio do caminho, talvez o problema não seja disciplina. Existe um número que mostra o que cada fase do seu ano pede, e ele sai da sua data de nascimento. Escreve aqui embaixo o seu nome completo, que eu calculo o seu agora, com você.",
  data:
    "Obrigado. O seu nome guarda a sua essência, e ele entra no seu mapa. Mas o tema do seu ano vem da sua data: o dia e o mês em que você nasceu. Coloca aqui embaixo a sua data de nascimento, que eu faço a conta com você agora.",
  conta:
    "Olha a conta acontecendo. O dia em que você nasceu, mais o mês, mais o ano do seu último aniversário, somando até chegar num número só. Não é adivinhação, é matemática. E o seu número é…",
  ano1:
    "Um. Você está no ano dos começos. É bem provável que nos últimos meses tenha sentido uma vontade forte de mudar alguma coisa, de começar algo seu, e ao mesmo tempo a sensação de estar sozinho nessa decisão. Não é coincidência: é o que o ano um pede. O que você começar agora marca os próximos nove anos.",
  ano2:
    "Dois. O ano da parceria e da paciência. É bem provável que as coisas tenham andado mais devagar do que você queria, e que as pessoas à sua volta tenham pesado mais nas suas decisões. Não é falta de força: o ano dois pede paciência e aliança. Quem força, se frustra. Quem espera o momento certo, colhe.",
  ano3:
    "Três. O ano da expressão. É bem provável que você tenha sentido vontade de falar mais, de aparecer, de criar, e ao mesmo tempo a energia se espalhando em muitas frentes. É o que o ano três faz: abre muitas portas. O segredo é saber em que mês entrar em cada uma.",
  ano4:
    "Quatro. O ano dos alicerces. É bem provável que você tenha sentido um peso de responsabilidade maior, mais trabalho do que resultado, e a sensação de estar sempre arrumando alguma coisa. É o ano quatro construindo a base dos próximos. É lento, mas tem meses em que o esforço rende o dobro.",
  ano5:
    "Cinco. O ano da mudança. É bem provável que a sua vida tenha andado agitada, com novidade, imprevisto e uma vontade grande de sair do lugar. O perigo do ano cinco é mudar tudo ao mesmo tempo e terminar sem nada no lugar. Saber quando mudar é o que separa liberdade de bagunça.",
  ano6:
    "Seis. O ano do lar e do cuidado. É bem provável que família, relacionamento e casa tenham pedido muito de você, e que você tenha cuidado de todo mundo, às vezes esquecendo de si. É o ano seis: um ano bonito pra quem aprende a cuidar sem se anular.",
  ano7:
    "Sete. O ano da introspecção. É bem provável que você tenha sentido vontade de ficar mais quieto, de entender a vida mais a fundo, e um certo cansaço de gente e de barulho. Não é tristeza: é o ano sete pedindo pra você olhar pra dentro. Quem vive esse ano correndo se esgota.",
  ano8:
    "Oito. O ano da colheita e do poder pessoal. É bem provável que dinheiro, trabalho e decisões importantes tenham ocupado a sua cabeça, com mais cobrança e também mais oportunidade. O ano oito cobra estratégia e devolve resultado. Tem mês pra avançar e mês pra segurar, e errar isso custa caro.",
  ano9:
    "Nove. O ano do encerramento. É bem provável que coisas, pessoas e situações tenham saído da sua vida, ou que você sinta uma fase terminando sem saber qual vem depois. É o fim de um ciclo de nove anos. Quem tenta começar tudo do zero agora se cansa. Quem encerra bem entra no próximo ciclo leve.",
  ponte:
    "Esse é o tema do seu ano. Mas o número sozinho não decide nada: quem decide é o mês. Cada um dos seus doze meses tem um número, e cada número pede uma coisa. Começar no mês de encerrar é o que faz a meta morrer no meio do caminho. Não é falta de disciplina, é timing. Os seus meses já estão calculados aqui.",
  historia:
    "Foi exatamente por isso que eu criei o Método NPS: pra que o número saísse do papel e virasse decisão no dia a dia. Desde 2008 eu trabalho com numerologia, e com o Instituto Despertamente já levei esse método pra mais de cem turmas presenciais em dez cidades do Brasil. O que eu mais ouço de quem aplica é: eu não sabia que estava fazendo a coisa certa na hora errada. Foi pensando nisso que eu montei o Mapa 2027: o seu ano inteiro, mês a mês, num painel só seu.",
  painel:
    "E olha como fica a entrega. Assim que o pagamento é aprovado, chega no seu e-mail o acesso ao seu painel. Você entra com o mesmo e-mail da compra, e o acesso é vitalício: volta quando quiser, quantas vezes quiser. Lá dentro está tudo o que o seu plano inclui, com o passo a passo pra seguir: o seu ano explicado, cada mês com o que fazer, os seus Dias de Ouro marcados, as suas metas no mês certo e, no plano mais completo, o seu Mapa das Sete Esferas pronto pra baixar. Funciona no celular e no computador.",
  oferta:
    "Pra abrir os seus meses, você tem dois caminhos. O Calendário de Ouro é um painel só seu, que abre no celular e no computador, com acesso vitalício. Todo dia você pode entrar e ver o que o seu mês pede, as suas metas no momento certo e os seus onze Dias de Ouro, pra começar, assinar e pedir. No Mestre 11 vem tudo isso, mais o seu Mapa das Sete Esferas, o seu ciclo de nove anos e a compatibilidade com quem você ama. Pagamento único, sem mensalidade, e sete dias de garantia: se não fizer sentido, devolvemos tudo. Escolha o seu e toque no botão aqui embaixo.",
};

export type Word = { w: string; t: number };
export type Timeline = { words: Word[]; dur: number; lines: number[][] };

const SEC_PER_WORD = 0.36;
const PAUSE_COMMA = 0.22;
const PAUSE_STOP = 0.45;

/** Tempo estimado de cada palavra (ritmo de fala do Rodrygo) e quebra em linhas de legenda. */
export function timeline(text: string, total?: number): Timeline {
  const raw = text.split(/\s+/).filter(Boolean);
  const words: Word[] = [];
  let t = 0;
  for (const w of raw) {
    words.push({ w, t });
    t += SEC_PER_WORD + (/[.!?…]$/.test(w) ? PAUSE_STOP : /[,:;]$/.test(w) ? PAUSE_COMMA : 0);
  }
  // Com áudio real, estica/encolhe o tempo estimado para caber na duração do áudio.
  if (total && t > 0) {
    const k = total / t;
    for (const x of words) x.t *= k;
    t = total;
  }
  const lines: number[][] = [];
  let cur: number[] = [];
  raw.forEach((w, i) => {
    cur.push(i);
    if (cur.length >= 6 || /[.!?…:;]$/.test(w) || (/,$/.test(w) && cur.length >= 3)) { lines.push(cur); cur = []; }
  });
  if (cur.length) lines.push(cur);
  return { words, dur: t + 0.3, lines };
}

/**
 * "Batidas" visuais: quando a fala passa pela palavra-gatilho, um cartão aparece no meio
 * da cena. Assim nunca fica só a legenda passando.
 */
export const BEATS: Partial<Record<SegId, [string, string, string][]>> = {
  saudacao: [["meta", "🎯", "A meta morre no meio do caminho?"], ["disciplina.", "🙅", "Não é falta de disciplina"], ["fase", "🔢", "Um número mostra cada fase"], ["nascimento.", "🎂", "Sai da sua data de nascimento"], ["nome", "✍️", "Escreva o seu nome"]],
  data: [["essência,", "✨", "Nome = essência"], ["mês", "📅", "Dia + mês"], ["nasceu.", "🎂", "A sua data"]],
  conta: [["matemática.", "🧮", "Matemática, não adivinhação"]],
  ano1: [["mudar", "🔄", "Vontade de mudar algo"], ["seu,", "🌱", "Começar algo seu"], ["sozinho", "🧍", "Sozinho na decisão"], ["nove", "🧭", "Marca os próximos 9 anos"]],
  ano2: [["devagar", "🐢", "Tudo mais devagar"], ["pessoas", "👥", "Os outros pesando nas decisões"], ["paciência", "⏳", "Pede paciência e aliança"], ["colhe.", "🌾", "Quem espera colhe"]],
  ano3: [["falar", "🎤", "Vontade de falar e aparecer"], ["espalhando", "🌪️", "Energia espalhada"], ["portas.", "🚪", "Muitas portas abertas"], ["mês", "🗓️", "Um mês para cada porta"]],
  ano4: [["responsabilidade", "🏋️", "Peso de responsabilidade"], ["resultado,", "⚖️", "Mais trabalho que resultado"], ["arrumando", "🧱", "Sempre arrumando algo"], ["dobro.", "📈", "Meses que rendem o dobro"]],
  ano5: [["agitada,", "🌪️", "Vida agitada"], ["imprevisto", "⚡", "Imprevistos"], ["lugar.", "✈️", "Vontade de sair do lugar"], ["bagunça.", "🎯", "Mudar na hora certa"]],
  ano6: [["família,", "🏡", "Família e casa pedindo muito"], ["todo", "🤲", "Cuidando de todo mundo"], ["si.", "🪞", "Esquecendo de si"], ["anular.", "💛", "Cuidar sem se anular"]],
  ano7: [["quieto,", "🤫", "Vontade de ficar quieto"], ["fundo,", "🔮", "Entender a vida a fundo"], ["barulho.", "🔇", "Cansaço de gente e barulho"], ["dentro.", "🕯️", "Olhar para dentro"]],
  ano8: [["dinheiro,", "💰", "Dinheiro na cabeça"], ["cobrança", "📋", "Mais cobrança"], ["oportunidade.", "🚀", "Mais oportunidade"], ["segurar,", "♟️", "Mês de avançar e de segurar"]],
  ano9: [["saído", "🚪", "Coisas e pessoas saindo"], ["terminando", "🏁", "Uma fase terminando"], ["ciclo", "🔁", "Fim de um ciclo de 9 anos"], ["leve.", "🍃", "Encerrar para entrar leve"]],
  ponte: [["mês.", "📆", "Quem decide é o mês"], ["doze", "🔢", "12 meses, 12 números"], ["timing.", "⏱️", "Não é disciplina, é timing"]],
};
