/** Aviso de cobrança nas páginas de agradecimento (renderizado no HTML estático). */
export default function ChargeNotice() {
  return (
    <p lang="pt-BR" className="mx-auto max-w-xl px-5 pt-6 text-center text-xs text-muted">
      Pagamento processado com segurança: Pix via Efí e cartão via Mercado Pago.
      <br />
      Pagamento único, sem assinatura.
    </p>
  );
}
