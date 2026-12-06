export type UpsellKey = "pareja" | "mapa-de-vida" | "mapa-de-vida-esencial";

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
    eyebrow: "Más allá de 2027",
    title: "Tu Mapa de Vida completo",
    lead: "2027 es un capítulo. Tu Mapa de Vida muestra el libro entero: los cuatro números que te definen desde que naciste, calculados con tu nombre completo y tu fecha.",
    items: [
      "Número de Camino de Vida: tu propósito y tu dirección",
      "Número de Expresión: tus talentos naturales",
      "Número del Alma: lo que tu corazón desea en secreto",
      "Número de Personalidad: cómo te perciben los demás",
      "Amor y trabajo según tu número principal",
    ],
    price: "€37",
    value: 37,
    note: "Pago único con un clic, sin volver a introducir tus datos.",
    deliveryTitle: "Tu Mapa de Vida",
  },
  "mapa-de-vida-esencial": {
    step: "Antes de irte",
    eyebrow: "Versión esencial",
    title: "¿Prefieres empezar por lo esencial?",
    lead: "Entendido. Te dejamos la versión esencial de tu Mapa de Vida, con los dos números que más pesan en tu camino, por menos de la mitad.",
    items: [
      "Número de Camino de Vida: tu propósito y tu dirección",
      "Número de Expresión: tus talentos naturales",
      "Amor y trabajo según tu número principal",
    ],
    price: "€19",
    value: 19,
    note: "Pago único con un clic, sin volver a introducir tus datos.",
    deliveryTitle: "Tu Mapa de Vida Esencial",
  },
};
