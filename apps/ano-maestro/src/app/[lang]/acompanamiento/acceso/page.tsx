import { Suspense } from "react";
import ChargeNotice from "@/components/ChargeNotice";
import WhatsAppAccess from "@/components/WhatsAppAccess";

export const generateStaticParams = () => [{ lang: "es" }];
export const dynamicParams = false;
export const metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return (
    <>
      <ChargeNotice />
      <Suspense><WhatsAppAccess kind="acompanamiento" /></Suspense>
    </>
  );
}
