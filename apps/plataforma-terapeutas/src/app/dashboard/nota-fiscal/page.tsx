import { ModuloEmBreve } from '@/components/modulo-em-breve';

export const metadata = { title: 'Nota fiscal' };

export default function Page() {
  return <ModuloEmBreve titulo='Nota fiscal' descricao='Emissão automática a cada pagamento, pelo emissor que você conectar.' icone='notaFiscal' />;
}
