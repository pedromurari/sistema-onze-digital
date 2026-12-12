/**
 * Peças compartilhadas entre a planta do escritório e a reunião da sala.
 *
 * Mora fora dos dois componentes porque `Escritorio` abre `Reuniao` e a reunião
 * precisa dos mesmos rótulos e conversões — se os tipos e helpers morassem no
 * Escritorio, a importação viraria um ciclo. O arquivo chama `sala` e não
 * `escritorio` porque o Windows não distingue maiúscula no nome: ao lado de
 * `Escritorio.tsx`, o bundler resolvia `./Escritorio` pra cá e o build quebrava.
 */

export type Frente = {
  id: string;
  slug: string;
  nome: string;
  status: string;
  descricao: string | null;
  cor: string | null;
};

export type Agente = {
  id: string;
  nome: string;
  departamento: string;
  frente_id: string | null;
  mandato: string | null;
  teto_mensal_centavos: number;
  cron: string | null;
  status: string;
  status_detalhe: string | null;
  ultima_execucao: string | null;
  proxima_execucao: string | null;
};

export type Tarefa = {
  id: string;
  agente_id: string | null;
  frente_id: string | null;
  titulo: string;
  detalhe: string | null;
  status: string;
  prioridade: number;
  prazo: string | null;
  criada_em: string;
};

export type Evento = {
  id: number;
  agente_id: string | null;
  tipo: string;
  mensagem: string;
  criado_em: string;
};

/** Cor da bolinha e do rótulo por status — os cinco que o banco aceita. */
export const ROTULO: Record<string, { texto: string; classe: string; bolinha: string }> = {
  trabalhando: {
    texto: 'trabalhando',
    classe: 'bg-emerald-500/15 text-emerald-300',
    bolinha: 'bg-emerald-400',
  },
  dormindo: { texto: 'dormindo', classe: 'bg-slate-500/15 text-slate-400', bolinha: 'bg-slate-500' },
  em_reuniao: { texto: 'em reunião', classe: 'bg-sky-500/15 text-sky-300', bolinha: 'bg-sky-400' },
  parado: { texto: 'parado', classe: 'bg-amber-500/15 text-amber-300', bolinha: 'bg-amber-400' },
  erro: { texto: 'erro', classe: 'bg-rose-500/15 text-rose-300', bolinha: 'bg-rose-400' },
};

export function rotuloDe(status: string) {
  return ROTULO[status] ?? ROTULO.dormindo;
}

/** Traduz o cron pra uma frase, pro painel não exigir ler "0 11 * * *". */
export function quando(cron: string | null): string {
  if (!cron) return 'sem horário (só quando você chamar)';
  const p = cron.trim().split(/\s+/);
  if (p.length !== 5) return cron;
  const [min, hora, , , semana] = p;
  const h = Number(hora);
  const m = Number(min);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return cron;
  // O cron do banco está em UTC; o painel só fala Brasília (UTC-3).
  const hBr = (h - 3 + 24) % 24;
  const relogio = `${String(hBr).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const dias = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  if (semana === '*') return `todo dia às ${relogio}`;
  const d = Number(semana);
  return Number.isFinite(d) ? `toda ${dias[d % 7]} às ${relogio}` : `${relogio} (${semana})`;
}

export function reais(centavos: number): string {
  return (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/**
 * Lê o teto que o CEO digitou em reais e devolve centavos.
 *
 * Ele digita como fala ("1.500,00", "1500", "R$ 900"), então o parse tolera
 * tudo isso em vez de exigir ponto decimal — um teto digitado errado é um
 * agente que não roda ou que roda com dez vezes o limite.
 */
export function paraCentavos(texto: string): number | null {
  const limpo = texto.replace(/[^\d,.-]/g, '').trim();
  if (!limpo) return 0;
  const normal = limpo.includes(',')
    ? limpo.replace(/\./g, '').replace(',', '.')
    : limpo.replace(/\.(?=\d{3}\b)/g, '');
  const n = Number(normal);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

/** Centavos de volta pro campo de texto, no formato que ele vai reconhecer. */
export function paraCampo(centavos: number): string {
  if (!centavos) return '';
  return (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
}
