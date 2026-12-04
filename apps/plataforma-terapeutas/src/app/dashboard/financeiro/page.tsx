import { ModuloEmBreve } from '@/components/modulo-em-breve';

export const metadata = { title: 'Financeiro' };

export default function Page() {
  return (
    <ModuloEmBreve
      artigo='pagamentos'
      titulo='Financeiro'
      descricao='Tudo o que entrou e o que está em aberto, de todos os clientes, numa tela só.'
      icone='financeiro'
      itens={[
        'Recebido e a receber por mês',
        'Quem está em aberto, com o link de cobrança à mão',
        'Pacotes de sessões e saldo de cada cliente',
        'Exportar para o contador'
      ]}
      enquanto={{ texto: 'Registre os pagamentos na ficha de cada cliente. Os números já aparecem no Início.', href: '/dashboard/clientes', rotulo: 'Ir para Clientes' }}
    />
  );
}
