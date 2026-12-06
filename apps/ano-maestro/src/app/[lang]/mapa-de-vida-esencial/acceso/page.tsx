import { Suspense } from "react";
import DeliveryView from "@/components/DeliveryView";

export const generateStaticParams = () => [{ lang: "es" }];
export const dynamicParams = false;
export const metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense><DeliveryView kind="mapa-de-vida-esencial" /></Suspense>;
}
