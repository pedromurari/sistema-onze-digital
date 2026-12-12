/*
 * Roteiro da VSL interativa do Mapa 2027 (topo da landing).
 * Os textos são exatamente os trechos que o Rodrygo grava. Enquanto o áudio não chega,
 * a legenda roda no tempo estimado da fala; quando houver /vsl/audio/<id>.mp3, a legenda
 * segue o áudio (ver VOICE_READY).
 */

export type SegId =
  | "saudacao" | "perg1" | "perg2" | "perg3" | "perg4" | "nome" | "data" | "conta"
  | "ano1" | "ano2" | "ano3" | "ano4" | "ano5" | "ano6" | "ano7" | "ano8" | "ano9"
  | "ponteDinheiro" | "ponteAmor" | "ponteTrabalho" | "ponteRecomeco"
  | "historia" | "painel" | "oferta"
  | "dorDinheiro" | "dorAmor" | "dorCasa" | "dorTrabalho"
  | "interesse" | "q2Dinheiro" | "q2Amor" | "q2Casa" | "q2Trabalho" | "q3" | "carta";

/** Áudios em public/vsl/audio/<id>.mp3: voz clonada do Rodrygo (ElevenLabs), gerados por idm-motion/tools/eleven_vsl.py. */
export const VOICE_READY = true;

