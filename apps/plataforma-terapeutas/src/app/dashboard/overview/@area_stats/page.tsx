import { AreaGraph } from '@/features/overview/components/area-graph';
import { carregarResumo } from '@/features/overview/dados';

export default async function AreaStats() {
  const resumo = await carregarResumo();
  return <AreaGraph dados={resumo?.faturamento} />;
}
