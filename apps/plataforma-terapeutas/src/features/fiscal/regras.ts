// Regras fiscais que a tela usa para orientar. Nada aqui bloqueia o
// terapeuta: é só a indicação do que a lei pede em cada caso, com o link do
// artigo da central de ajuda (que traz as fontes oficiais).
// Base: LC 123/2006 art. 26; Res. CGSN 140 art. 59 e 106 (com as Res.
// 190/2026, 191/2026, 195/2026, 196/2026 e 198/2026); IN RFB 2.240/2024;
// LC 214/2025 art. 26. Conferido em 04/12/2026.

export type Regime = 'pessoa_fisica' | 'mei' | 'simples';
export type Pagador = 'pf' | 'pj';
export type DocumentoTipo = 'recibo' | 'nfse' | 'receita_saude' | 'nenhum';

export const REGIMES: Record<Regime, { titulo: string; descricao: string }> = {
  pessoa_fisica: { titulo: 'Sem CNPJ (autônomo)', descricao: 'Recebo no meu CPF.' },
  mei: { titulo: 'MEI', descricao: 'Tenho CNPJ de microempreendedor individual.' },
  simples: { titulo: 'Microempresa no Simples', descricao: 'Tenho empresa no Simples Nacional.' }
};

export const DOCUMENTOS: Record<DocumentoTipo, string> = {
  recibo: 'Recibo',
  nfse: 'Nota fiscal (NFS-e)',
  receita_saude: 'Receita Saúde',
  nenhum: 'Sem documento'
};

/** Dia em que a Res. CGSN 190/2026 passa a exigir documento do MEI também para pessoa física. */
export const MEI_NOTA_PF_DESDE = '2027-01-01';

/** Limite anual de faturamento do MEI (R$ 81 mil até 2026; R$ 110 mil a partir de 2027, Res. CGSN 198/2026). */
export function limiteMei(ano: number) {
  return ano >= 2027 ? 110_000 : 81_000;
}

/** Nanoempreendedor (LC 214/2025, art. 26): pessoa física que fatura até metade do limite do MEI. */
export function limiteNano(ano: number) {
  return limiteMei(ano) / 2;
}

export type Exigencia = {
  nivel: 'obrigatorio' | 'recomendado' | 'dispensado' | 'indefinido';
  texto: string;
  documento?: DocumentoTipo;
  artigo: string;
};

/** O que a lei pede para um recebimento, conforme o jeito que o terapeuta trabalha. */
export function exigencia(regime: Regime | null, receitaSaude: boolean, pagador: Pagador, dia: string): Exigencia {
  if (!regime) return { nivel: 'indefinido', texto: 'Diga como você trabalha para ver o que vale no seu caso.', artigo: 'nota-fiscal' };
  if (regime === 'simples') return { nivel: 'obrigatorio', texto: 'Nota fiscal em todo atendimento.', documento: 'nfse', artigo: 'nota-fiscal' };
  if (regime === 'mei') {
    if (pagador === 'pj') return { nivel: 'obrigatorio', texto: 'Nota fiscal: o cliente é empresa.', documento: 'nfse', artigo: 'nota-fiscal' };
    if (dia >= MEI_NOTA_PF_DESDE)
      return { nivel: 'obrigatorio', texto: 'Nota fiscal desde 2027 (pode ser uma por mês para pessoas físicas).', documento: 'nfse', artigo: 'nota-fiscal' };
    return { nivel: 'dispensado', texto: 'MEI atendendo pessoa física: nota dispensada até 31/12/2026.', artigo: 'nota-fiscal' };
  }
  if (receitaSaude && pagador === 'pf')
    return { nivel: 'obrigatorio', texto: 'Recibo no Receita Saúde (obrigatório para a sua profissão).', documento: 'receita_saude', artigo: 'nota-fiscal' };
  return { nivel: 'recomendado', texto: 'Recibo recomendado. O valor entra no Carnê-Leão do mês.', documento: 'recibo', artigo: 'nota-fiscal' };
}

/** Texto curto de "o que vale para você" no topo da tela. */
export function resumoRegime(regime: Regime | null, receitaSaude: boolean): string[] {
  switch (regime) {
    case 'pessoa_fisica':
      return [
        'Não existe nota fiscal federal para pessoa física: você entrega recibo e declara no Carnê-Leão, todo mês, o que recebeu de pessoas físicas.',
        receitaSaude
          ? 'Como a sua profissão está no Receita Saúde, o recibo para pessoa física sai obrigatoriamente por lá (app ou site da Receita).'
          : 'O Receita Saúde não é obrigatório para a sua profissão (vale só para psicólogo, médico, dentista, fisioterapeuta, fonoaudiólogo e terapeuta ocupacional).',
        'Quem fatura até metade do limite do MEI e não tem CNPJ é nanoempreendedor na reforma tributária e não paga IBS/CBS.',
        'A prefeitura da sua cidade pode pedir cadastro de autônomo para o ISS. Confirme lá.'
      ];
    case 'mei':
      return [
        'Cliente empresa (CNPJ): nota fiscal de serviço sempre, pelo Emissor Nacional.',
        'Cliente pessoa física: dispensado até 31/12/2026. A partir de 01/01/2027 a nota passa a ser exigida, podendo ser uma por mês juntando os clientes.',
        'Atenção: a maioria das terapias não está na lista de ocupações do MEI. Confira se a sua está.'
      ];
    case 'simples':
      return [
        'Nota fiscal em todo atendimento, para pessoa física ou empresa, pelo Emissor Nacional (obrigatório desde 01/11/2026).',
        'O imposto no Simples depende do Fator R (folha e pró-labore sobre o faturamento). Quem calcula é o seu contador.'
      ];
    default:
      return ['Escolha abaixo como você trabalha hoje. É opcional, serve só para a Despertaweb mostrar o que vale no seu caso.'];
  }
}
