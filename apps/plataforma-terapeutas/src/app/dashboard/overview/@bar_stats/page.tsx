import { BarGraph } from '@/features/overview/components/bar-graph';
import { carregarResumo } from '@/features/overview/dados';

export default async function BarStats() {
  const resumo = await carregarResumo();
  return <BarGraph dados={resumo?.sessoes6m} />;
}
