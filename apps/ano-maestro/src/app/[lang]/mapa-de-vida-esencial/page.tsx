import UpsellOffer from "@/components/UpsellOffer";
import { UPSELLS } from "@/lib/upsells";

export const generateStaticParams = () => [{ lang: "es" }];
export const dynamicParams = false;
export const metadata = { title: UPSELLS["mapa-de-vida-esencial"].title, robots: { index: false, follow: false } };

export default function Page() {
  return <UpsellOffer u={UPSELLS["mapa-de-vida-esencial"]} />;
}
