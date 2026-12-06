/**
 * Mapa de Prosperidad 2027 — conteúdo adaptado ao espanhol dos materiais do Rodrygo Murari
 * (Mentoria NPS: Prosperidade, Destino e Desafios da Caminhada, Número de Imagem,
 * Fazedor/Controlador/Desfrutador e Manifesto do Talento).
 */
import { reduce, personalMonths } from "./numerology.ts";
import { lifePath, nameNumbers, reduceMaster } from "./life.ts";

const digitSum = (n: number) => String(n).split("").reduce((s, d) => s + Number(d), 0);

/** Número Personal del Dinero: suma de los dígitos del día + mes de nacimiento (27/01 → 9 + 1 = 10 → 1). */
export const moneyNumber = (day: number, month: number) => reduceMaster(digitSum(day) + digitSum(month));

/** Desafíos de la caminata: |día − mes|, |mes − año| y el mayor, la diferencia entre los dos. */
export function challenges(day: number, month: number, year: number) {
  const d = reduce(day), m = reduce(month), y = reduce(year);
  const first = Math.abs(d - m);
  const second = Math.abs(m - y);
  return { first, second, major: Math.abs(first - second) };
}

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

/** Clave de texto: 33 se lee como 6 con nota de maestría donde no hay texto propio. */
export const key = (n: number) => String(n === 33 ? 6 : n);

