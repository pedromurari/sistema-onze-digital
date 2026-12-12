export type Unidade = 'numero' | 'dinheiro' | 'porcento' | 'texto';

export function formatar(valor: number | null, unidade: Unidade): string {
  if (valor === null || valor === undefined) return '—';
  if (unidade === 'dinheiro')
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  if (unidade === 'porcento') return `${valor.toLocaleString('pt-BR')}%`;
  return valor.toLocaleString('pt-BR');
}

/** Converte um timestamp do banco para a hora de Brasília, sempre. */
export function horaBrasilia(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}
