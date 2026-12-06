import { Suspense } from "react";
import ChargeNotice from "@/components/ChargeNotice";
import ProsperidadView from "@/components/ProsperidadView";

export const generateStaticParams = () => [{ lang: "es" }];
export const dynamicParams = false;
export const metadata = { title: "Tu Número del Dinero 2027", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <>
      <ChargeNotice />
      <Suspense><ProsperidadView full={false} /></Suspense>
    </>
  );
}
