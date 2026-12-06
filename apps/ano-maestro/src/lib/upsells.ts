export type UpsellKey = "pareja" | "mapa-de-vida" | "mapa-de-vida-esencial" | "prosperidad" | "dinero";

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
    step: "Oferta exclusiva para ti",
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
    step: "Oferta exclusiva para ti",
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
    step: "Una opción más sencilla",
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
  prosperidad: {
    step: "Oferta exclusiva para ti",
    eyebrow: "Solo para quien acaba de recibir su Mapa",
    title: "Tu Mapa de Prosperidad 2027",
    lead: "Tu Mapa te dice qué año vives. Este te dice qué hacer con el dinero en él. Con tu nombre completo y tu fecha de nacimiento calculamos tu relación con el dinero según el método NPS de Rodrygo Murari: qué te mueve, cómo lo ganas y dónde te bloqueas.",
    items: [
      "Tu Número Personal del Dinero: positivo, neutro o desafiante, y tus 3 prácticas",
      "La Tríada de la Prosperidad de tu mapa: Motivo, Actitud y Permiso",
      "Tu perfil: Hacedor, Controlador o Disfrutador, con su lectura sistémica y un test",
      "Tu Camino de Destino y los 3 desafíos de tu caminata",
      "Tu Número de Imagen: cómo te ven y cómo proyectarte para vender",
      "Tu calendario del dinero 2027: cuándo cobrar, invertir, ordenar y cerrar",
      "El Manifiesto del Talento: ritual de 7 días",
      "En tu panel y en PDF para guardar e imprimir",
    ],
    price: "€27",
    value: 27,
    note: "Pago único con un clic, sin volver a introducir tus datos.",
    deliveryTitle: "Tu Mapa de Prosperidad 2027",
  },
  dinero: {
    step: "Una opción más sencilla",
    eyebrow: "Versión esencial",
    title: "¿Solo lo esencial? Tu Número del Dinero 2027",
    lead: "Entendido. Te dejamos la parte que más pesa del Mapa de Prosperidad por menos de la mitad: tu número del dinero, tu perfil y tus meses de dinero en 2027.",
    items: [
      "Tu Número Personal del Dinero y tus 3 prácticas",
      "Tu perfil: Hacedor, Controlador o Disfrutador, con test",
      "Tu calendario del dinero 2027, mes a mes",
      "En tu panel y en PDF",
    ],
    price: "€12",
    value: 12,
    note: "Pago único con un clic, sin volver a introducir tus datos.",
    deliveryTitle: "Tu Número del Dinero 2027",
  },
};