export const SCRIPT: Record<SegId, string> = {
  saudacao:
    "Se você é mulher e sente que todo ano começa cheia de planos… e termina se perguntando por que as coisas não fluíram… então presta atenção nesse vídeo. Responde quatro perguntas comigo.",
  perg1:
    "O que mais pesou pra você em 2026?",
  perg2:
    "E quando um plano seu não anda, o que você faz?",
  perg3:
    "E o que você quer realizar em 2027?",
  perg4:
    "Se soubesse o mês certo de agir, você faria diferente?",
  nome:
    "Já entendi o que você está vivendo. Agora escreve aqui o seu nome completo.",
  data:
    "Prazer. Agora me diz o dia em que você nasceu, que eu faço a sua conta.",
  conta:
    "Dia, mês e o seu último aniversário. É matemática. E o seu número é…",
  ano1:
    "Um: o ano de começar. Você sente vontade de mudar tudo, e um medo enorme de fazer isso sozinha. A armadilha é começar dez coisas de uma vez.",
  ano2:
    "Dois: o ano da espera. Tudo anda mais devagar do que você queria, e os outros pesam nas suas decisões. A armadilha é forçar o que ainda não está pronto.",
  ano3:
    "Três: o ano da expressão. Você quer aparecer, falar, criar, e a energia se espalha em mil coisas. A armadilha é terminar o ano sem fechar nenhuma.",
  ano4:
    "Quatro: o ano dos alicerces. É muito trabalho, muita responsabilidade, e pouco resultado aparecendo. A armadilha é desistir um pouco antes da colheita.",
  ano5:
    "Cinco: o ano da mudança. É imprevisto atrás de imprevisto, e uma vontade de largar tudo. A armadilha é mudar por impulso e se arrepender.",
  ano6:
    "Seis: o ano do cuidado. Família, casa, relação: todo mundo precisa de você, e você esquece de si. A armadilha é se anular achando que é amor.",
  ano7:
    "Sete: o ano de olhar pra dentro. Você anda cansada de gente, de barulho e de cobrança. A armadilha é se cobrar resultado num ano que pede pausa.",
  ano8:
    "Oito: o ano do poder. Muita cobrança, muita decisão, e o dinheiro o tempo todo na cabeça. A armadilha é avançar quando era hora de segurar.",
  ano9:
    "Nove: o ano do encerramento. Pessoas e situações saíram da sua vida, e você não sabe o que vem. A armadilha é se agarrar ao que já acabou.",
  ponteDinheiro:
    "Você quer ver o dinheiro sobrar. Então olha a sua tela. Dos seus doze meses, poucos são de avanço, e eu tranquei quais são. No mês errado, você pede, vende e decide contra a corrente: trabalha o dobro e ainda se culpa. No mês certo, o mesmo pedido anda. Não faltou esforço. Faltou saber quando.",
  ponteAmor:
    "Você quer ter paz no amor. Então olha a sua tela. Dos seus doze meses, poucos são de avanço, e eu tranquei quais são. No mês errado, uma conversa simples vira briga, e você carrega a culpa sozinha. No mês certo, a mesma conversa aproxima. Não faltou amor. Faltou saber quando.",
  ponteTrabalho:
    "Você quer crescer e ser reconhecida. Então olha a sua tela. Dos seus doze meses, poucos são de avanço, e eu tranquei quais são. No mês errado, você se dedica, entrega tudo e ninguém vê. No mês certo, o mesmo esforço aparece. Não faltou capacidade. Faltou saber quando.",
  ponteRecomeco:
    "Você quer recomeçar a sua vida. Então olha a sua tela. Dos seus doze meses, poucos são de avanço, e eu tranquei quais são. No mês errado, você começa com tudo, larga na terceira semana e se sente fraca. No mês certo, o mesmo plano vai até o fim. Não faltou força. Faltou saber quando.",
  historia:
    "Foi exatamente por isso que eu criei o Método NPS: pra que o número saísse do papel e virasse decisão no dia a dia. Desde 2008 eu trabalho com numerologia, e com o Instituto Despertamente já levei esse método pra mais de cem turmas presenciais em dez cidades do Brasil. O que eu mais ouço de quem aplica é: eu não sabia que estava fazendo a coisa certa na hora errada. Foi pensando nisso que eu montei o Mapa 2027: o seu ano inteiro, mês a mês, num painel só seu.",
  painel:
    "E olha como fica a entrega. Assim que o pagamento é aprovado, chega no seu e-mail o acesso ao seu painel. Você entra com o mesmo e-mail da compra, e o acesso é vitalício: volta quando quiser, quantas vezes quiser. Lá dentro está tudo o que o seu plano inclui, com o passo a passo pra seguir: o seu ano explicado, cada mês com o que fazer, os seus Dias de Ouro marcados, as suas metas no mês certo e, no plano mais completo, o seu Mapa das Sete Esferas pronto pra baixar. Funciona no celular e no computador.",
  oferta:
    "E quem mostra isso é a numerologia: o estudo dos números que você carrega desde que nasceu. O nosso método, o NPS, de numerologia pitagórica aplicada, vem desenvolvendo e capacitando milhares de mulheres e homens por todo o Brasil e pelo mundo. E nós liberamos esse painel pra você. O seu mapa te dá o caminho. Você abre o mês e vê o que fazer, onde insistir e onde parar. Vê as suas onze datas de ouro pra pedir, assinar e começar. Coloca cada meta no mês em que ela anda. E ainda leva o Mapa das Sete Esferas, que sozinho custa 47 reais. Tudo por 44, uma vez só. Sete dias pra testar: não fez sentido, eu devolvo. Vai passar mais um ano no escuro? Toca no botão.",
  // 10/12/2026 (noite): UMA oferta, a da dor marcada na 1ª pergunta (ideia do Pedro). Preço só na tela.
  dorDinheiro:
    "Você me disse que o dinheiro nunca sobra. Não faltou esforço. Faltou saber quando. O nosso método, o NPS, de numerologia pitagórica aplicada, vem desenvolvendo e capacitando milhares de mulheres e homens por todo o Brasil e pelo mundo. O seu mapa te dá o caminho. Você abre o mês e vê o que fazer, onde insistir e onde parar. Vê as suas onze datas de ouro pra pedir, assinar e começar. E ainda leva o Mapa das Sete Esferas, que sozinho custa quarenta e sete reais. Custa menos que um jantar. E você tem sete dias pra testar: se não fizer sentido, eu devolvo. Toca no botão e abre o seu ano.",
  dorAmor:
    "Você me disse que o seu relacionamento desgasta. Não faltou amor. Faltou saber quando. O nosso método, o NPS, de numerologia pitagórica aplicada, vem desenvolvendo e capacitando milhares de mulheres e homens por todo o Brasil e pelo mundo. O seu mapa te dá o caminho. Você abre o mês e vê o que fazer, onde insistir e onde parar. Vê as suas onze datas de ouro pra pedir, assinar e começar. E junto vai o seu ano comparado com o de quem você ama, lado a lado. E ainda leva o Mapa das Sete Esferas, que sozinho custa quarenta e sete reais. Custa menos que um jantar. E você tem sete dias pra testar: se não fizer sentido, eu devolvo. Toca no botão e abre o seu ano.",
  dorCasa:
    "Você me disse que cuida de todos e sobra pra você. Não faltou força. Faltou saber quando. O nosso método, o NPS, de numerologia pitagórica aplicada, vem desenvolvendo e capacitando milhares de mulheres e homens por todo o Brasil e pelo mundo. O seu mapa te dá o caminho. Você abre o mês e vê o que fazer, onde insistir e onde parar. Vê as suas onze datas de ouro pra pedir, assinar e começar. E ainda leva o Mapa das Sete Esferas, que sozinho custa quarenta e sete reais. Custa menos que um jantar. E você tem sete dias pra testar: se não fizer sentido, eu devolvo. Toca no botão e abre o seu ano.",
  dorTrabalho:
    "Você me disse que trabalha muito e não sai do lugar. Não faltou capacidade. Faltou saber quando. O nosso método, o NPS, de numerologia pitagórica aplicada, vem desenvolvendo e capacitando milhares de mulheres e homens por todo o Brasil e pelo mundo. O seu mapa te dá o caminho. Você abre o mês e vê o que fazer, onde insistir e onde parar. Vê as suas onze datas de ouro pra pedir, assinar e começar. E ainda leva o Mapa das Sete Esferas, que sozinho custa quarenta e sete reais. Custa menos que um jantar. E você tem sete dias pra testar: se não fizer sentido, eu devolvo. Toca no botão e abre o seu ano.",
  // 12/12/2026 (Pedro): perguntas depois do número + carta antes da oferta (preço falado, a pedido dele).
  interesse:
    "Agora me responde: você quer conhecer o seu mapa completo? Os seus doze meses e as suas Sete Esferas?",
  q2Dinheiro:
    "Se você soubesse a hora certa de pedir e de guardar, o seu dinheiro ia render mais?",
  q2Amor:
    "Se você soubesse a hora certa de conversar, o seu relacionamento ia ter mais paz?",
  q2Casa:
    "Se você soubesse a hora certa de dizer não, ia sobrar mais tempo pra você?",
  q2Trabalho:
    "Se você soubesse a hora certa de aparecer, o seu trabalho ia ser mais reconhecido?",
  q3:
    "Quantas vezes você já prometeu que o ano ia ser diferente?",
  carta:
    "Então presta atenção no que eu vou te mostrar agora. O Método NPS é o mesmo estudo que a gente faz no atendimento e nas turmas presenciais do Instituto. Nós colocamos tudo dentro de uma plataforma, feita com o seu nome e a sua data. Normalmente a gente cobra cem reais por ela. Na Black Friday, no mês passado, ela saiu ainda mais barata. E agora, pensando em você e no seu 2027, a gente decidiu liberar de novo, por quarenta e quatro reais, só até o final do ano. Você chegou até aqui, respondeu tudo e já sabe o seu número. Essa condição é pra você.",
};

