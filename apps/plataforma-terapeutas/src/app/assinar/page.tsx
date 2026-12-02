import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Checkout } from '@/features/assinatura/checkout';

export const metadata: Metadata = { title: 'Assinar', robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <Checkout />
    </Suspense>
  );
}
