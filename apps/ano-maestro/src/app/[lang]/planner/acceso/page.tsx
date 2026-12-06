import { Suspense } from "react";
import ChargeNotice from "@/components/ChargeNotice";
import GiftView from "@/components/GiftView";

export const generateStaticParams = () => [{ lang: "es" }];
export const dynamicParams = false;
export const metadata = { robots: { index: false, follow: false } };

/** 784421 order bump "Regala un Mapa 2027" (ruta histórica /planner/). */
export default function Page() {
  return (
    <>
      <ChargeNotice />
      <Suspense><GiftView /></Suspense>
    </>
  );
}
