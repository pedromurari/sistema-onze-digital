import type { Metadata } from 'next';
import Link from 'next/link';
import { Documento } from '@/features/legal/documento';

export const metadata: Metadata = { title: 'Termos de uso' };

// Rascunho de 04/12/2026 escrito a partir do que a plataforma faz de verdade.
// Revisar com o jurídico antes de abrir para o público geral.
export default function Page() {
  return (
    <Documento titulo='Termos de uso' atualizado='4 de dezembro de 2026'>
      <section>
        <h2>1. Quem somos e o que é a Despertaweb</h2>
        <p>
          A Despertaweb é uma plataforma on-line de gestão de consultório para terapeutas, oferecida pelo Instituto Despertamente (IDM). Ela reúne
          ficha de clientes, agenda, registro de pagamentos, link de pagamento por Pix, página de link da bio e recursos de segurança. Ao criar uma
          conta, você concorda com estes termos e com a <Link href='/privacidade' className='underline'>Política de privacidade</Link>.
        </p>
      </section>

      <section>
        <h2>2. Sua conta</h2>
        <ul>
          <li>A conta é pessoal. Você é responsável por manter a sua senha em segredo e por tudo o que for feito com o seu acesso.</li>
          <li>Os dados informados no cadastro precisam ser verdadeiros. Você deve ter 18 anos ou mais.</li>
          <li>Se perceber uso indevido da sua conta, avise o IDM o quanto antes.</li>
        </ul>
      </section>

      <section>
        <h2>3. Planos, pagamento e cancelamento</h2>
        <ul>
          <li>Plano mensal: R$ 49,90 por mês. Plano anual: R$ 478,80 (equivale a 12 x R$ 39,90), pago à vista no Pix ou boleto, ou em até 12x no cartão.</li>
          <li>Sociedade IDM: R$ 150 por mês. Inclui a Despertaweb e o acesso à área de membros da Sociedade.</li>
          <li>A cobrança da assinatura é feita pelo IDM por meio da Efí (Pix e boleto) e do Mercado Pago (cartão).</li>
          <li>Se uma mensalidade não for paga, o acesso continua por mais 5 dias depois do vencimento e então é pausado até o pagamento.</li>
          <li>Não há fidelidade: você pode cancelar quando quiser e o acesso vale até o fim do período já pago.</li>
          <li>Os preços podem mudar; avisaremos com antecedência mínima de 30 dias antes de valer para quem já assina.</li>
        </ul>
      </section>

      <section>
        <h2>4. Pagamentos dos seus clientes</h2>
        <p>
          Quando você usa o link de pagamento por Pix, o código é gerado com a sua própria chave Pix e o valor cai diretamente na sua conta. A
          Despertaweb não recebe, não guarda e não repassa esse dinheiro, e não cobra taxa sobre ele. A confirmação desses pagamentos é feita por você
          dentro da plataforma.
        </p>
      </section>

      <section>
        <h2>5. Suas responsabilidades como terapeuta</h2>
        <ul>
          <li>Você é o responsável pelos dados dos seus clientes que cadastra (na linguagem da LGPD, o controlador desses dados).</li>
          <li>Cabe a você ter a autorização dos seus clientes para registrar os dados deles e cumprir as regras de sigilo da sua profissão.</li>
          <li>Você não pode usar a plataforma para atividades ilegais, para enviar conteúdo enganoso ou para acessar dados de outras pessoas.</li>
          <li>O conteúdo das suas anotações, da sua página de link da bio e dos seus atendimentos é de sua responsabilidade.</li>
        </ul>
      </section>

      <section>
        <h2>6. O que o IDM se compromete a fazer</h2>
        <ul>
          <li>Manter a plataforma funcionando com cuidado e corrigir falhas assim que forem identificadas.</li>
          <li>Proteger os dados conforme descrito na Política de privacidade e na área Guardião do painel.</li>
          <li>Não vender e não compartilhar os dados que você e seus clientes registram, a não ser nos casos previstos em lei.</li>
        </ul>
        <p>
          Nenhum sistema está livre de interrupções. A plataforma pode ficar indisponível por manutenção ou por falha de fornecedores; nesses casos,
          trabalharemos para restabelecer o acesso o mais rápido possível.
        </p>
      </section>

      <section>
        <h2>7. Funções em construção</h2>
        <p>
          Algumas funções aparecem no painel como &quot;em breve&quot;, como link de agendamento, lembretes no WhatsApp, nota fiscal e site
          profissional. Elas estão sendo desenvolvidas e serão liberadas aos poucos, sem custo extra para quem já assina. Não há prazo garantido para
          cada uma.
        </p>
      </section>

      <section>
        <h2>8. Encerramento da conta</h2>
        <p>
          Você pode pedir o encerramento da conta a qualquer momento. O IDM pode suspender contas que violem estes termos. Depois do encerramento, os
          dados seguem o que está descrito na Política de privacidade.
        </p>
      </section>

      <section>
        <h2>9. Mudanças nestes termos</h2>
        <p>Quando estes termos mudarem, a data no topo será atualizada e avisaremos pelo painel ou por e-mail se a mudança for relevante.</p>
      </section>

      <section>
        <h2>10. Contato</h2>
        <p>Dúvidas sobre estes termos podem ser enviadas ao Instituto Despertamente pelos canais de atendimento informados no site.</p>
      </section>
    </Documento>
  );
}
