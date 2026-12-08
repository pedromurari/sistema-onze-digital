import { Suspense } from "react";
import DeliveryView from "@/components/DeliveryView";

export const metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense><DeliveryView kind="mapa-de-vida-esencial" /></Suspense>;
}
