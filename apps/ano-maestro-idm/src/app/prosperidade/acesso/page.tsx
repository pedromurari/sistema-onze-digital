import { Suspense } from "react";
import Guard from "@/components/Guard";
import ChargeNotice from "@/components/ChargeNotice";
import ProsperidadView from "@/components/ProsperidadView";

export const metadata = { title: "Seu Mapa da Prosperidade 2027", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <>
      <ChargeNotice />
      <Suspense><Guard precisa={["prosperidad"]}><ProsperidadView full={true} /></Guard></Suspense>
    </>
  );
}
