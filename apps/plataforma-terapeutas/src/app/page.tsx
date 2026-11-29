import { Landing } from '@/features/site/landing';
import { MARCA } from '@/config/marca';

export const metadata = {
  title: { absolute: `${MARCA.nome} ${MARCA.assinatura} · O consultório inteiro do terapeuta num lugar só` },
  description:
    'Agenda com link de agendamento, cobrança por Pix e cartão, nota fiscal automática, ficha de clientes e site profissional para psicanalistas e terapeutas.'
};

export default function Page() {
  return <Landing />;
}
