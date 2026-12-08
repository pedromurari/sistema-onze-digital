import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import Consent from "@/components/Consent";
import { IdmFooter, IdmHeader } from "@/components/IdmChrome";
import { headScript, TRACKING_ON } from "@/lib/track";

// Mesmas fontes do site institucional (design-system.css do apps/membros).
// Os nomes de variável antigos foram mantidos para não mexer em todo componente.
const fraunces = Fraunces({ subsets: ["latin"], weight: ["400", "600", "700"], style: ["normal", "italic"], variable: "--font-cormorant" });
const inter = Inter({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  metadataBase: new URL("https://www.idmpsi.com.br"),
  title: "Mapa do Ano Pessoal 2027 · Instituto Despertamente",
  description:
    "As metas de janeiro somem em março porque você planeja no calendário errado. Calcule grátis o seu Ano Pessoal 2027 pelo método NPS do Instituto Despertamente.",
  alternates: { canonical: "/mapa-2027" },
  icons: { icon: "/mapa-2027/idm/despertamente-simbolo-branco.png" },
  openGraph: {
    title: "Seu 2027 não começa no Réveillon · Instituto Despertamente",
    description: "Calcule grátis o seu Ano Pessoal 2027, o seu melhor mês e a sua cor da virada.",
    images: ["/mapa-2027/idm/rodrygo-seu-ano-2027.jpg"],
    locale: "pt_BR",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${fraunces.variable} ${inter.variable}`}>
      <head>{TRACKING_ON && <script dangerouslySetInnerHTML={{ __html: headScript() }} />}</head>
      <body className="min-h-dvh">
        <IdmHeader />
        {children}
        <IdmFooter />
        <Consent />
      </body>
    </html>
  );
}
