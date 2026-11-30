import { RecentSales } from '@/features/overview/components/recent-sales';
import { carregarResumo } from '@/features/overview/dados';

export default async function Sales() {
  const resumo = await carregarResumo();
  return <RecentSales sessoes={resumo?.hojeSessoes} />;
}
