import { ModuloEmBreve } from '@/components/modulo-em-breve';

export const metadata = { title: 'Clientes' };

export default function Page() {
  return <ModuloEmBreve titulo='Clientes' descricao='Ficha completa de cada cliente: histórico de sessões, pagamentos, documentos e anotações.' icone='clientes' />;
}
