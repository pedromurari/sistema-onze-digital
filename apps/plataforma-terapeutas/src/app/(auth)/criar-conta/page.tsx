import { Suspense } from 'react';
import { FormularioAcesso } from '@/features/acesso/formulario-acesso';

export const metadata = { title: 'Criar conta' };

export default function Page() {
  return (
    <Suspense>
      <FormularioAcesso modo='criar' />
    </Suspense>
  );
}
