export type Lang = "es" | "en";
export const LANGS: Lang[] = ["es", "en"];

export const MONTHS: Record<Lang, string[]> = {
  es: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

export const PRICE = { now: "€17", was: "€39" };

const es = {
  meta: {
    title: "Tu 2027 no empieza el 1 de enero · Calcula tu Año Personal",
    description: "En numerología tu año personal cambia el día de tu cumpleaños. Calcula gratis tu Año Personal 2027 y descubre qué meses son para avanzar y cuáles para esperar.",
  },
  brand: "Año Maestro 2027",
  hero: {
    eyebrow: "Numerología Pitagórica · 2 + 0 + 2 + 7 = 11",
    title: "Tu 2027 no empieza el 1 de enero.",
    lead: "Empieza el día de tu cumpleaños. Calcula en 30 segundos qué ciclo vas a vivir en 2027 y descubre qué meses son para avanzar y cuáles para esperar.",
    cta: "Calcular mi Año Personal gratis",
    note: "Gratis · 30 segundos · sin email",
  },
  steps: {
    name: { q: "¿Cómo te llamas?", hint: "Lo usamos para personalizar tu lectura.", placeholder: "Tu nombre" },
    birth: { q: "¿Cuándo naciste?", hint: "El día y el mes definen tu Año Personal.", day: "Día", month: "Mes", year: "Año (opcional)" },
    focus: {
      q: "¿Qué quieres que salga bien en 2027?",
      options: { love: "Amor y relaciones", work: "Trabajo y dinero", inner: "Paz interior y decisiones", all: "Todo mi año" },
    },
    next: "Continuar",
    back: "Atrás",
    invalid: "Revisa la fecha.",
  },
  calculating: ["Sumando tu día de nacimiento…", "Añadiendo tu mes…", "Cruzando con 2027 (2+0+2+7 = 11)…", "Marcando el mes de tu cumpleaños…", "Ordenando tus 12 meses…"],
  reveal: {
    hello: (n: string) => `${n}, en 2027 vives un`,
    year: "Año Personal",
    master: "",
    universal: "Dentro del Año Universal 11, un año maestro",
    freeMonth: "Tu primer mes, desbloqueado",
    locked: "Bloqueado",
    lockedHint: "Tus otros 11 meses ya están calculados, con la regla del cumpleaños. Desbloquéalos en tu Mapa 2027.",
    readMore: "Ver lo que incluye tu Mapa",
  },
  offer: {
    title: "Tu Mapa del Año Maestro 2027",
    lead: "Ya sabes qué año vives. Lo que decide si 2027 te sale bien es saber qué hacer en cada mes. Tu Mapa te lo dice, calculado con tu fecha y con el método NPS del numerólogo Rodrygo Murari.",
    items: [
      "Tu Año Personal 2027 leído a fondo con el método NPS: su luz, su sombra y lo que te pide",
      "Tus 12 Meses Personales con la regla del cumpleaños: qué hacer y qué evitar en cada uno",
      "Amor, trabajo y dinero, y paz interior: qué avanza y qué se frena este año",
      "El desafío de tu año y 3 acciones concretas para atravesarlo",
      "Tu afirmación del año y tu Mapa en PDF para imprimir o guardar",
    ],
    cta: "Quiero mi Mapa 2027 por 17 €",
    secure: "Pago único · sin suscripción · acceso inmediato",
    guarantee: "Garantía de 30 días: si tu Mapa no te aporta claridad, escribe y te devolvemos el dinero. Sin preguntas.",
  },
  faq: {
    title: "Preguntas frecuentes",
    items: [
      ["¿De verdad mi año cambia en mi cumpleaños?", "Sí. En la numerología pitagórica tu Año Personal se renueva el día de tu cumpleaños, no el 1 de enero. Si cumples en octubre, pasarás casi todo 2027 todavía en la energía de 2026. Tu Mapa tiene esto en cuenta mes a mes."],
      ["¿Por qué otra calculadora me dio otro número?", "Hay varias escuelas. Usamos la numerología pitagórica con el método NPS: día + mes + 2027, sumados y reducidos a un número del 1 al 9. Es una cuenta, no una adivinación."],
      ["¿Es una predicción del futuro?", "No. La numerología no te dice qué va a pasar: te muestra el terreno. Si tu ciclo pide empezar, construir o cerrar. Quien camina eres tú. Si buscas a alguien que te adivine 2027, este Mapa no es para ti."],
      ["¿Cuándo y cómo lo recibo?", "Al instante, justo después del pago: se abre en tu pantalla y puedes guardarlo en PDF."],
      ["¿Hay suscripción o cobros ocultos?", "No. Es un pago único de 17 €. El cobro lo realiza Digistore24, una plataforma europea de pagos."],
    ],
  },
  legal: "Contenido de autoconocimiento y entretenimiento. No sustituye asesoramiento profesional. Al comprar aceptas la entrega inmediata del contenido digital.",
  sales: {
    painTitle: "Por qué los propósitos de enero se apagan en marzo",
    pain: [
      "Cada año pasa lo mismo: lista de propósitos en enero, energía a tope, y en marzo todo parado. La explicación de siempre es la falta de disciplina.",
      "La numerología tiene otra: estás usando el calendario equivocado. Tu año personal no cambia el 1 de enero, cambia el día de tu cumpleaños. Quien cumple en octubre pasa casi todo 2027 todavía en el tema de 2026, e intenta empezar cosas nuevas en un ciclo que le pide cerrar.",
      "Hacer lo correcto en el momento equivocado cansa igual que hacer lo incorrecto.",
    ],
    mechTitle: "Es una cuenta, no una adivinación",
    mech: "Suma tu día de nacimiento, súmale tu mes y súmale 11 (2+0+2+7). Redúcelo a un solo número del 1 al 9: ese es tu Año Personal 2027. Cada número es un tema: empezar, unir, expresarte, construir, cambiar, cuidar, profundizar, cosechar o cerrar. Y 2027 tiene algo especial: suma 11, un número maestro. No había uno desde 2018 y no habrá otro hasta 2036.",
    authorTitle: "Quién está detrás del método",
    author: "El Mapa se calcula con la NPS, la Numerología Pitagórica Sistémica, creada por Rodrygo Murari, numerólogo y fundador del Instituto Despertamente, donde forma numerólogos y enseña a usar los números en la vida práctica.",
    forTitle: "Es para ti si…",
    forItems: [
      "Quieres entender por qué algunos años fluyen y otros se atascan",
      "Quieres planificar 2027 con otro criterio que no sea la prisa de enero",
      "Ya conoces tu número y quieres saber qué hacer con él, mes a mes",
    ],
    notFor: "No es para ti si buscas a alguien que te diga qué va a pasar. Aquí no hay predicciones: hay un calendario para decidir mejor.",
  },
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
  sales: es.sales,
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
