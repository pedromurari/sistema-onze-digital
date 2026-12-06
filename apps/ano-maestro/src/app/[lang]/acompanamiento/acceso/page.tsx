import { Suspense } from "react";
import WhatsAppAccess from "@/components/WhatsAppAccess";

export const generateStaticParams = () => [{ lang: "es" }];
export const dynamicParams = false;
export const metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense><WhatsAppAccess kind="acompanamiento" /></Suspense>;
}
