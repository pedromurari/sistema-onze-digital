# Assinaturas: Despertaweb + Sociedade IDM (checkout próprio na EFI)

Decidido com o Pedro em 01/12/2026:

- Checkout próprio do IDM, gateway **EFI** (credenciais já existem no CRM,
  produção e homologação). SyncPay fica como reserva.
- Formas de pagamento: **Pix, boleto, cartão recorrente e Pix Automático**.
- **Carência de 5 dias**: venceu e não pagou, o acesso cai no 6º dia sozinho.
- Registros de assinatura e pagamento ficam **no CRM do IDM** (financeiro
  unificado). A Despertaweb e a área de membros só recebem "liberado até tal dia".

## Produtos

| Produto | Preço | Cobrança | Libera |
|---|---|---|---|
| Despertaweb mensal | R$ 49,90/mês | recorrente | plataforma |
| Despertaweb anual | 12x R$ 39,90 | cartão parcelado (ou Pix/boleto à vista R$ 478,80) | plataforma por 12 meses |
| Sociedade IDM | R$ 150/mês | recorrente | área de membros da Sociedade + plataforma + Divã (após aprovação) |

## Como funciona

1. **CRM**: tabelas `assinaturas` (quem, produto, forma, status, `acesso_ate`)
   e `assinatura_faturas` (cada mês: valor, vencimento, Pix/boleto/cartão da
   EFI, status). RLS por `tem_permissao`, grant para authenticated, escrita só
   por edge function.
2. **Checkout** público (página nossa, motor da EFI): escolhe o plano, nome,
   e-mail, CPF, WhatsApp, forma de pagamento. Cartão é tokenizado no navegador
   pela biblioteca da EFI (o número do cartão nunca passa pelo nosso servidor).
3. **Webhook da EFI** dá baixa na fatura e empurra `acesso_ate` = fim do
   período pago + 5 dias para:
   - Despertaweb: plano e data de acesso do terapeuta (pelo e-mail);
   - Área de membros: matrícula do produto `sociedade-idm` com `expires_at`
     (o mesmo mecanismo que a Mentoria NPS já usa).
4. **Rotina diária**: 5 dias antes do vencimento gera a fatura do mês seguinte
   (Pix/boleto) e avisa por WhatsApp e e-mail; cartão e Pix Automático a EFI
   cobra sozinha. Passou de `acesso_ate`, o acesso cai sem ninguém mexer.
5. **Despertaweb, menu Sociedade IDM**: quem não é sócio vê a oferta com o
   botão de assinar; quem é sócio vê o atalho para a área de membros.
6. **Área de membros**: produto `sociedade-idm` (assinatura) com módulos
   prontos para receber aulas, gravações e materiais.

## Ordem

- **Fase A**: tabelas no CRM, produto Sociedade na área de membros, checkout
  com Pix e boleto, webhook liberando acesso, menu Sociedade na Despertaweb.
  Testado primeiro na homologação da EFI.
- **Fase B**: rotina diária (fatura do mês, avisos, queda de acesso).
- **Fase C**: cartão recorrente (assinatura da EFI) e anual em 12x.
- **Fase D**: Pix Automático (autorização no app do banco do cliente).

## Andamento

- 02/12/2026 Fase A pronta: tabelas no CRM, checkout Pix/boleto na Efí, baixa automática, produto Sociedade na área de membros, menu Sociedade na Despertaweb. Testado na homologação.
- 03/12/2026 Fase B pronta: `assinatura-rotina` às 10h (renovação 5 dias antes, lembrete no vencimento, inadimplência). Avisos pelo Financeiro IDM, desligados em `assinatura_config.avisos_ativos` até a produção.
- 03/12/2026 Fase C: cartão pelo **Mercado Pago** (decisão do Pedro: o cartão da Efí nunca foi usado; o MP já cobra formações e workshops). Mensal = assinatura do MP (preapproval), anual = pagamento único em até 12x. Formulário (Brick) carrega no checkout; cobrança real no cartão ainda não testada.
- Falta: ligar produção (ASSINATURA_EFI_AMBIENTE=producao + avisos_ativos) e Pix Automático (Fase D).

