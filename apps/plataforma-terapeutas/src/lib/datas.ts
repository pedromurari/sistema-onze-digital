// Datas sempre no horário de Brasília, independente de onde o servidor roda.
export const FUSO = 'America/Sao_Paulo';

export const MESES_CURTOS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

/** 'AAAA-MM-DD' da data em Brasília. */
export function diaSP(d: Date | string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    typeof d === 'string' ? new Date(d) : d
  );
}

/** 'AAAA-MM' da data em Brasília. */
export function mesSP(d: Date | string) {
  return diaSP(d).slice(0, 7);
}

export function horaSP(d: Date | string) {
  return new Date(d).toLocaleTimeString('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' });
}

export function dataSP(d: Date | string, opcoes: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric' }) {
  // data pura ('AAAA-MM-DD') vira meio-dia para não pular de dia no fuso
  const valor = typeof d === 'string' && d.length === 10 ? new Date(`${d}T12:00:00-03:00`) : new Date(d);
  return valor.toLocaleDateString('pt-BR', { timeZone: FUSO, ...opcoes });
}

/** Lista de 'AAAA-MM' terminando no mês atual. */
export function ultimosMeses(qtd: number, base = new Date()) {
  const [ano, mes] = mesSP(base).split('-').map(Number);
  return Array.from({ length: qtd }, (_, i) => {
    const total = ano * 12 + (mes - 1) - (qtd - 1 - i);
    return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
  });
}

export function rotuloMes(chave: string) {
  return MESES_CURTOS[Number(chave.slice(5, 7)) - 1];
}

export function reais(valor: number | null | undefined, centavos = false) {
  return (valor ?? 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: centavos ? 2 : 0,
    maximumFractionDigits: centavos ? 2 : 0
  });
}
