import { Suspense } from "react";
import Checkout from "@/components/Checkout";

export const metadata = { title: "Checkout · Mapa 2027 · Instituto Despertamente", robots: { index: false, follow: false } };

export default function CheckoutPage() {
  return (
    <Suspense>
      <Checkout />
    </Suspense>
  );
}
