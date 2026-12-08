import { Suspense } from "react";
import UpsellOffer from "@/components/UpsellOffer";
import { UPSELLS } from "@/lib/upsells";

export const metadata = { title: UPSELLS["mapa-de-vida-esencial"].title, robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense><UpsellOffer u={UPSELLS["mapa-de-vida-esencial"]} k="mapa-de-vida-esencial" /></Suspense>;
}
