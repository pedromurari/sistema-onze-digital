import { Suspense } from "react";
import UpsellOffer from "@/components/UpsellOffer";
import { UPSELLS } from "@/lib/upsells";

export const metadata = { title: UPSELLS["prosperidad"].title, robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense><UpsellOffer u={UPSELLS["prosperidad"]} k="prosperidad" /></Suspense>;
}
