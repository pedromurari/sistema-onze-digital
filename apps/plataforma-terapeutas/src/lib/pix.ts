// Pix Copia e Cola (BR Code estático, padrão EMV do Banco Central).
// Gera o código com chave, valor, nome e cidade do recebedor. O dinheiro vai
// direto para a conta dona da chave.

export type TipoChave = 'cpf' | 'cnpj' | 'email' | 'telefone' | 'aleatoria';

export const TIPOS_CHAVE: Record<TipoChave, string> = {
  cpf: 'CPF',
  cnpj: 'CNPJ',
  email: 'E-mail',
  telefone: 'Celular',
  aleatoria: 'Chave aleatória'
};

/** Deixa a chave no formato que o Pix espera. */
export function normalizarChave(tipo: TipoChave, chave: string) {
  const c = chave.trim();
  if (tipo === 'cpf' || tipo === 'cnpj') return c.replace(/\D/g, '');
  if (tipo === 'email') return c.toLowerCase();
  if (tipo === 'telefone') {
    const d = c.replace(/\D/g, '');
    return d.startsWith('55') && d.length >= 12 ? `+${d}` : `+55${d}`;
  }
  return c.toLowerCase();
}

export function validarChave(tipo: TipoChave, chave: string): string | null {
  const c = normalizarChave(tipo, chave);
  if (tipo === 'cpf' && c.length !== 11) return 'CPF precisa ter 11 números.';
  if (tipo === 'cnpj' && c.length !== 14) return 'CNPJ precisa ter 14 números.';
  if (tipo === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c)) return 'E-mail inválido.';
  if (tipo === 'telefone' && !/^\+55\d{10,11}$/.test(c)) return 'Celular com DDD, por exemplo (11) 99999-9999.';
  if (tipo === 'aleatoria' && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(c)) return 'Chave aleatória inválida.';
  return null;
}

/** Sem acento e só caracteres aceitos pelo padrão. */
export function textoPix(texto: string, max: number) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, max);
}

function campo(id: string, valor: string) {
  return `${id}${String(valor.length).padStart(2, '0')}${valor}`;
}

function crc16(texto: string) {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function gerarPixCopiaECola({
  chave,
  nome,
  cidade,
  valor,
  identificador
}: {
  chave: string;
  nome: string;
  cidade: string;
  valor?: number;
  identificador?: string;
}) {
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', chave);
  const txid = (identificador ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  let codigo =
    campo('00', '01') +
    campo('26', conta) +
    campo('52', '0000') +
    campo('53', '986') +
    (valor && valor > 0 ? campo('54', valor.toFixed(2)) : '') +
    campo('58', 'BR') +
    campo('59', textoPix(nome, 25) || 'RECEBEDOR') +
    campo('60', textoPix(cidade, 15) || 'BRASIL') +
    campo('62', campo('05', txid));
  codigo += '6304';
  return codigo + crc16(codigo);
}
