import type { Metadata } from 'next';
import { PrimeiroAcesso } from '@/features/primeiro-acesso/primeiro-acesso';

export const metadata: Metadata = { title: 'Primeiro acesso', robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <PrimeiroAcesso token={token} />;
}
