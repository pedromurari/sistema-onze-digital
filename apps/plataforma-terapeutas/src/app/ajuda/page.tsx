import type { Metadata } from 'next';
import { IndiceAjuda } from '@/features/ajuda/paginas';

export const metadata: Metadata = { title: 'Central de ajuda' };

export default function Page() {
  return <IndiceAjuda />;
}
