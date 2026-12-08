import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import Consent from "@/components/Consent";
import { headScript, TRACKING_ON } from "@/lib/track";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: "Ano Mestre 2027 · Numerologia",
  description: "Calcule grátis o seu Ano Pessoal 2027 e descubra o que o Ano Mestre 11 pede de você. Método NPS, Instituto Despertamente.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${cormorant.variable} ${manrope.variable}`}>
      <head>{TRACKING_ON && <script dangerouslySetInnerHTML={{ __html: headScript() }} />}</head>
      <body className="min-h-dvh">
        {children}
        <Consent />
      </body>
    </html>
  );
}
