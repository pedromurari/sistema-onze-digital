import { Suspense } from "react";
import Panel from "@/components/Panel";

export const metadata = { robots: { index: false, follow: false } };

export default function MapPage() {
  return (
    <Suspense>
      <Panel />
    </Suspense>
  );
}
