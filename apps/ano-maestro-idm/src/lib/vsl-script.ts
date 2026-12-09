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
    "O seu ano não começa quando o calendário muda. Começa no dia do seu aniversário, e é por isso que tanta meta morre no meio do caminho. Eu sou o Rodrygo Murari, do Instituto Despertamente, e agora eu vou calcular com você o número do ano que você está vivendo. Escreve aqui embaixo o seu nome completo, do jeito que está na sua certidão de nascimento.",
  data:
    "Obrigado. O seu nome guarda a sua essência, e ele entra no seu mapa. Mas o tema do seu ano vem da sua data: o dia e o mês em que você nasceu. Coloca aqui embaixo a sua data de nascimento, que eu faço a conta com você agora.",
  conta:
    "Olha a conta acontecendo. O dia em que você nasceu, mais o mês, mais o ano do seu último aniversário, somando até chegar num número só. Não é adivinhação, é matemática. E o seu número é…",
  ano1:
    "Um. O ano dos novos começos. Tudo o que você plantar agora define os próximos nove anos da sua vida. É hora de iniciar, de tomar a frente, de parar de esperar permissão. Mas começar no mês errado é o que faz a meta morrer em março.",
  ano2:
    "Dois. O ano da parceria e da paciência. Não é ano de forçar sozinho, é ano de construir com gente do seu lado e respeitar o tempo das coisas. Quem tenta acelerar um ano 2 se frustra. Quem sabe esperar o momento certo colhe.",
  ano3:
    "Três. O ano da expressão. A sua voz, a sua criatividade, as suas conexões ficam em evidência. É ano de aparecer, de falar, de se mostrar. Mas existe um mês certo pra cada movimento, e errar o momento faz a energia se espalhar à toa.",
  ano4:
    "Quatro. O ano dos alicerces. É ano de construir a base: organizar a vida financeira, criar rotina, planejar a longo prazo. Não é o ano mais rápido, mas é o que sustenta todos os outros. E tem meses em que construir rende o dobro.",
  ano5:
    "Cinco. O ano da mudança e da liberdade. Viagem, troca de rumo, coisa nova batendo na porta. É um ano de movimento. O perigo é mudar tudo ao mesmo tempo e terminar o ano sem nada no lugar. Saber quando mudar é o que separa liberdade de bagunça.",
  ano6:
    "Seis. O ano do lar e do cuidado. Família, relacionamento, casa e responsabilidade com quem você ama ganham força. É um ano bonito pra quem sabe cuidar sem se anular. E existem meses certos pra decidir sobre amor e família.",
  ano7:
    "Sete. O ano da sabedoria interior. É ano de olhar pra dentro, estudar, se aprofundar e se reconectar com a sua espiritualidade. Quem tenta viver um ano 7 correndo se esgota. Quem entende o ritmo dele sai muito mais forte.",
  ano8:
    "Oito. O ano da ambição responsável. Dinheiro, carreira, reconhecimento e poder de decisão ficam em evidência. É ano de colher o que você construiu e de assumir o seu lugar. Mas o oito cobra estratégia: tem mês pra avançar e mês pra segurar.",
  ano9:
    "Nove. O ano da conclusão e da libertação. É o fim de um ciclo de nove anos. Hora de encerrar o que não serve mais, perdoar, soltar e abrir espaço. Quem tenta começar tudo do zero num ano 9 se cansa. Quem encerra bem entra no próximo ciclo leve.",
  ponte:
    "Esse é o tema do seu ano. Mas o número sozinho não diz o que fazer em cada mês. Cada um dos seus doze meses tem uma energia diferente, e o seu ano vira no seu aniversário, não em primeiro de janeiro. Fazer a coisa certa na hora errada cansa tanto quanto fazer a coisa errada.",
  historia:
    "Foi exatamente por isso que eu criei o Método NPS: pra que o número saísse do papel e virasse decisão no dia a dia. Desde 2008 eu trabalho com numerologia, e com o Instituto Despertamente já levei esse método pra mais de cem turmas presenciais em dez cidades do Brasil. O que eu mais ouço de quem aplica é: eu não sabia que estava fazendo a coisa certa na hora errada. Foi pensando nisso que eu montei o Mapa 2027: o seu ano inteiro, mês a mês, num painel só seu.",
  painel:
    "E olha como fica a entrega. Assim que o pagamento é aprovado, chega no seu e-mail o acesso ao seu painel. Você entra com o mesmo e-mail da compra, e o acesso é vitalício: volta quando quiser, quantas vezes quiser. Lá dentro está tudo o que o seu plano inclui, com o passo a passo pra seguir: o seu ano explicado, cada mês com o que fazer, os seus Dias de Ouro marcados, as suas metas no mês certo e, no plano mais completo, o seu Mapa das Sete Esferas pronto pra baixar. Funciona no celular e no computador.",
  oferta:
    "Agora escolha o seu plano. Na Revelação, você recebe o seu ano explicado a fundo: o que ele traz para o amor, o trabalho e o dinheiro, o grande desafio do seu ano, três conselhos pra atravessar e a sua afirmação pra começar cada dia. No Calendário de Ouro vem tudo da Revelação e mais o painel mês a mês: você abre o mês e sabe onde colocar a sua energia, as suas metas ficam no mês certo pro seu número, e você recebe os seus onze Dias de Ouro, as datas pra começar, assinar e pedir. E no Mestre 11, que é o que eu recomendo, vem tudo do Calendário de Ouro e mais três coisas: o seu Mapa das Sete Esferas completo, pra baixar, com alma, talento e destino; a compatibilidade do seu ano com quem você ama, com a sua família ou com o seu sócio, sem limite de pessoas; e o seu ciclo de nove anos, de onde você vem e pra onde está indo. Qualquer um dos três fica no seu painel, com acesso vitalício, e você tem sete dias de garantia. Escolha o seu e toque no botão aqui embaixo.",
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
  saudacao: [["muda.", "📅", "Não é o calendário"], ["aniversário,", "🎂", "É o seu aniversário"], ["caminho.", "🎯", "Meta no meio do caminho"], ["Instituto", "🏛️", "Instituto Despertamente"], ["calcular", "🔢", "Método NPS"], ["nome", "✍️", "Seu nome completo"]],
  data: [["essência,", "✨", "Nome = essência"], ["mês", "📅", "Dia + mês"], ["nasceu.", "🎂", "A sua data"]],
  conta: [["matemática.", "🧮", "Matemática, não adivinhação"]],
  ano1: [["começos.", "🌱", "Novos começos"], ["plantar", "🧭", "Define 9 anos"], ["frente,", "🚀", "Tome a frente"], ["errado", "⚠️", "Mês certo importa"]],
  ano2: [["parceria", "🤝", "Parceria"], ["paciência.", "⏳", "Paciência"], ["gente", "👥", "Construir junto"], ["colhe.", "🌾", "Quem espera colhe"]],
  ano3: [["expressão.", "🎤", "Expressão"], ["criatividade,", "🎨", "Criatividade"], ["aparecer,", "📣", "Hora de aparecer"], ["movimento,", "🗓️", "Um mês para cada passo"]],
  ano4: [["alicerces.", "🧱", "Alicerces"], ["financeira,", "💰", "Finanças em ordem"], ["rotina,", "📋", "Rotina"], ["dobro.", "📈", "Meses que rendem o dobro"]],
  ano5: [["mudança", "🔄", "Mudança"], ["Viagem,", "✈️", "Viagens"], ["movimento.", "🌪️", "Movimento"], ["bagunça.", "🎯", "Mudar na hora certa"]],
  ano6: [["lar", "🏡", "Lar"], ["Família,", "👨‍👩‍👧", "Família"], ["relacionamento,", "💞", "Relacionamento"], ["família.", "🗓️", "Meses do amor"]],
  ano7: [["interior.", "🔮", "Sabedoria interior"], ["estudar,", "📚", "Estudo"], ["espiritualidade.", "🕯️", "Espiritualidade"], ["forte.", "💪", "Sai mais forte"]],
  ano8: [["ambição", "👑", "Ambição"], ["Dinheiro,", "💰", "Dinheiro"], ["carreira,", "💼", "Carreira"], ["estratégia:", "♟️", "Estratégia"]],
  ano9: [["conclusão", "🏁", "Conclusão"], ["ciclo", "🔁", "Fim de ciclo de 9 anos"], ["soltar", "🕊️", "Soltar"], ["leve.", "🍃", "Entrar leve no novo ciclo"]],
  ponte: [["número", "🔢", "O número é o tema"], ["doze", "📆", "12 meses, 12 energias"], ["aniversário,", "🎂", "Vira no aniversário"], ["errada", "⏱️", "Timing"]],
};
