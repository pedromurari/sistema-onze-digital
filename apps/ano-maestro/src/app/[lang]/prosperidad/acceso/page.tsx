import { Suspense } from "react";
import ChargeNotice from "@/components/ChargeNotice";
import ProsperidadView from "@/components/ProsperidadView";

export const generateStaticParams = () => [{ lang: "es" }];
export const dynamicParams = false;
export const metadata = { title: "Tu Mapa de Prosperidad 2027", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <>
      <ChargeNotice />
      <Suspense><ProsperidadView full={true} /></Suspense>
    </>
  );
}
