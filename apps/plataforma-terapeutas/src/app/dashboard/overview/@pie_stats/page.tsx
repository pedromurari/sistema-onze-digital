import { PieGraph } from '@/features/overview/components/pie-graph';
import { carregarResumo } from '@/features/overview/dados';

export default async function Stats() {
  const resumo = await carregarResumo();
  return <PieGraph origens={resumo?.origens} />;
}
