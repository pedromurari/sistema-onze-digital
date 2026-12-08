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

const NOTE = "Pagamento único. Pix ou cartão.";

export const UPSELLS: Record<UpsellKey, Upsell> = {
  pareja: {
    step: "Oferta especial para você",
    eyebrow: "Só nesta página",
    title: "E se 2027 também fosse lido a dois?",
    lead: "O seu Ano Pessoal já está calculado. Coloque a data do seu par (ou de quem você quiser) e veja a energia que vocês vão compartilhar em 2027: onde fluem, onde batem de frente e qual ritual une vocês.",
    items: [
      "O Número do Casal 2027, calculado com as duas datas",
      "Os pontos fortes da relação e o ponto que pede atenção",
      "Um ritual concreto para fazer juntos este ano",
      "Vale para par, amizade, sócio ou familiar",
    ],
    price: "R$ 14,90",
    value: 14.9,
    note: NOTE,
    deliveryTitle: "O Mapa do Casal 2027",
  },
  "mapa-de-vida": {
    step: "Oferta especial para você",
    eyebrow: "Método NPS · Numerologia Pitagórica Sistêmica",
    title: "Seu Mapa das 7 Esferas",
    lead: "O seu Ano Pessoal é só uma das suas 7 esferas. As outras seis estão escritas no seu nome de nascimento e na sua data desde o dia em que você nasceu, e ajudam a entender por que você repete certos padrões no amor, no dinheiro e nas suas decisões.",
    items: [
      "Esfera da Alma: o que você deseja de verdade (mesmo sem dizer)",
      "Esfera da Imagem: como os outros te veem antes de te conhecer",
      "Esfera da Expressão: seus talentos naturais",
      "Seu Talento Oculto: o dom que você ainda não ativou",
      "Esfera Psíquica: o seu jeito espontâneo de pensar e reagir",
      "Esfera do Destino: sua missão e o seu caminho",
      "Cada esfera com a sua luz, a sua sombra e a leitura sistêmica",
    ],
    price: "R$ 47",
    value: 47,
    note: NOTE,
    deliveryTitle: "Seu Mapa das 7 Esferas",
  },
  "mapa-de-vida-esencial": {
    step: "Uma opção mais simples",
    eyebrow: "Versão essencial",
    title: "Comece pelas suas 3 Esferas Essenciais",
    lead: "Entendido, talvez não seja a hora do mapa completo. Aqui estão as 3 esferas que mais pesam na sua vida, calculadas com o mesmo método, por um valor menor.",
    items: [
      "Esfera da Alma: o que você deseja de verdade",
      "Esfera da Expressão: seus talentos naturais",
      "Esfera do Destino: sua missão e o seu caminho",
    ],
    price: "R$ 27",
    value: 27,
    note: NOTE,
    deliveryTitle: "Suas 3 Esferas Essenciais",
  },
  prosperidad: {
    step: "Oferta especial para você",
    eyebrow: "Só para quem acabou de receber o Mapa",
    title: "Seu Mapa da Prosperidade 2027",
    lead: "O seu Mapa mostra qual ano você vive. Este mostra como você se relaciona com o dinheiro dentro dele. Com o seu nome completo e a sua data de nascimento, calculamos a sua relação com o dinheiro pelo método NPS de Rodrygo Murari: o que te move, como você costuma ganhar e onde você trava. É autoconhecimento, não promessa de ganho.",
    items: [
      "Seu Número Pessoal do Dinheiro: positivo, neutro ou desafiador, e as suas 3 práticas",
      "A Tríade da Prosperidade do seu mapa: Motivo, Atitude e Permissão",
      "Seu perfil: Fazedor, Controlador ou Desfrutador, com leitura sistêmica e teste",
      "Seu Caminho de Destino e os 3 desafios da sua caminhada",
      "Seu Número de Imagem: como te veem e como se apresentar",
      "Seu calendário do dinheiro 2027: quando cobrar, organizar, planejar e fechar ciclos",
      "O Manifesto do Talento: ritual de 7 dias",
      "No seu painel e em PDF para guardar e imprimir",
    ],
    price: "R$ 37",
    value: 37,
    note: NOTE,
    deliveryTitle: "Seu Mapa da Prosperidade 2027",
  },
  dinero: {
    step: "Uma opção mais simples",
    eyebrow: "Versão essencial",
    title: "Só o essencial? Seu Número do Dinheiro 2027",
    lead: "Entendido. Aqui está a parte que mais pesa do Mapa da Prosperidade, por um valor menor: o seu número do dinheiro, o seu perfil e os seus meses de dinheiro em 2027.",
    items: [
      "Seu Número Pessoal do Dinheiro e as suas 3 práticas",
      "Seu perfil: Fazedor, Controlador ou Desfrutador, com teste",
      "Seu calendário do dinheiro 2027, mês a mês",
      "No seu painel e em PDF",
    ],
    price: "R$ 17",
    value: 17,
    note: NOTE,
    deliveryTitle: "Seu Número do Dinheiro 2027",
  },
};
