import { Suspense } from "react";
import UpsellOffer from "@/components/UpsellOffer";
import { UPSELLS } from "@/lib/upsells";

export const metadata = { title: UPSELLS["pareja"].title, robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense><UpsellOffer u={UPSELLS["pareja"]} k="pareja" /></Suspense>;
}
