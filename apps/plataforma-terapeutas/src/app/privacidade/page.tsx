import type { Metadata } from 'next';
import Link from 'next/link';
import { Documento } from '@/features/legal/documento';

export const metadata: Metadata = { title: 'Política de privacidade' };

// Rascunho de 04/12/2026 escrito a partir do que a plataforma guarda e faz
// de verdade (ver Guardião). Revisar com o jurídico antes de abrir ao público.
export default function Page() {
  return (
    <Documento titulo='Política de privacidade' atualizado='4 de dezembro de 2026'>
      <section>
        <p>
          Esta política explica quais dados a Despertaweb guarda, para quê, onde e por quanto tempo, de acordo com a Lei Geral de Proteção de Dados
          (Lei 13.709/2018). Ela vale para os terapeutas que usam a plataforma e para os clientes que eles cadastram.
        </p>
      </section>

      <section>
        <h2>1. Quem é quem</h2>
        <ul>
          <li>
            <b>Dados do terapeuta</b> (cadastro, assinatura): o Instituto Despertamente (IDM) é o controlador.
          </li>
          <li>
            <b>Dados dos clientes do terapeuta</b> (ficha, sessões, pagamentos, anotações): o terapeuta é o controlador e o IDM atua como operador,
            guardando e processando esses dados só para que a plataforma funcione para o terapeuta.
          </li>
        </ul>
      </section>

      <section>
        <h2>2. Quais dados guardamos</h2>
        <ul>
          <li>Do terapeuta: nome, e-mail, WhatsApp, abordagem, senha (guardada só em formato embaralhado), plano e histórico de pagamento da assinatura.</li>
          <li>Para cobrar a assinatura: CPF, nome e WhatsApp informados no checkout.</li>
          <li>Dos clientes do terapeuta: o que o terapeuta cadastrar, como nome, contato, CPF, data de nascimento, sessões, pagamentos e anotações.</li>
          <li>Chave Pix do terapeuta, se ele conectar o Pix. Nunca pedimos senha de banco nem acesso à conta bancária.</li>
          <li>Registro de acesso: data e hora em que cada ficha de cliente é aberta ou recebe anotação.</li>
          <li>Se o terapeuta conectar o Divã IDM, guardamos um acesso temporário de 30 dias; o PIN do Divã não é guardado.</li>
        </ul>
      </section>

      <section>
        <h2>3. Para que usamos</h2>
        <ul>
          <li>Fazer a plataforma funcionar: mostrar a agenda, as fichas, os pagamentos e os números do painel ao próprio terapeuta.</li>
          <li>Cobrar a assinatura e liberar ou pausar o acesso conforme o pagamento.</li>
          <li>Enviar avisos sobre a assinatura, como cobrança e renovação, pelo WhatsApp ou e-mail.</li>
          <li>Cumprir obrigações legais e fiscais.</li>
        </ul>
        <p>Não vendemos dados e não usamos os dados dos clientes dos terapeutas para publicidade.</p>
      </section>

      <section>
        <h2>4. Com quem os dados são compartilhados</h2>
        <p>Só com os fornecedores necessários para a plataforma funcionar:</p>
        <ul>
          <li>Supabase: banco de dados e login, com servidor em São Paulo.</li>
          <li>Vercel: hospedagem das páginas da plataforma.</li>
          <li>Efí e Mercado Pago: cobrança da assinatura do terapeuta.</li>
        </ul>
        <p>Também podemos compartilhar dados quando a lei ou uma ordem judicial exigir.</p>
      </section>

      <section>
        <h2>5. Como protegemos</h2>
        <ul>
          <li>Cada terapeuta só acessa os próprios dados; a separação é feita no próprio banco de dados.</li>
          <li>Conexão sempre criptografada (HTTPS) e disco do banco criptografado pelo fornecedor.</li>
          <li>Registro de acesso às fichas, que o próprio terapeuta consulta na área Guardião.</li>
          <li>A equipe do IDM não vê nomes, anotações ou pagamentos dos clientes dos terapeutas pela área de administração.</li>
        </ul>
        <p>
          Ainda não temos criptografia própria das anotações, verificação em duas etapas no login nem auditoria externa de segurança. Quando tivermos,
          esta política e o Guardião serão atualizados.
        </p>
      </section>

      <section>
        <h2>6. Por quanto tempo guardamos</h2>
        <p>
          Enquanto a conta estiver ativa. Se o terapeuta encerrar a conta, os dados dele e dos clientes cadastrados são apagados em até 30 dias, exceto
          os registros de pagamento da assinatura, que guardamos pelo prazo exigido pela legislação fiscal.
        </p>
      </section>

      <section>
        <h2>7. Seus direitos</h2>
        <p>
          Pela LGPD, você pode pedir para confirmar se tratamos seus dados, acessá-los, corrigi-los, levá-los para outro serviço, apagá-los ou revogar
          uma autorização. Clientes de terapeutas devem fazer esses pedidos primeiro ao próprio terapeuta, que é o responsável pelos dados deles; o IDM
          ajuda o terapeuta a atender.
        </p>
      </section>

      <section>
        <h2>8. Cookies</h2>
        <p>Usamos apenas os cookies necessários para manter você conectado e lembrar a sua preferência de modo claro ou escuro. Não usamos cookies de publicidade na plataforma.</p>
      </section>

      <section>
        <h2>9. Contato</h2>
        <p>
          Pedidos sobre dados pessoais podem ser enviados ao Instituto Despertamente pelos canais de atendimento informados no site. Veja também os{' '}
          <Link href='/termos' className='underline'>
            Termos de uso
          </Link>
          .
        </p>
      </section>
    </Documento>
  );
}
