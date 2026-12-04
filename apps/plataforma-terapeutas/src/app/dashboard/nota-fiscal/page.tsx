import { ModuloEmBreve } from '@/components/modulo-em-breve';

export const metadata = { title: 'Nota fiscal' };

export default function Page() {
  return (
    <ModuloEmBreve
      artigo='nota-fiscal'
      titulo='Nota fiscal'
      descricao='Pagou, a nota sai. Você conecta o seu emissor uma vez e a nota de serviço é emitida e enviada ao cliente.'
      icone='notaFiscal'
      itens={[
        'Emissão da nota de serviço a cada pagamento',
        'Envio da nota ao cliente por e-mail',
        'Cancelamento e segunda via pelo painel',
        'Ajuda para quem ainda não tem CNPJ'
      ]}
      enquanto={{ texto: 'O CPF do cliente pode ficar salvo na ficha, pronto para quando a nota chegar.', href: '/dashboard/clientes', rotulo: 'Ir para Clientes' }}
    />
  );
}
