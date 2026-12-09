import { Suspense } from "react";
import AcessoView from "@/components/AcessoView";

export const metadata = {
  title: "Entrar no meu painel · Mapa 2027 · Instituto Despertamente",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Suspense><AcessoView /></Suspense>;
}