export const MONEY: Record<string, { tone: "positivo" | "neutro" | "desafiante"; title: string; traits: string[]; blocks: string; practice: string[]; affirmation: string }> = {
  "1": {
    tone: "desafiante",
    title: "La vibración ansiosa del dinero",
    traits: ["Quieres resultados ya y te cuesta esperar a que el dinero madure", "Reaccionas rápido: decides gastos e inversiones por impulso o por orgullo", "Tienes fuerza de líder, pero el orden con el dinero no es tu punto fuerte"],
    blocks: "La reactividad, la desorganización y la indisciplina con el dinero. Cuando algo sale mal, quieres arreglarlo todo de golpe y solo.",
    practice: ["Activa tu «yo comercial»: pon precio a lo que sabes hacer y cóbralo sin pedir perdón", "Antes de cualquier gasto grande, espera 48 horas", "Lleva una sola hoja con lo que entra y lo que sale cada semana"],
    affirmation: "Mi fuerza se convierte en prosperidad cuando la uso con paciencia y orden.",
  },
  "2": {
    tone: "neutro",
    title: "La energía receptiva del dinero",
    traits: ["Sientes aversión a cobrar: te incomoda poner precio o pedir lo que es tuyo", "Piensas antes en los demás que en tu propio bolsillo", "Tu actitud es receptiva: el dinero llega mejor a través de alianzas"],
    blocks: "Dar de más, cobrar de menos y esperar a que otros reconozcan tu valor.",
    practice: ["Escribe tu precio y dilo en voz alta antes de cada conversación de dinero", "Busca un socio o aliado: tu prosperidad crece en pareja", "Cada mes, guarda primero una parte para ti antes de ayudar a nadie"],
    affirmation: "Recibir también es un acto de amor. Merezco cobrar por lo que doy.",
  },
  "3": {
    tone: "positivo",
    title: "La vibración creativa y comunicativa del dinero",
    traits: ["Ganas dinero comunicando, vendiendo y creando", "Expansivo, persuasivo y popular: la gente compra tu entusiasmo", "Tienes la energía del niño interior que no quiere quedarse con las ganas"],
    blocks: "La dispersión: empezar mil cosas y gastar en cuanto entra. Las palabras te abren puertas, pero también te pueden hacer prometer de más.",
    practice: ["Monetiza tu voz: vende, enseña, comunica lo que sabes", "Pon un tope mensual de «caprichos» y respétalo", "Termina un proyecto antes de abrir el siguiente"],
    affirmation: "Mi creatividad atrae dinero cuando le doy forma y constancia.",
  },
  "4": {
    tone: "neutro",
    title: "La energía de la retención",
    traits: ["Apego a la seguridad: te cuesta soltar el dinero, incluso para crecer", "Disciplina natural para ahorrar y organizar", "Construyes poco a poco, ladrillo a ladrillo"],
    blocks: "El miedo a perder. Retienes tanto que a veces dejas pasar oportunidades o no disfrutas de lo que ya tienes.",
    practice: ["Destina un 10% a invertir en ti (formación, herramientas) sin culpa", "Revisa tus números una vez al mes, no todos los días", "Permítete un pequeño riesgo calculado al trimestre"],
    affirmation: "La seguridad que busco nace de confiar en mí, no de retener.",
  },
  "5": {
    tone: "neutro",
    title: "La energía del cambio y del riesgo",
    traits: ["Impulsivo con el dinero: te atrae lo nuevo y lo rápido", "Por amor al cambio puedes correr riesgos innecesarios", "Tienes talento para ver oportunidades donde otros no ven nada"],
    blocks: "La falta de responsabilidad con el dinero: entra y sale sin plan.",
    practice: ["Separa tu dinero en tres botes: vivir, invertir y aventura", "Antes de arriesgar, pregúntate: «¿y si sale mal, puedo asumirlo?»", "Automatiza el ahorro para que no dependa de tu humor"],
    affirmation: "Mi libertad crece cuando mi dinero tiene un plan.",
  },
  "6": {
    tone: "positivo",
    title: "La vibración amorosa del dinero",
    traits: ["Tu ambición es por la familia, el bienestar y el confort", "Autorresponsabilidad y exigencia: cumples lo que prometes", "El prestigio y la calidad atraen dinero a tu vida"],
    blocks: "Cargar con las responsabilidades económicas de todos y olvidarte de ti.",
    practice: ["Cobra según la calidad que ofreces, no según la necesidad del otro", "Pon límite a lo que prestas o regalas", "Invierte en tu hogar y en tu imagen: para ti es inversión, no gasto"],
    affirmation: "Cuando cuido de mí, tengo aún más para cuidar de los míos.",
  },
  "7": {
    tone: "desafiante",
    title: "La vibración conservadora del dinero",
    traits: ["Espiritual, introspectivo y analítico con el dinero", "Te cuesta mezclar lo que amas con lo que cobras", "Investigas mucho antes de decidir, a veces demasiado"],
    blocks: "Creer que el dinero y lo espiritual no se llevan bien. Analizar tanto que la oportunidad se va.",
    practice: ["Activa tu «yo comercial»: tu conocimiento vale dinero, ponle precio", "Pon fecha límite a tus análisis y decide", "Vende tu experiencia: cursos, consultas, contenido"],
    affirmation: "Mi sabiduría merece ser bien pagada.",
  },
  "8": {
    tone: "positivo",
    title: "La vibración de la atracción del dinero",
    traits: ["Mentalidad material, emprendedora y ambiciosa", "Autoconfiado, con autoridad y racional con el dinero", "Naciste con el número del poder material: el dinero responde a tu decisión"],
    blocks: "Medir tu valor solo por lo que tienes, y la prepotencia cuando las cosas van bien.",
    practice: ["Piensa en grande: negocia, sube precios, lidera", "Une ambición y corazón: el 8 se completa cuando el dinero sirve a algo mayor", "Reserva tiempo para disfrutar de lo que conquistas"],
    affirmation: "El dinero fluye hacia mí cuando lo uso con poder y con amor.",
  },
  "9": {
    tone: "neutro",
    title: "El altruista de la prosperidad",
    traits: ["Para ti el dinero no es tuyo: es de todos", "Generoso, das sin mirar a quién", "Prosperas cuando tu trabajo tiene un propósito humano"],
    blocks: "En desequilibrio, ser «demasiado bueno» con el dinero: perdonar deudas, no cobrar, regalar tu tiempo.",
    practice: ["Cobra lo justo y luego dona por elección, no por culpa", "Cierra ciclos: cobra lo pendiente y suelta lo que ya no rinde", "Conecta tus ingresos con una causa que te mueva"],
    affirmation: "Cuanto más recibo, más puedo dar.",
  },
  "11": {
    tone: "positivo",
    title: "La maestría inspiradora de la prosperidad",
    traits: ["Adaptable, carismático y ambicioso para hacer dinero", "La energía de la motivación, la inspiración y la espiritualidad práctica", "Ganas cuando inspiras: enseñar, guiar y mostrar el camino"],
    blocks: "Vivir en el ideal y olvidar los pies en la tierra; despreciar lo material.",
    practice: ["Convierte tu intuición en un producto o servicio concreto", "Ten a alguien práctico a tu lado para los números", "2027 vibra en 11 como tú: es tu año para mostrarte"],
    affirmation: "Mi inspiración se materializa y me sostiene.",
  },
  "22": {
    tone: "positivo",
    title: "La maestría constructora de la prosperidad",
    traits: ["Práctico, racional y ambicioso para hacer dinero", "La energía del constructor, de la grandeza y de la espiritualidad práctica", "Naciste para levantar algo grande que sirva a muchos"],
    blocks: "El peso de la responsabilidad: querer hacerlo todo perfecto y solo.",
    practice: ["Piensa en estructuras: negocios, equipos, sistemas", "Delega lo que no es tuyo", "Mide tus metas en años, no en semanas"],
    affirmation: "Construyo prosperidad para mí y para los que vienen detrás.",
  },
};

