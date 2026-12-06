import { Suspense } from "react";
import MapView from "@/components/MapView";
import type { Lang } from "@/lib/copy";

export const generateStaticParams = () => [{ lang: "es" }];
export const dynamicParams = false;
export const metadata = { robots: { index: false, follow: false } };

export default async function MapPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return (
    <Suspense>
      <MapView lang={lang as Lang} />
    </Suspense>
  );
}