export type Word = { w: string; t: number };
export type Timeline = { words: Word[]; dur: number; lines: number[][] };

const SEC_PER_WORD = 0.36;
const PAUSE_COMMA = 0.22;
const PAUSE_STOP = 0.45;

/** Tempo estimado de cada palavra (ritmo de fala do Rodrygo) e quebra em linhas de legenda. */
export function timeline(text: string, total?: number, real?: number[]): Timeline {
  const raw = text.split(/\s+/).filter(Boolean);
  const words: Word[] = [];
  let t = 0;
  for (const w of raw) {
    words.push({ w, t });
    t += SEC_PER_WORD + (/[.!?…]$/.test(w) ? PAUSE_STOP : /[,:;]$/.test(w) ? PAUSE_COMMA : 0);
  }
  // Tempo medido no próprio áudio (public/vsl/audio/<id>.json, tools/eleven_align.py): a legenda anda junto com a voz.
  if (real && real.length === words.length) {
    real.forEach((x, i) => { words[i].t = x; });
    t = Math.max(total ?? 0, real[real.length - 1] + 0.4);
  } else if (total && t > 0) {
    // Sem os tempos medidos: estica/encolhe a estimativa para caber na duração do áudio.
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
export const BEATS: Partial<Record<SegId | "ponte", [string, string, string][]>> = {
  saudacao: [["meta", "🎯", "A meta morre no meio do caminho?"], ["disciplina.", "🙅", "Não é falta de disciplina"], ["fase", "🔢", "Um número mostra cada fase"], ["nascimento.", "🎂", "Sai da sua data de nascimento"], ["nome", "✍️", "Escreva o seu nome"]],
  ano1: [["mudar", "🔄", "Vontade de mudar tudo"], ["sozinha", "🧍‍♀️", "Medo de fazer sozinha"], ["dez", "⚠️", "Começar dez coisas de uma vez"]],
  ano2: [["devagar", "🐢", "Tudo mais devagar"], ["pesam", "👥", "Os outros pesando nas decisões"], ["forçar", "⚠️", "Forçar o que não está pronto"]],
  ano3: [["aparecer", "🎤", "Vontade de aparecer"], ["espalha", "🌪️", "Energia espalhada"], ["fechar", "⚠️", "Não fechar nenhuma"]],
  ano4: [["trabalho", "🏋️‍♀️", "Muito trabalho"], ["resultado", "⚖️", "Pouco resultado"], ["desistir", "⚠️", "Desistir antes da colheita"]],
  ano5: [["imprevisto", "⚡", "Imprevisto atrás de imprevisto"], ["largar", "✈️", "Vontade de largar tudo"], ["impulso", "⚠️", "Mudar por impulso"]],
  ano6: [["mundo", "🤲", "Todo mundo precisa de você"], ["esquece", "🪞", "Você esquece de si"], ["anular", "⚠️", "Se anular achando que é amor"]],
  ano7: [["cansada", "🔇", "Cansada de gente e barulho"], ["cobrança", "🤫", "Cansada de cobrança"], ["resultado", "⚠️", "Se cobrar num ano de pausa"]],
  ano8: [["cobrança", "📋", "Muita cobrança"], ["dinheiro", "💰", "Dinheiro na cabeça"], ["segurar", "⚠️", "Avançar na hora de segurar"]],
  ano9: [["saíram", "🚪", "Muita coisa saiu da sua vida"], ["sabe", "🌫️", "Sem saber o que vem"], ["agarrar", "⚠️", "Se agarrar ao que acabou"]],
};

/** Batidas de um trecho (as 9 versões da ponte dividem a mesma lista). */
export const beatsFor = (seg: SegId) => BEATS[seg] ?? (seg.startsWith("ponte") ? BEATS.ponte ?? [] : []);

/**
 * Perguntas no meio do vídeo (10/12/2026, Pedro): dor e realização. O mapa entra como quem dá o caminho
 * para cada resposta (SAIDA = o que o painel entrega de verdade). `quer` escolhe a fala da ponte.
 */
export type Tema = "Dinheiro" | "Amor" | "Trabalho" | "Recomeco";
export type Opcao = { k: string; icon: string; t: string; r: string; saida?: string };
export const PERGUNTAS: { k: string; titulo: string; ops: Opcao[] }[] = [
  { k: "dor", titulo: "O que mais pesou para você em 2026?", ops: [
    { k: "dinheiro", icon: "💸", t: "Dinheiro que nunca sobra", r: "Trabalhar mais não resolve quando a decisão sai no mês errado.", saida: "Os dias certos para pedir, assinar e negociar" },
    { k: "amor", icon: "💔", t: "Relacionamento que desgasta", r: "Tem mês de conversar e mês de dar espaço. Trocar um pelo outro desgasta.", saida: "O seu ano comparado com o dele, lado a lado" },
    { k: "casa", icon: "🤲", t: "Cuidar de todos e sobrar para mim", r: "Você cuida de todo mundo. O seu mapa mostra os meses que são só seus.", saida: "Os meses de se recolher, sem culpa" },
    { k: "trabalho", icon: "🏋️‍♀️", t: "Trabalhar muito e não sair do lugar", r: "Esforço no mês errado cansa em dobro. E ninguém vê.", saida: "Os meses em que o seu esforço anda" },
  ] },
  { k: "padrao", titulo: "E quando um plano seu não anda?", ops: [
    { k: "cobro", icon: "😔", t: "Eu me cobro", r: "Não é falta de força. É que ninguém mostrou a você o tempo das coisas.", saida: "Metas no mês certo, sem depender só de força" },
    { k: "largo", icon: "🚪", t: "Eu largo no meio", r: "Talvez você não tenha desistido. Só começou no mês de encerrar.", saida: "O mês exato de começar cada plano" },
    { k: "insisto", icon: "😮‍💨", t: "Insisto até cansar", r: "Insistir no mês de recolher é remar contra a corrente.", saida: "Quando avançar e quando não forçar" },
    { k: "adio", icon: "⏳", t: "Deixo para depois", r: "Você espera o momento certo. O mapa mostra qual é.", saida: "11 datas de ouro já marcadas para agir" },
  ] },
  { k: "quer", titulo: "O que você quer realizar em 2027?", ops: [
    { k: "Dinheiro", icon: "💰", t: "Ver o dinheiro sobrar", r: "Anotado. O seu mapa vai procurar os meses de pedir, vender e negociar." },
    { k: "Amor", icon: "❤️", t: "Ter paz no amor", r: "Anotado. O seu mapa vai procurar os meses de se aproximar." },
    { k: "Trabalho", icon: "💼", t: "Crescer e ser reconhecida", r: "Anotado. O seu mapa vai procurar os meses de aparecer." },
    { k: "Recomeco", icon: "🌱", t: "Recomeçar a minha vida", r: "Anotado. O seu mapa vai procurar o mês certo de começar." },
  ] },
  { k: "faria", titulo: "Se soubesse o mês certo de agir, faria diferente?", ops: [
    { k: "sim", icon: "✅", t: "Sim, com certeza", r: "Então vamos achar os seus meses agora." },
    { k: "acho", icon: "🤔", t: "Acho que sim", r: "Então eu mostro com a sua própria data." },
  ] },
];
