import Link from "next/link";

export default function Imprint() {
  return (
    <p className="mt-4 text-center text-[11px] leading-relaxed text-muted">
      GRUPO DESPERTAMENTE · Av. Paulista 1636, sala 1105, 01310-200 São Paulo, Brasil · Tel. +55 11 97537-9719 · onzedigitalstrategy@gmail.com
      <br />
      <Link href="/privacidade/" className="underline">Política de privacidade e cookies</Link>
    </p>
  );
}
