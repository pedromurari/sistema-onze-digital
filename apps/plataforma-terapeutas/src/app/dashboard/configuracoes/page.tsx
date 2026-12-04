import { ModuloEmBreve } from '@/components/modulo-em-breve';

export const metadata = { title: 'Configurações' };

export default function Page() {
  return (
    <ModuloEmBreve
      artigo='primeiros-passos'
      titulo='Configurações'
      descricao='Seus dados, sua assinatura e as preferências do consultório num lugar só.'
      icone='settings'
      itens={['Editar nome, foto e WhatsApp', 'Ver e trocar o plano', 'Horários de atendimento', 'Exportar todos os seus dados']}
      enquanto={{ texto: 'Para trocar a chave Pix ou conectar o Divã, use Conectores e Agenda.', href: '/dashboard/conectores', rotulo: 'Ir para Conectores' }}
    />
  );
}
