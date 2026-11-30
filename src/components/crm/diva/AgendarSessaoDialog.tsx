import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { CheckCircle2 } from 'lucide-react';

function hhmm(v: string) { return v.slice(0, 5); }
function dataBR(iso: string) {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}
function hoje(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}
function somarUmaHora(hhmmStr: string): string {
  const [h, m] = hhmmStr.split(':').map(Number);
  const total = Math.min(h + 1, 23);
  return `${String(total).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

async function avisarTerapetaAgendamento(
  terapeuta: { nome: string; whatsapp: string | null },
  cliente: { nome: string; whatsapp: string | null },
  slots: Array<{ data: string; horario_inicio: string }>,
): Promise<void> {
  if (!terapeuta.whatsapp || slots.length === 0) return;
  const primeiroNome = terapeuta.nome.split(' ')[0];
  const linhasSlots = slots
    .slice().sort((a, b) => (a.data + a.horario_inicio).localeCompare(b.data + b.horario_inicio))
    .map((s) => `🗓️ ${dataBR(s.data)} às ${hhmm(s.horario_inicio)}`)
    .join('\n');
  const mensagem = `Oi, ${primeiroNome}! Atualizei sua agenda do Divã IDM 💙\n\n` +
    `👤 Cliente: ${cliente.nome}\n` +
    `📱 WhatsApp: ${cliente.whatsapp ?? 'não informado'}\n\n` +
    `${linhasSlots}\n\n` +
    `Já está certinho no seu painel (aba "Minhas sessões").`;

  try {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
    await fetch(`${supabaseUrl}/functions/v1/wpp-enviar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` },
      body: JSON.stringify({ numero: terapeuta.whatsapp, mensagem, instance_name: 'Divã IDM' }),
    });
  } catch {
    // Falha no aviso não deve travar o agendamento -- já salvou no banco,
    // o aviso é um extra pra terapeuta ficar sabendo mais rápido.
  }
}

interface SlotLivre { id: string; data: string; horario_inicio: string; horario_fim: string; }
interface VendaPendente { id: string; cliente_nome: string; cliente_whatsapp: string | null; pendente: number; }
interface Terapeuta { nome: string; whatsapp: string | null; }

// Popup de agendamento do Divã -- usado nos dois sentidos:
// "porVenda" (aba Sessões: já sei a venda, escolho entre os horários livres
// que a própria terapeuta cadastrou) e "porSlot" (aba Agenda: já sei o
// horário livre, escolho qual venda pendente daquela terapeuta vai usá-lo).
// Nos dois casos, ao confirmar, a terapeuta recebe um WhatsApp avisando
// data/horário + dados do cliente -- não só a venda em si, mas o agendamento.
type Props =
  | {
      mode: 'porVenda';
      open: boolean;
      onOpenChange: (open: boolean) => void;
      venda: { id: string; terapeuta_id: string; cliente_nome: string; cliente_whatsapp: string | null; pendente: number };
      terapeuta: Terapeuta;
      onConfirmado: () => void;
    }
  | {
      mode: 'porSlot';
      open: boolean;
      onOpenChange: (open: boolean) => void;
      slot: { id: string; data: string; horario_inicio: string; horario_fim: string };
      vendasPendentes: VendaPendente[];
      terapeuta: Terapeuta;
      onConfirmado: () => void;
    };

export function AgendarSessaoDialog(props: Props) {
  const { open, onOpenChange, onConfirmado } = props;
  const [slotsLivres, setSlotsLivres] = useState<SlotLivre[]>([]);
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [vendaEscolhida, setVendaEscolhida] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  // "Já aconteceu" -- pra sessão que rolou de verdade (às vezes combinada
  // direto com a terapeuta, fora do que ela cadastrou como livre) mas não
  // tem horário livre batendo pra Camila escolher. Em vez de ficar pendente
  // pra sempre, registra a data que já aconteceu direto.
  const [dataRealizada, setDataRealizada] = useState('');
  const [horarioRealizada, setHorarioRealizada] = useState('09:00');
  const [marcandoRealizada, setMarcandoRealizada] = useState(false);

  useEffect(() => {
    if (!open) { setSelecionados([]); setVendaEscolhida(''); setDataRealizada(''); setHorarioRealizada('09:00'); return; }
    if (props.mode !== 'porVenda') return;
    setCarregando(true);
    void supabase.from('diva_disponibilidade_dias' as never)
      .select('id,data,horario_inicio,horario_fim')
      .eq('terapeuta_id', props.venda.terapeuta_id)
      .eq('status', 'livre')
      .gte('data', hoje())
      .order('data').order('horario_inicio')
      .then(({ data }) => { setSlotsLivres((data as SlotLivre[]) ?? []); setCarregando(false); });
  }, [open, props.mode, props.mode === 'porVenda' ? props.venda.terapeuta_id : null]);

  const alternarSlot = (id: string) => {
    if (props.mode !== 'porVenda') return;
    setSelecionados(sel => {
      if (sel.includes(id)) return sel.filter(s => s !== id);
      if (sel.length >= props.venda.pendente) {
        toast.error(`Você só pode marcar ${props.venda.pendente} horário${props.venda.pendente > 1 ? 's' : ''} pra essa venda.`);
        return sel;
      }
      return [...sel, id];
    });
  };

  const confirmar = async () => {
    if (salvando) return;
    setSalvando(true);
    if (props.mode === 'porVenda') {
      if (selecionados.length === 0) { setSalvando(false); return; }
      const slotsEscolhidos = slotsLivres.filter(s => selecionados.includes(s.id));
      const { error } = await supabase.from('diva_disponibilidade_dias' as never)
        .update({ status: 'ocupado', sessao_id: props.venda.id } as never)
        .in('id', selecionados);
      setSalvando(false);
      if (error) { toast.error('Não foi possível agendar: ' + error.message); return; }
      toast.success('Sessão agendada.');
      onOpenChange(false);
      onConfirmado();
      void avisarTerapetaAgendamento(
        props.terapeuta,
        { nome: props.venda.cliente_nome, whatsapp: props.venda.cliente_whatsapp },
        slotsEscolhidos,
      );
    } else {
      if (!vendaEscolhida) { setSalvando(false); return; }
      const venda = props.vendasPendentes.find(v => v.id === vendaEscolhida);
      const { error } = await supabase.from('diva_disponibilidade_dias' as never)
        .update({ status: 'ocupado', sessao_id: vendaEscolhida } as never)
        .eq('id', props.slot.id);
      setSalvando(false);
      if (error) { toast.error('Não foi possível agendar: ' + error.message); return; }
      toast.success('Sessão agendada.');
      onOpenChange(false);
      onConfirmado();
      if (venda) {
        void avisarTerapetaAgendamento(
          props.terapeuta,
          { nome: venda.cliente_nome, whatsapp: venda.cliente_whatsapp },
          [{ data: props.slot.data, horario_inicio: props.slot.horario_inicio }],
        );
      }
    }
  };

  const marcarRealizada = async () => {
    if (props.mode !== 'porVenda' || !dataRealizada || marcandoRealizada) return;
    setMarcandoRealizada(true);
    const horarioFim = somarUmaHora(horarioRealizada);
    const { error } = await supabase.from('diva_disponibilidade_dias' as never).insert({
      terapeuta_id: props.venda.terapeuta_id,
      data: dataRealizada,
      horario_inicio: horarioRealizada,
      horario_fim: horarioFim,
      status: 'ocupado',
      sessao_id: props.venda.id,
    } as never);
    setMarcandoRealizada(false);
    if (error) { toast.error('Não foi possível marcar: ' + error.message); return; }
    toast.success('Sessão marcada como realizada.');
    onOpenChange(false);
    onConfirmado();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        {props.mode === 'porVenda' ? (
          <>
            <DialogHeader>
              <DialogTitle>Agendar sessão — {props.venda.cliente_nome}</DialogTitle>
              <DialogDescription>
                Escolha {props.venda.pendente === 1 ? 'o horário' : `até ${props.venda.pendente} horários`} nos livres que a
                terapeuta já cadastrou. Selecionados: {selecionados.length}/{props.venda.pendente}.
              </DialogDescription>
            </DialogHeader>
            {carregando ? (
              <p className="text-sm text-muted-foreground">Carregando horários...</p>
            ) : slotsLivres.length === 0 ? (
              <p className="text-sm text-muted-foreground">Essa terapeuta não tem horário livre cadastrado. Avisa ela pra preencher a agenda dela no painel.</p>
            ) : (
              <div className="max-h-80 space-y-1.5 overflow-y-auto">
                {slotsLivres.map(s => (
                  <label key={s.id} className="flex items-center gap-2 rounded-lg border border-border/60 px-3 py-2 text-sm cursor-pointer hover:bg-muted/50">
                    <Checkbox checked={selecionados.includes(s.id)} onCheckedChange={() => alternarSlot(s.id)} />
                    <span className="font-medium">{dataBR(s.data)}</span>
                    <span className="text-muted-foreground tabular-nums">{hhmm(s.horario_inicio)} – {hhmm(s.horario_fim)}</span>
                  </label>
                ))}
              </div>
            )}

            <div className="rounded-lg border border-dashed border-border/70 p-3 space-y-2">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" /> Já aconteceu e não tem horário livre batendo?
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Input type="date" value={dataRealizada} onChange={e => setDataRealizada(e.target.value)} className="h-9 w-auto" />
                <Input type="time" value={horarioRealizada} onChange={e => setHorarioRealizada(e.target.value)} className="h-9 w-auto" />
                <Button size="sm" variant="secondary" onClick={() => void marcarRealizada()} disabled={!dataRealizada || marcandoRealizada}>
                  {marcandoRealizada ? 'Marcando...' : 'Marcar como realizada'}
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">Registra 1 sessão dessa venda como feita nessa data, mesmo sem a terapeuta ter esse horário cadastrado como livre.</p>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button onClick={() => void confirmar()} disabled={salvando || selecionados.length === 0}>
                {salvando ? 'Agendando...' : `Confirmar (${selecionados.length})`}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Agendar {dataBR(props.slot.data)} às {hhmm(props.slot.horario_inicio)}</DialogTitle>
              <DialogDescription>Escolha qual venda pendente dessa terapeuta vai usar esse horário.</DialogDescription>
            </DialogHeader>
            {props.vendasPendentes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Essa terapeuta não tem nenhuma venda pendente de agendamento.</p>
            ) : (
              <RadioGroup value={vendaEscolhida} onValueChange={setVendaEscolhida} className="max-h-80 space-y-1.5 overflow-y-auto">
                {props.vendasPendentes.map(v => (
                  <Label key={v.id} htmlFor={`venda-${v.id}`} className="flex items-center gap-2 rounded-lg border border-border/60 px-3 py-2 text-sm cursor-pointer hover:bg-muted/50 font-normal">
                    <RadioGroupItem value={v.id} id={`venda-${v.id}`} />
                    <span className="font-medium">{v.cliente_nome}</span>
                    <span className="text-muted-foreground">— {v.pendente} sessão{v.pendente > 1 ? 'ões' : ''} pendente{v.pendente > 1 ? 's' : ''}</span>
                  </Label>
                ))}
              </RadioGroup>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button onClick={() => void confirmar()} disabled={salvando || !vendaEscolhida}>
                {salvando ? 'Agendando...' : 'Confirmar'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
