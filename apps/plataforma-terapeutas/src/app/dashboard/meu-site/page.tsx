import { ModuloEmBreve } from '@/components/modulo-em-breve';

export const metadata = { title: 'Meu site' };

export default function Page() {
  return (
    <ModuloEmBreve
      artigo='link-da-bio'
      titulo='Meu site'
      descricao='Você responde algumas perguntas sobre o seu trabalho e recebe um site profissional pronto, com o seu endereço.'
      icone='site'
      itens={['Modelos feitos para terapeutas', 'Sua foto, abordagem e formação', 'Botão de WhatsApp e de agendamento', 'Endereço próprio']}
      enquanto={{ texto: 'O seu link da bio já funciona como uma página com os seus contatos.', href: '/dashboard/link-da-bio', rotulo: 'Montar o link da bio' }}
    />
  );
}