export const TONE_LABEL = { positivo: "Número positivo para el dinero", neutro: "Número neutro para el dinero", desafiante: "Número desafiante para el dinero" };

/** Tríada de la Prosperidad: Motivo (Alma), Actitud (Expresión) y Permiso (Destino). */
export const TRIAD = {
  motivo: { label: "Motivo", calc: "Número del Alma · vocales de tu nombre", lead: "El sentido del dinero en tu vida: para qué lo quieres de verdad." },
  actitud: { label: "Actitud", calc: "Número de Expresión · todas las letras de tu nombre", lead: "Tu tarea principal con la prosperidad: cómo ganas el dinero." },
  permiso: { label: "Permiso", calc: "Número de Destino · tu fecha de nacimiento", lead: "La vida te trata como tú te tratas: lo que te permites recibir." },
};

export const TRIAD_TEXT: Record<"motivo" | "actitud" | "permiso", Record<string, string>> = {
  motivo: {
    "1": "Quieres dinero para ser libre e independiente. Nada te motiva más que no depender de nadie.",
    "2": "Quieres dinero para sentirte en paz y compartir la vida con alguien. Te mueve la armonía.",
    "3": "Quieres dinero para disfrutar, expresarte y vivir con alegría. Te mueve la experiencia.",
    "4": "Quieres dinero para sentirte seguro. Te mueve la estabilidad y un futuro previsible.",
    "5": "Quieres dinero para tener libertad de movimiento: viajar, cambiar, probar.",
    "6": "Quieres dinero para cuidar de los tuyos y tener un hogar bonito y en paz.",
    "7": "Quieres dinero para tener tiempo: estudiar, pensar y no tener que pedir permiso.",
    "8": "Quieres dinero porque es poder de realización. Te mueve el logro y el reconocimiento.",
    "9": "Quieres dinero para ayudar y dejar huella. Te mueve un propósito más grande que tú.",
  },
  actitud: {
    "1": "Ganas dinero liderando y empezando cosas. Tu camino es emprender o tener autonomía.",
    "2": "Ganas dinero colaborando: asociaciones, equipos, mediación y cuidado de los detalles.",
    "3": "Ganas dinero comunicando: ventas, redes, enseñanza, arte, todo lo que use tu voz.",
    "4": "Ganas dinero con constancia: método, trabajo bien hecho y paciencia.",
    "5": "Ganas dinero con versatilidad: comercio, viajes, cambios y oportunidades rápidas.",
    "6": "Ganas dinero sirviendo con calidad: salud, belleza, hogar, educación, familia.",
    "7": "Ganas dinero con conocimiento: análisis, investigación, consultoría, especialización.",
    "8": "Ganas dinero gestionando y negociando: negocios, finanzas, dirección.",
    "9": "Ganas dinero con propósito: proyectos humanos, arte, enseñanza, causas.",
    "11": "Ganas dinero inspirando: guiar, enseñar, comunicar una visión.",
    "22": "Ganas dinero construyendo a gran escala: empresas, proyectos, estructuras.",
  },
  permiso: {
    "1": "Te permites recibir cuando crees en ti. Tu prosperidad depende de tu propia voluntad.",
    "2": "Te permites recibir cuando dejas de compararte y aceptas tu sensibilidad como un valor.",
    "3": "Te permites recibir cuando hablas de lo que vales sin miedo a lo que piensen.",
    "4": "Te permites recibir cuando entiendes que tu valor no se mide solo por cuánto trabajas.",
    "5": "Te permites recibir cuando te comprometes: la libertad también necesita raíces.",
    "6": "Te permites recibir cuando sueltas viejas heridas y dejas de cargar con todos.",
    "7": "Te permites recibir cuando confías en la vida y no solo en tu cabeza.",
    "8": "Te permites recibir cuando unes ambición y amor: el 8 no se completa sin el corazón.",
    "9": "Te permites recibir cuando aceptas que mereces tanto como das.",
    "11": "Te permites recibir cuando bajas tu visión a la tierra con humildad.",
    "22": "Te permites recibir cuando aceptas que construir grande es tu misión, no un peso.",
  },
};

