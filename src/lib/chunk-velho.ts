// Depois de cada deploy os arquivos das telas ganham nome novo. Quem estava
// com o sistema aberto antes ainda pede o nome antigo ao trocar de tela, a
// Vercel devolve o index.html no lugar e o import quebra ("Algo deu errado",
// 04/12/2026). Nesse caso basta recarregar a página uma vez para pegar a
// versão nova. A trava de 30s evita loop se o erro for outro.
const CHAVE = 'chunk-velho-recarregou-em';

export function ehChunkVelho(erro: unknown): boolean {
  const msg = String((erro as { message?: string })?.message ?? erro ?? '');
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Failed to fetch module|is not a valid JavaScript MIME type/i.test(msg);
}

export function recarregarUmaVez(): boolean {
  try {
    const ultimo = Number(sessionStorage.getItem(CHAVE) || 0);
    if (Date.now() - ultimo < 30_000) return false;
    sessionStorage.setItem(CHAVE, String(Date.now()));
  } catch {
    // sem sessionStorage: recarrega mesmo assim
  }
  window.location.reload();
  return true;
}

export function instalarRecargaDeChunkVelho() {
  window.addEventListener('vite:preloadError', (evento) => {
    if (recarregarUmaVez()) evento.preventDefault();
  });
}
