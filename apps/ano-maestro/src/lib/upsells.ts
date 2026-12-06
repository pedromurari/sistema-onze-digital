export type UpsellKey = "pareja" | "mapa-de-vida" | "mapa-de-vida-esencial" | "mentoria" | "acompanamiento";

export type Upsell = {
  step: string;
  eyebrow: string;
  title: string;
  lead: string;
  items: string[];
  price: string;
  value: number;
  note: string;
  deliveryTitle: string;
};

export const UPSELLS: Record<UpsellKey, Upsell> = {
  pareja: {
    step: "Paso 2 de 3 · Tu pedido aún no ha terminado",
    eyebrow: "Solo en esta página",
    title: "¿Y si 2027 también se lee en pareja?",
    lead: "Tu Año Personal ya está calculado. Añade la fecha de tu pareja (o de quien quieras) y descubre la energía que compartiréis en 2027: dónde fluís, dónde chocáis y qué ritual os une.",
    items: [
      "Vuestro Número de Pareja 2027, calculado con las dos fechas",
      "Fortalezas de la relación y el punto que conviene vigilar",
      "Un ritual concreto para hacer juntos este año",
      "Válido para pareja, amistad, socio o familiar",
    ],
    price: "€27",
    value: 27,
    note: "Pago único con un clic, sin volver a introducir tus datos.",
    deliveryTitle: "Vuestro Mapa de Pareja 2027",
  },
  "mapa-de-vida": {
    step: "Paso 3 de 3 · Última oferta",
    eyebrow: "Método NPS · Numerología Pitagórica Sistémica",
    title: "Tu Mapa de las 7 Esferas",
    lead: "Tu Año Personal es solo una de tus 7 esferas. Las otras seis están escritas en tu nombre de nacimiento y tu fecha desde el día en que naciste, y explican por qué repites ciertos patrones en el amor, el dinero y tus decisiones.",
    items: [
      "Esfera del Alma: lo que de verdad deseas (aunque no lo digas)",
      "Esfera de la Imagen: cómo te ven los demás antes de conocerte",
      "Esfera de la Expresión: tus talentos naturales",
      "Tu Talento Oculto: el don que todavía no has activado",
      "Esfera Psíquica: tu forma espontánea de pensar y reaccionar",
      "Esfera del Destino: tu misión y tu camino",
      "Cada esfera con su luz, su sombra y su lectura sistémica",
    ],
    price: "€37",
    value: 37,
    note: "Pago único con un clic, sin volver a introducir tus datos.",
    deliveryTitle: "Tu Mapa de las 7 Esferas",
  },
  "mapa-de-vida-esencial": {
    step: "Antes de irte",
    eyebrow: "Versión esencial",
    title: "Empieza por tus 3 esferas principales",
    lead: "Entendido, no es el momento del mapa completo. Te dejamos las 3 esferas que más pesan en tu vida, calculadas con el mismo método, por casi la mitad.",
    items: [
      "Esfera del Alma: lo que de verdad deseas",
      "Esfera de la Expresión: tus talentos naturales",
      "Esfera del Destino: tu misión y tu camino",
    ],
    price: "€19",
    value: 19,
    note: "Pago único con un clic, sin volver a introducir tus datos.",
    deliveryTitle: "Tus 3 Esferas Esenciales",
  },
  mentoria: {
    step: "Paso 2 de 2 · Tu pedido aún no ha terminado",
    eyebrow: "Solo para quien acaba de recibir su Mapa",
    title: "Un mes con Rodrygo Murari, en tu WhatsApp",
    lead: "Tu Mapa te dice qué año vives. Rodrygo te ayuda a usarlo. Durante 30 días tienes acceso directo al creador del método NPS para resolver tus dudas sobre tu Mapa, tus 7 Esferas y las decisiones que tienes delante en 2027.",
    items: [
      "30 días de acompañamiento por WhatsApp con Rodrygo Murari",
      "Envía tus preguntas cuando quieras, por texto o audio",
      "Lectura de tu Mapa y tus 7 Esferas aplicada a tu momento real",
      "Ayuda para elegir tus fechas clave de 2027",
      "Plazas limitadas: Rodrygo acompaña personalmente a cada persona",
    ],
    price: "€38",
    value: 38,
    note: "Pago único con un clic, sin volver a introducir tus datos.",
    deliveryTitle: "Tu mes con Rodrygo Murari",
  },
  acompanamiento: {
    step: "Antes de irte",
    eyebrow: "Versión reducida",
    title: "¿Un mes es mucho? Empieza con 2 semanas",
    lead: "Entendido. Te dejamos una versión más corta: 2 semanas de acompañamiento por WhatsApp con el equipo de numerólogos formados por Rodrygo en el método NPS.",
    items: [
      "14 días de acompañamiento por WhatsApp",
      "Numerólogos formados por Rodrygo Murari en el método NPS",
      "Resuelve tus dudas sobre tu Mapa y tus 7 Esferas",
    ],
    price: "€10",
    value: 10,
    note: "Pago único con un clic, sin volver a introducir tus datos.",
    deliveryTitle: "Tus 2 semanas de acompañamiento NPS",
  },
};
