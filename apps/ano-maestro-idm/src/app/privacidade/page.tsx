import Imprint from "@/components/Imprint";

export const metadata = { title: "Política de privacidade e cookies · Mapa 2027 · Instituto Despertamente" };

const S = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <section className="mt-8"><h2 className="display text-2xl">{t}</h2><div className="mt-2 space-y-2 text-muted">{children}</div></section>
);

export default function Privacy() {
  return (
    <main lang="pt-BR" className="mx-auto max-w-2xl px-5 py-10 leading-relaxed">
      <h1 className="display text-4xl">Política de privacidade e cookies</h1>
      <p className="mt-2 text-sm text-muted">Última atualização: dezembro de 2026</p>
      <S t="Controlador dos dados">
        <p>GRUPO DESPERTAMENTE (Instituto Despertamente), Av. Paulista 1636, sala 1105, 01310-200 São Paulo, Brasil. Contato e encarregado de dados: onzedigitalstrategy@gmail.com.</p>
        <p>Esta política segue a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, LGPD).</p>
      </S>
      <S t="Quais dados tratamos e para quê">
        <p>Na calculadora gratuita pedimos o seu primeiro nome e a sua data de nascimento. Eles são usados só para calcular a sua leitura no seu próprio navegador e não são enviados aos nossos servidores nessa etapa.</p>
        <p>Ao comprar, tratamos nome, e-mail, data de nascimento e o plano escolhido para gerar e entregar o seu Mapa, liberar o seu acesso e prestar suporte. Esses dados ficam armazenados no Supabase, e os e-mails de acesso e de suporte são enviados pelo Resend.</p>
        <p>Os pagamentos são processados pela Efí (Pix) e pelo Mercado Pago (cartão de crédito). Os dados de pagamento, como número do cartão, são tratados diretamente por eles, de acordo com as suas próprias políticas de privacidade; nós recebemos apenas a confirmação do pagamento e o resumo do pedido.</p>
        <p>Não vendemos nem compartilhamos os seus dados com terceiros para outros fins.</p>
      </S>
      <S t="Bases legais (LGPD, art. 7º)">
        <p>Execução de contrato (art. 7º, V) para entregar o que você comprou; cumprimento de obrigação legal (art. 7º, II) para guardar registros fiscais e de consumo; e o seu consentimento (art. 7º, I) para cookies de medição e publicidade, que você pode retirar a qualquer momento.</p>
      </S>
      <S t="Cookies">
        <p>Só com o seu consentimento usamos cookies do Google (Google Ads, medição de conversões) e da Meta (Pixel da Meta) para saber quais anúncios funcionam e mostrar anúncios relevantes. Sem o seu consentimento, o Google funciona em modo de consentimento negado e a Meta não grava cookies.</p>
        <p>A sua escolha fica salva no armazenamento local do seu navegador. Para mudar, apague os dados deste site no navegador e o aviso aparecerá de novo.</p>
        <p>Alguns fornecedores (Google, Meta, Supabase, Resend) podem tratar dados fora do Brasil, com as salvaguardas previstas no art. 33 da LGPD.</p>
      </S>
      <S t="Por quanto tempo guardamos">
        <p>Os dados do pedido são guardados pelo tempo necessário para cumprir obrigações legais e manter o seu acesso ao conteúdo comprado. Os dados da calculadora gratuita não são armazenados nos nossos servidores.</p>
      </S>
      <S t="Seus direitos (LGPD, art. 18)">
        <p>Você pode, a qualquer momento, pedir: confirmação de que tratamos os seus dados; acesso aos dados; correção de dados incompletos, inexatos ou desatualizados; anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em desconformidade; portabilidade; eliminação dos dados tratados com base no consentimento; informação sobre com quem compartilhamos os seus dados; informação sobre a possibilidade de não dar consentimento e as consequências disso; e a revogação do consentimento.</p>
        <p>Basta escrever para onzedigitalstrategy@gmail.com. Você também pode apresentar reclamação à Autoridade Nacional de Proteção de Dados (gov.br/anpd).</p>
      </S>
      <S t="Garantia e direito de arrependimento">
        <p>Você tem 7 dias de garantia incondicional a partir da compra, conforme o art. 49 do Código de Defesa do Consumidor. Para pedir o reembolso, responda o e-mail da compra ou escreva para onzedigitalstrategy@gmail.com e devolvemos 100% do valor pelo mesmo meio de pagamento.</p>
      </S>
      <Imprint />
    </main>
  );
}
