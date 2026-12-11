import { Suspense } from "react";
import Guard from "@/components/Guard";
import ChargeNotice from "@/components/ChargeNotice";
import ProsperidadView from "@/components/ProsperidadView";

export const metadata = { title: "Seu Número do Dinheiro 2027", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <>
      <ChargeNotice />
      <Suspense><Guard precisa={["dinero", "prosperidad", "p"]}><ProsperidadView full={false} /></Guard></Suspense>
    </>
  );
}
