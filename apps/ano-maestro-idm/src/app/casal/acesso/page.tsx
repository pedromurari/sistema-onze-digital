import { Suspense } from "react";
import Guard from "@/components/Guard";
import DeliveryView from "@/components/DeliveryView";

export const metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense><Guard precisa={["casal", "pareja"]}><DeliveryView kind="pareja" /></Guard></Suspense>;
}
