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
  title: "Año Maestro 2027 · Numerología",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${cormorant.variable} ${manrope.variable}`}>
      <head>{TRACKING_ON && <script dangerouslySetInnerHTML={{ __html: headScript() }} />}</head>
      <body className="min-h-dvh">
        {children}
        <Consent />
      </body>
    </html>
  );
}
