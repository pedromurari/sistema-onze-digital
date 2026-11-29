import { Suspense } from 'react';
import { FormularioAcesso } from '@/features/acesso/formulario-acesso';

export const metadata = { title: 'Entrar' };

export default function Page() {
  return (
    <Suspense>
      <FormularioAcesso modo='entrar' />
    </Suspense>
  );
}
