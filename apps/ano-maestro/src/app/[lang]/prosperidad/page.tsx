import UpsellOffer from "@/components/UpsellOffer";
import { UPSELLS } from "@/lib/upsells";

export const generateStaticParams = () => [{ lang: "es" }];
export const dynamicParams = false;
export const metadata = { title: UPSELLS["prosperidad"].title, robots: { index: false, follow: false } };

export default function Page() {
  return <UpsellOffer u={UPSELLS["prosperidad"]} />;
}
