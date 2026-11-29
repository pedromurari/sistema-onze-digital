import { ModuloEmBreve } from '@/components/modulo-em-breve';

export const metadata = { title: 'Agenda' };

export default function Page() {
  return <ModuloEmBreve titulo='Agenda' descricao='Sua semana, o link de agendamento e os lembretes automáticos pelo WhatsApp.' icone='agenda' />;
}