export const GROUPS: Record<Group, { title: string; nums: string; lead: string; challenges: string; systemic: string; risk: string; tip: string; exercise: string }> = {
  hacedor: {
    title: "Hacedor · el que hace que pase",
    nums: "1, 8, 11 y 22",
    lead: "Tienes una mente orientada a la acción, los resultados y la construcción. Emprendedor por naturaleza, el dinero es para ti una herramienta de poder y de progreso.",
    challenges: "Exceso de exigencia, impaciencia y no saber parar para disfrutar.",
    systemic: "Puedes cargar con el peso de tener que demostrar tu valor a la familia o compensar fracasos pasados del sistema.",
    risk: "Matarte a trabajar y no sentir nunca que es suficiente.",
    tip: "Pregúntate: «¿Me estoy permitiendo disfrutar de lo que he conquistado?»",
    exercise: "Practica el merecimiento: date recompensas conscientes y planifica tus pausas.",
  },
  controlador: {
    title: "Controlador · el que organiza y mantiene",
    nums: "2, 4, 6 y 7",
    lead: "Valoras el orden, la seguridad y la estabilidad. Tienes visión de largo plazo y controlas bien los recursos.",
    challenges: "Miedo a arriesgar, rigidez o apego al control.",
    systemic: "Puedes ser leal a historias familiares de escasez, pérdidas o miedo a la inestabilidad.",
    risk: "Vivir con miedo a perder lo que tienes o no vivir nada nuevo.",
    tip: "Pregúntate: «¿Estoy controlando tanto que he perdido la alegría o las oportunidades?»",
    exercise: "Permítete pequeños riesgos y momentos de placer sin culpa.",
  },
  disfrutador: {
    title: "Disfrutador · el que vive y comparte",
    nums: "3, 5 y 9",
    lead: "Tienes una relación ligera con el dinero. Te gusta gastarlo en placer, libertad y experiencias.",
    challenges: "Impulsividad, falta de planificación e inestabilidad.",
    systemic: "Puedes estar repitiendo patrones de autoindulgencia o compensando dolores del sistema con placer inmediato.",
    risk: "Gastarlo todo sin pensar en el futuro o evitar responsabilidades.",
    tip: "Pregúntate: «¿Estoy huyendo de algo que necesito afrontar o construir?»",
    exercise: "Crea un plan sencillo de organización y busca a alguien de confianza como compañero de foco.",
  },
};

export const QUIZ: { q: string; a: [string, string, string] }[] = [
  { q: "Cuando se trata de dinero, prefieres:", a: ["Crear proyectos y liderar algo rentable", "Planificar, organizar y controlar los gastos", "Disfrutar, gastar en experiencias o en algo que te haga feliz"] },
  { q: "Te sientes más motivado cuando:", a: ["Estás superando retos y conquistando metas", "Lo tienes todo bajo control y seguro", "Eres libre, vives el momento y te diviertes"] },
  { q: "¿Qué frase te define mejor?", a: ["«Quien quiere, hace.»", "«Antes de actuar, analizo.»", "«Vivir es aprovechar cada momento.»"] },
  { q: "¿Cuál es tu actitud ante invertir?", a: ["Invierto en lo que me da poder, retorno y autonomía", "Investigo mucho, busco seguridad y previsibilidad", "Me gusta probar cosas nuevas, aunque haya riesgo"] },
  { q: "Si ganaras 20.000 € ahora mismo, ¿qué harías?", a: ["Abriría un negocio o invertiría en algo grande", "Lo guardaría, lo dividiría o buscaría un consejo seguro", "Viajaría, me daría un capricho o ayudaría a alguien"] },
  { q: "¿Cómo reaccionas ante una crisis económica?", a: ["Activo el modo «resolver» y paso a la acción", "Recorto gastos, lo analizo todo e intento mantener el equilibrio", "Me preocupo, pero intento seguir optimista y adelante"] },
];

