/*
 * Roteiro da VSL interativa do Mapa 2027 (topo da landing).
 * Os textos são exatamente os trechos que o Rodrygo grava. Enquanto o áudio não chega,
 * a legenda roda no tempo estimado da fala; quando houver /vsl/audio/<id>.mp3, a legenda
 * segue o áudio (ver VOICE_READY).
 */

export type SegId =
  | "saudacao" | "data" | "conta"
  | "ano1" | "ano2" | "ano3" | "ano4" | "ano5" | "ano6" | "ano7" | "ano8" | "ano9"
  | "ponte" | "oferta";

/** Troque para true quando os áudios do Rodrygo estiverem em public/vsl/audio/<id>.mp3. */
export const VOICE_READY = false;

export const SCRIPT: Record<SegId, string> = {
  saudacao:
    "Olá, seja muito bem-vindo. Eu sou o Rodrygo Murari, do Instituto Despertamente. Em poucos minutos eu vou calcular com você o número que vai guiar o seu próximo ano. E a gente começa por quem você é. Escreve aqui embaixo o seu nome completo, do jeito que está na sua certidão de nascimento.",
  data:
    "Obrigado. O seu nome guarda a sua essência, e a gente vai usar ele no seu mapa. Mas o que mostra o tema do seu ano é outra coisa: o dia e o mês em que você nasceu. Na numerologia, o seu ano novo não começa no Réveillon. Ele começa no dia do seu aniversário. Coloca aqui embaixo a sua data de nascimento, que eu faço a conta com você agora.",
  conta:
    "Olha a conta acontecendo. O dia em que você nasceu, mais o mês, mais o ano que está começando, somando até chegar num número só. Não é adivinhação, é matemática. E o seu número é…",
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
  oferta:
    "Por isso eu preparei o seu mapa completo, em três opções. Na Revelação, você entende o seu ano a fundo: amor, trabalho, dinheiro, o grande desafio e os conselhos pra atravessar. No Calendário de Ouro, que é o que eu recomendo, você recebe tudo isso mais o painel mês a mês, com as suas metas colocadas no mês certo e os seus onze Dias de Ouro, as datas pra começar, assinar e pedir. E no Mestre 11 vem o pacote completo: o seu Mapa das Sete Esferas, a compatibilidade com quem você ama e o seu ciclo de nove anos. O acesso chega na hora, e você tem sete dias de garantia. Escolhe o seu e toque no botão aqui embaixo.",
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
