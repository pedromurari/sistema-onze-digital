import { Suspense } from "react";
import Checkout from "@/components/Checkout";

export const metadata = { title: "Checkout · Mapa do Ano Mestre 2027", robots: { index: false, follow: false } };

export default function CheckoutPage() {
  return (
    <Suspense>
      <Checkout />
    </Suspense>
  );
}