export const DESTINY: Record<string, { title: string; text: string; quote: string }> = {
  "1": { title: "El camino del Pionero", text: "Tu camino te enseña a creer en ti y a satisfacer tu necesidad de independencia. Quieres conducir tu vida por ti mismo y atraes el éxito con tu originalidad. El 1 es el número del progreso: avanzar paso a paso hacia metas cada vez más altas. Tu fuerza matriz es la voluntad.", quote: "A veces la única persona a la que puedes liderar eres tú." },
  "2": { title: "El camino del Sensitivo", text: "Viniste a aprender la conciencia emocional, la intuición, la cooperación, la paciencia, la diplomacia y la atención a los detalles. En esta nueva era, las personas 2 asumen el liderazgo por su capacidad de persuadir, inspirar en lo emocional y, sobre todo, por su deseo de traer paz.", quote: "Tu sensibilidad es tu poder, no tu debilidad." },
  "3": { title: "El camino del Comunicador", text: "La comunicación es tu gran propósito. Aprender a comunicarte con eficacia es una de tus mayores lecciones: las palabras son el secreto de tu éxito y de tu felicidad, pero también pueden ser el motivo de tu caída. Cuidado con dos extremos: preocuparte demasiado por cómo te ven (vanidad) y no saber escuchar.", quote: "Tus palabras construyen tu realidad." },
  "4": { title: "El camino del Avance", text: "El tuyo es el destino de la gran realización por el trabajo duro, la atención a los detalles y la confianza en ti. Un 4 no soporta la duda ni el desorden, aunque sabe que nada en la vida es seguro. Tu lección: tu identidad no se mide por el trabajo que haces.", quote: "Construyes despacio, pero lo que construyes dura." },
  "5": { title: "El camino de la Experiencia", text: "Viniste a vivir la libertad, el cambio y la aventura, y a aprender de cada experiencia. Tu camino pide adaptarte, explorar y comunicar lo que descubres. Tu lección: usar la libertad con responsabilidad, comprometerte sin sentirte atrapado y no huir cuando las cosas se ponen serias.", quote: "La libertad de verdad necesita dirección." },
  "6": { title: "El camino del Equilibrio", text: "Estás aquí para crear y aprender que la creatividad tiene muchas formas: nace de expresar fuera lo que sientes dentro. Tu gran lección es el equilibrio. Imagina un camino de tres carriles: amor, paz y comprensión. Los extremos son las heridas no resueltas, los conflictos y la dependencia.", quote: "Busca el amor y concéntrate en él." },
  "7": { title: "El camino del Intelecto", text: "El camino del 7 es el de la sabiduría, la verdad, la perfección y la fe. Te lleva a un viaje extraordinario en el que tu búsqueda de comprensión está detrás de todo lo que haces. Tu mente es investigadora, como la de un analista o un científico, y sorprendes con ideas poco comunes.", quote: "Las personas 7 buscan la perfección." },
  "8": { title: "El camino de la Autonomía", text: "Tu destino es invertir en ti mismo y superar los juicios que te separan de tus grandes ambiciones. La energía del 8, aunque guiada por lo material, alcanza su verdadero potencial cuando entiendes también tu lado espiritual y emocional. El amor no duele: lo que duele es perderlo.", quote: "Estás aquí para descubrir la satisfacción que solo llega con intención amorosa." },
  "9": { title: "El camino de la Renuncia", text: "Es el camino de la percepción, la generosidad, la emoción, la compasión y la conciencia global. El 9 contiene un poco de todos los números, lo que te hace versátil y poco común. Tu destino te permite una vida llena de amor y realización, si aceptas que viniste a expresar y entender los sentimientos.", quote: "Tu destino es emocional: siente, comprende, suelta." },
  "11": { title: "El camino de la Inspiración", text: "Eres fuente de inspiración para ti y para los demás. Tienes visión amplia e idealista, pero debes aprender a tener los pies en la tierra y no hacer de lo material tu único objetivo. Tu objetivo es ser maestro: indicar el camino. Inteligencia, idealismo e intuición son tus cualidades.", quote: "Vivido en positivo, tu destino está marcado por el éxito y la gloria." },
  "22": { title: "El camino de la Construcción", text: "Viniste a transformar sueños en realidad, con grandes realizaciones que contribuyan en la misma medida al bien de todos. Como Número Maestro 22, combinas los poderes del mundo material y del espiritual: eres el maestro constructor que supera los límites comunes.", quote: "El ingeniero de la humanidad." },
  "33": { title: "El camino del Maestro del Amor", text: "El 33 une la sensibilidad del 6 con la maestría: viniste a cuidar, enseñar y sanar a través del amor. Tu camino pide servir sin anularte y poner límites con ternura.", quote: "Amar también es saber decir no." },
};

