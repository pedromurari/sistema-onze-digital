import type { Metadata } from "next";
import { Fraunces, Poppins } from "next/font/google";
import "./globals.css";
import Script from "next/script";
import Consent from "@/components/Consent";
import Rastreio from "@/components/Rastreio";
import { NavbarComecar } from "@/components/NavbarOficial";
import { SiteFooter } from "@/components/SiteFooterOficial";
import ChromeGate from "@/components/ChromeGate";
import { headScript, TRACKING_ON } from "@/lib/track";

// Mesmas fontes do site institucional (Fraunces + Poppins do apps/membros).
// Os nomes de variável antigos foram mantidos para não mexer em todo componente.
const fraunces = Fraunces({ subsets: ["latin"], weight: ["400", "600", "700"], style: ["normal", "italic"], variable: "--font-cormorant" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-manrope" });

export const metadata: Metadata = {
  metadataBase: new URL("https://institutodespertamente.com.br"),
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
    <html lang="pt-BR" className={`${fraunces.variable} ${poppins.variable}`}>
      <head>{TRACKING_ON && <script dangerouslySetInnerHTML={{ __html: headScript() }} />}</head>
      <body className="min-h-dvh">
        <ChromeGate><div className="no-print site-chrome"><NavbarComecar /></div></ChromeGate>
        <div className="site-main pt-[72px] print:pt-0">{children}</div>
        <ChromeGate><div className="no-print site-chrome site-footer-wrap"><SiteFooter /></div></ChromeGate>
        <Consent />
        {/* Dois pixels: o do site do Instituto (o mesmo do apps/membros) e o "PIXEL - Presencial NPA"
            (conta IDM Pelo Brasil), pra rodar a oferta em duas contas. Todo fbq('track') vai pros dois. PageView e demais eventos saem do
            <Rastreio />: navegador + API de Conversões com o mesmo event_id, e gravados no CRM. */}
        <Script id="meta-pixel" strategy="afterInteractive">{`
          !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
          n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
          document,'script','https://connect.facebook.net/en_US/fbevents.js');
          fbq.disablePushState=true; /* o PageView da troca de tela sai do Rastreio, uma vez só */
          fbq('init','1472969447740954');
          fbq('init','1165211125501519');
        `}</Script>
        <Rastreio />
        {/* Microsoft Clarity, mesmo projeto do site ("IDM Site + Checkout"): gravação de sessão e mapa de calor.
            id NÃO pode ser "clarity" (o elemento viraria window.clarity e quebraria o snippet). */}
        <Script id="ms-clarity-tag" strategy="afterInteractive">{`
          (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
          t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
          y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
          })(window, document, "clarity", "script", "zn1fazdtrc");
        `}</Script>
      </body>
    </html>
  );
}
