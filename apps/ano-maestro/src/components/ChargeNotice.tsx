/** Aviso exigido pela Digistore24 nas páginas de agradecimento (renderizado no HTML estático). */
export default function ChargeNotice() {
  return (
    <p lang="es" className="mx-auto max-w-xl px-5 pt-6 text-center text-xs text-muted">
      La cobranza se realiza a través de Digistore24. En tu extracto aparecerá «Digistore24».
      <br />
      El cobro lo realiza Digistore24.com · The debit will be performed by Digistore24.com
    </p>
  );
}
