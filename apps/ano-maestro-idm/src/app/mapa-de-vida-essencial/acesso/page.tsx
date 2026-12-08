import { Suspense } from "react";
import Guard from "@/components/Guard";
import DeliveryView from "@/components/DeliveryView";

export const metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense><Guard precisa={["mapa-de-vida-esencial", "mapa-de-vida", "p"]}><DeliveryView kind="mapa-de-vida-esencial" /></Guard></Suspense>;
}