export const CHALLENGE: Record<string, { title: string; text: string }> = {
  "0": { title: "El desafío de la elección", text: "No hay un obstáculo fijo: tienes libertad total, y ese es el reto. Elegir un camino y comprometerte con él sin dispersarte." },
  "1": { title: "El desafío de la voluntad", text: "Aprender a afirmarte sin imponerte. Dejar de esperar permiso y, a la vez, no pasar por encima de nadie." },
  "2": { title: "El desafío de la sensibilidad", text: "No tomarte todo como algo personal. Colaborar sin depender de la aprobación de los demás." },
  "3": { title: "El desafío de la expresión", text: "Decir lo que sientes sin miedo al juicio, y no dispersar tu energía en mil cosas." },
  "4": { title: "El desafío del orden", text: "Encontrar el equilibrio entre la disciplina y la flexibilidad. Terminar lo que empiezas sin volverte rígido." },
  "5": { title: "El desafío de la libertad", text: "Usar la libertad con responsabilidad. No huir del compromiso ni de la rutina que te sostiene." },
  "6": { title: "El desafío de la responsabilidad", text: "Cuidar sin controlar. Soltar la necesidad de que todo y todos estén perfectos." },
  "7": { title: "El desafío de la confianza", text: "Confiar en la vida y en las personas. Salir de la cabeza y abrir el corazón." },
  "8": { title: "El desafío del poder", text: "Relacionarte con el dinero y la autoridad sin miedo y sin abuso. Ni rechazar el poder ni dejar que te domine." },
};

