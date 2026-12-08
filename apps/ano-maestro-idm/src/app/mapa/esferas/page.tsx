import { Suspense } from "react";
import Guard from "@/components/Guard";
import DeliveryView from "@/components/DeliveryView";

export const metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense><Guard precisa={["p", "mapa-de-vida"]}><DeliveryView kind="bonus" /></Guard></Suspense>;
}
