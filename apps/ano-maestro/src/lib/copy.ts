export type Lang = "es" | "en";
export const LANGS: Lang[] = ["es", "en"];

export const MONTHS: Record<Lang, string[]> = {
  es: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

export const PRICE = { now: "€17", was: "€39" };

const es = {
  meta: {
    title: "Tu Año Personal 2027 · Año Maestro 11",
    description: "2027 suma 11, un número maestro. Calcula gratis tu Año Personal y descubre el tema de tu año, mes a mes.",
  },
  brand: "Año Maestro",
  hero: {
    eyebrow: "2 + 0 + 2 + 7 = 11",
    title: "2027 es un Año Maestro.",
    lead: "El primero desde 2018. El próximo, en 2036. Descubre en qué ciclo entras tú y qué te pide cada mes.",
    cta: "Calcular mi Año Personal",
    note: "Gratis · 30 segundos · sin registro",
  },
  steps: {
    name: { q: "¿Cómo te llamas?", hint: "Lo usamos para personalizar tu lectura.", placeholder: "Tu nombre" },
    birth: { q: "¿Cuándo naciste?", hint: "El día y el mes definen tu Año Personal.", day: "Día", month: "Mes", year: "Año (opcional)" },
    focus: {
      q: "¿Qué quieres entender mejor en 2027?",
      options: { love: "Amor y relaciones", work: "Trabajo y propósito", inner: "Paz interior", all: "Todo mi año" },
    },
    next: "Continuar",
    back: "Atrás",
    invalid: "Revisa la fecha.",
  },
  calculating: ["Sumando tu día de nacimiento…", "Añadiendo tu mes…", "Cruzando con la vibración de 2027 (11)…", "Ordenando tus 12 meses…"],
  reveal: {
    hello: (n: string) => `${n}, en 2027 vives un`,
    year: "Año Personal",
    master: "Tu suma pasa por un número maestro: este año tiene una intensidad especial.",
    universal: "Dentro del Año Universal 11/2",
    freeMonth: "Tu primer mes, desbloqueado",
    locked: "Bloqueado",
    lockedHint: "Tus otros 11 meses ya están calculados. Desbloquéalos en tu Mapa 2027.",
    readMore: "Ver lo que incluye tu Mapa",
  },
  offer: {
    title: "Tu Mapa del Año Maestro 2027",
    lead: "Tu lectura completa, calculada con tu fecha y lista para descargar al instante.",
    items: [
      "Tu Año Personal 2027 en profundidad: amor, trabajo e interior",
      "Tus 12 Meses Personales: qué hacer y qué evitar en cada uno",
      "El desafío de tu año y 3 acciones concretas para atravesarlo",
      "Tu afirmación del año",
      "Versión en PDF para imprimir o guardar",
    ],
    cta: "Desbloquear mi Mapa 2027",
    secure: "Pago seguro · Acceso inmediato",
    guarantee: "Garantía de 30 días: si no te aporta claridad, te devolvemos el dinero.",
  },
  faq: {
    title: "Preguntas frecuentes",
    items: [
      ["¿Por qué otra calculadora me dio otro número?", "Existen varias escuelas de numerología. Usamos el método pitagórico: día + mes + año en curso, reducidos a un dígito, y señalamos cuando tu suma pasa por un número maestro."],
      ["¿Cuándo recibo mi Mapa?", "Al instante, justo después del pago, en tu pantalla y en PDF."],
      ["¿Es una predicción del futuro?", "No. Es una herramienta de autoconocimiento y planificación: muestra el tema de cada etapa para que decidas con más claridad."],
      ["¿Usáis inteligencia artificial?", "Sí. Los textos parten de nuestro método y se personalizan con ayuda de IA para tu fecha y tu nombre."],
    ],
  },
  legal: "Contenido de autoconocimiento y entretenimiento. No sustituye asesoramiento profesional. Al comprar aceptas la entrega inmediata del contenido digital.",
  map: {
    title: (n: string) => `Mapa del Año Maestro 2027 de ${n}`,
    print: "Descargar PDF",
    love: "Amor",
    work: "Trabajo y propósito",
    inner: "Interior",
    challenge: "Tu desafío",
    advice: "3 acciones para tu año",
    affirmation: "Tu afirmación",
    months: "Tus 12 meses",
    do: "Haz",
    avoid: "Evita",
    demo: "Vista de demostración: en producción esta página se abre después del pago.",
  },
};

const en: typeof es = {
  meta: {
    title: "Your 2027 Personal Year · Master Year 11",
    description: "2027 adds up to 11, a master number. Work out your Personal Year for free and see what each month of your year is about.",
  },
  brand: "Master Year",
  hero: {
    eyebrow: "2 + 0 + 2 + 7 = 11",
    title: "2027 is a Master Year.",
    lead: "The first since 2018. The next one is 2036. Find out which cycle you are entering and what each month asks of you.",
    cta: "Work out my Personal Year",
    note: "Free · 30 seconds · no sign-up",
  },
  steps: {
    name: { q: "What's your first name?", hint: "We use it to personalise your reading.", placeholder: "Your first name" },
    birth: { q: "When were you born?", hint: "Your day and month set your Personal Year.", day: "Day", month: "Month", year: "Year (optional)" },
    focus: {
      q: "What would you most like to understand in 2027?",
      options: { love: "Love and relationships", work: "Work and purpose", inner: "Inner calm", all: "My whole year" },
    },
    next: "Continue",
    back: "Back",
    invalid: "Please check the date.",
  },
  calculating: ["Adding your birth day…", "Adding your birth month…", "Combining with the 2027 vibration (11)…", "Laying out your 12 months…"],
  reveal: {
    hello: (n: string) => `${n}, in 2027 you are in a`,
    year: "Personal Year",
    master: "Your sum passes through a master number, so this year carries extra intensity.",
    universal: "Within Universal Year 11/2",
    freeMonth: "Your first month, unlocked",
    locked: "Locked",
    lockedHint: "Your other 11 months are already worked out. Unlock them in your 2027 Map.",
    readMore: "See what your Map includes",
  },
  offer: {
    title: "Your 2027 Master Year Map",
    lead: "Your full reading, worked out from your birth date and ready to download straight away.",
    items: [
      "Your 2027 Personal Year in depth: love, work and inner life",
      "Your 12 Personal Months: what to lean into and what to avoid",
      "The challenge of your year and 3 practical steps through it",
      "Your affirmation for the year",
      "A PDF version to print or keep",
    ],
    cta: "Unlock my 2027 Map",
    secure: "Secure payment · Instant access",
    guarantee: "30-day guarantee: if it doesn't bring you clarity, you get your money back.",
  },
  faq: {
    title: "Questions",
    items: [
      ["Why did another calculator give me a different number?", "There are several schools of numerology. We use the Pythagorean method: day + month + current year, reduced to one digit, and we flag when your sum passes through a master number."],
      ["When do I get my Map?", "Straight away, right after payment, on screen and as a PDF."],
      ["Is this a prediction?", "No. It's a tool for self-reflection and planning: it shows the theme of each stage so you can decide with more clarity."],
      ["Do you use AI?", "Yes. The texts come from our method and are personalised with the help of AI for your date and name."],
    ],
  },
  legal: "For self-reflection and entertainment. Not a substitute for professional advice. By purchasing you agree to immediate delivery of digital content.",
  map: {
    title: (n: string) => `${n}'s 2027 Master Year Map`,
    print: "Download PDF",
    love: "Love",
    work: "Work and purpose",
    inner: "Inner life",
    challenge: "Your challenge",
    advice: "3 steps for your year",
    affirmation: "Your affirmation",
    months: "Your 12 months",
    do: "Lean into",
    avoid: "Avoid",
    demo: "Demo view: in production this page opens after payment.",
  },
};

export const COPY: Record<Lang, typeof es> = { es, en };
export type Copy = typeof es;
