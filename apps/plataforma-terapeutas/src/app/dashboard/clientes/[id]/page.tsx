import { FichaCliente } from '@/features/clientes/ficha-cliente';

export const metadata = { title: 'Ficha do cliente' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FichaCliente id={id} />;
}
