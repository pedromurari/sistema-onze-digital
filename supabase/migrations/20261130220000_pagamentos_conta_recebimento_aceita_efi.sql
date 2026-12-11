-- 30/11/2026: efi-pix-webhook e efi-webhook gravam conta_recebimento='efi' na
-- baixa, mas o check de pagamentos nao conhecia a Efi. O primeiro Pix real
-- (Barbara Assis, parcela 1, 18:46) chegou, a consulta na Efi deu CONCLUIDA e
-- a baixa voltou 400 -- a parcela ficou pendente e a confirmacao nao saiu.
-- (Baixa e confirmacao foram feitas a mao, com conta 'outro' provisoria.)
alter table public.pagamentos drop constraint pagamentos_conta_recebimento_check;
alter table public.pagamentos add constraint pagamentos_conta_recebimento_check
  check (conta_recebimento is null or conta_recebimento = any (array[
    'inter', 'c6', 'mercado_pago', 'asaas', 'voomp', 'syncpay', 'pjbank', 'efi', 'outro'
  ]));

-- Corrige a parcela da Barbara, baixada a mao com conta provisoria.
update public.pagamentos set conta_recebimento = 'efi'
where id = 'f6a84701-af8f-48b2-b61f-b9fadf6fe80d' and conta_recebimento = 'outro';