export const IMAGE: Record<string, { projects: string; traits: string; style: string; tip: string }> = {
  "1": { projects: "fuerza, liderazgo e independencia", traits: "Liderazgo natural, autoconfianza e iniciativa. Transmites autoridad e independencia; te ven como alguien innovador y decidido.", style: "Te gusta destacar: ropa elegante y bien cortada, estilo moderno o minimalista.", tip: "Sé asertivo, pero evita parecer autoritario. Muestra iniciativa y creatividad con humildad." },
  "2": { projects: "sensibilidad, empatía y diplomacia", traits: "Amabilidad y cooperación. Te ven diplomático, comprensivo y buen oyente.", style: "Estilo clásico y armonioso, tonos suaves y accesorios delicados.", tip: "Usa tu empatía para crear conexiones. Equilibra tu amabilidad con asertividad para no parecer pasivo." },
  "3": { projects: "creatividad, carisma y comunicación", traits: "Carismático, extrovertido y creativo. Te perciben optimista y comunicativo: traes alegría al ambiente.", style: "Colores vivos, combinaciones atrevidas, estilo moderno o artístico.", tip: "Inspira con tu energía creativa, pero cuidado con la dispersión. Sé constante." },
  "4": { projects: "seriedad, confianza y estabilidad", traits: "Transmites fiabilidad, estabilidad y pragmatismo. Te ven organizado y disciplinado.", style: "Estilo funcional y clásico, ropa práctica y de buena calidad.", tip: "Muestra tu capacidad de construir y planificar. Añade toques de ligereza para no parecer rígido." },
  "5": { projects: "dinamismo, versatilidad e innovación", traits: "Energía vibrante, versatilidad y entusiasmo. Te ven aventurero y curioso.", style: "Estilos que llaman la atención, accesorios marcados y colores diferentes.", tip: "Canaliza tu energía para transmitir dinamismo, evitando excesos o inestabilidad." },
  "6": { projects: "cuidado, armonía y magnetismo social", traits: "Transmites acogida, equilibrio y belleza. Te ven fiable y responsable.", style: "Estilo sofisticado y armonioso, ropa bien ajustada en tonos equilibrados.", tip: "Muestra cuidado y compromiso, sin asumir responsabilidades de más ni parecer controlador." },
  "7": { projects: "misterio, introspección e inteligencia", traits: "Introspectivo, intelectual y reservado. Te ven sabio y enigmático.", style: "Estilo discreto, colores neutros, ropa funcional pero elegante.", tip: "Muestra tu sabiduría y calma, sin parecer distante. Valora las interacciones auténticas." },
  "8": { projects: "poder, ambición y autoridad", traits: "Energía de poder y ambición. Te ven próspero e influyente. En desequilibrio: antipatía, insensibilidad, prepotencia.", style: "Ropa de calidad, estilo imponente y profesional, accesorios que simbolizan estatus.", tip: "Demuestra tu capacidad de liderar y realizar sin arrogancia. Cuida la conexión emocional." },
  "9": { projects: "inspiración, humanidad y profundidad espiritual", traits: "Humanitario, altruista e inspirador. Te ven universal y compasivo.", style: "Estilo ecléctico, con piezas culturales y simbólicas que reflejan tus valores.", tip: "Conecta e inspira, sin perderte en causas ajenas ni olvidar tus propias necesidades." },
};

export const MONEY_MONTH: Record<number, { tag: string; action: string }> = {
  1: { tag: "Sembrar", action: "Lanza, empieza, pide. Buen mes para abrir una fuente de ingresos nueva." },
  2: { tag: "Asociarse", action: "Negocia con calma, busca socios y acuerdos. No fuerces cierres." },
  3: { tag: "Vender", action: "Comunica, publica, vende. Tu voz trae dinero; vigila los gastos impulsivos." },
  4: { tag: "Ordenar", action: "Presupuesto, deudas, papeles. Ahorra y pon la casa en orden." },
  5: { tag: "Mover", action: "Oportunidades rápidas y cambios. Arriesga solo lo que puedas perder." },
  6: { tag: "Cuidar", action: "Invierte en hogar, familia e imagen. Cobra por la calidad que das." },
  7: { tag: "Estudiar", action: "Analiza antes de firmar. Mes para formarte, no para gastar a ciegas." },
  8: { tag: "Cosechar", action: "Tu mes fuerte del dinero: cobra, negocia, sube precios, firma." },
  9: { tag: "Cerrar", action: "Cobra lo pendiente, cierra lo que no rinde y suelta. Prepara el próximo ciclo." },
};

export const MANIFIESTO = `Hoy reconozco lo que siempre estuvo en mí.
El talento que estuvo oculto no era ausencia.
Era protección. Era espera. Era maduración.
Manifiesto el coraje de verme por completo.
Manifiesto la conciencia de que mi talento no es casualidad:
es misión, es código, es vibración.
Manifiesto que el miedo no define quién soy;
solo revela dónde crezco.
No niego el miedo, pero ya no le entrego el control de mi vida.
Manifiesto que mi talento merece espacio, voz, acción y movimiento.
Aunque sea imperfecto. Aunque esté aprendiendo. Aunque esté en construcción.
Honro el número de mi Talento, su energía, sus retos y sus dones.
Lo que antes escondía, ahora lo integro.
Dejo de aplazar quien puedo ser.
Dejo de hacerme pequeño para caber.
Dejo de silenciar lo que nació para expresarse.
A partir de hoy elijo actuar en alineación con mi talento.
No cuando el miedo se acabe, sino cuando la conciencia despierte.
Hoy me autorizo. Hoy me asumo. Hoy activo mi talento.
Y así es.`;
