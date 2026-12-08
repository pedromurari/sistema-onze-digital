import { Suspense } from "react";
import PlannerView from "@/components/PlannerView";

export const metadata = { title: "Seu Planner 2027", robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense><PlannerView /></Suspense>;
}
