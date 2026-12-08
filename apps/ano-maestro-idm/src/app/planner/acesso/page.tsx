import { Suspense } from "react";
import Guard from "@/components/Guard";
import PlannerView from "@/components/PlannerView";

export const metadata = { title: "Seu Planner 2027", robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense><Guard precisa={["planner"]}><PlannerView /></Guard></Suspense>;
}
