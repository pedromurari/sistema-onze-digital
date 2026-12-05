import { Recibo } from '@/features/fiscal/recibo';

export const metadata = { title: 'Recibo' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Recibo id={id} />;
}
