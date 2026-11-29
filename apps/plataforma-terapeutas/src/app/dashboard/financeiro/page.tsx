import { ModuloEmBreve } from '@/components/modulo-em-breve';

export const metadata = { title: 'Financeiro' };

export default function Page() {
  return <ModuloEmBreve titulo='Financeiro' descricao='Quanto entrou, quanto está em aberto e o checkout próprio para cobrar por Pix ou cartão.' icone='financeiro' />;
}
