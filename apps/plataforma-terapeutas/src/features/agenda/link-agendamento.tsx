'use client';

import { useEffect, useState } from 'react';
import { BotaoAjuda } from '@/components/botao-ajuda';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { IconCopy, IconExternalLink, IconLink, IconPlus, IconTrash } from '@tabler/icons-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { selectClasse } from '@/features/clientes/formulario-cliente';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { criarClienteNavegador } from '@/lib/supabase/client';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

type Config = {
  slug: string;
  ativo: boolean;
  duracao_minutos: number;
  intervalo_minutos: number;
  antecedencia_horas: number;
  janela_dias: number;
  modalidade: 'presencial' | 'online' | 'ambas';
  mensagem: string;
};
type Faixa = { dia_semana: number; inicio: string; fim: string };

function paraSlug(t: string) {
  return t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function LinkAgendamento() {
  const qc = useQueryClient();
  const sb = criarClienteNavegador();
  const [aberto, setAberto] = useState(false);
  const [cfg, setCfg] = useState<Config>({
    slug: '',
    ativo: true,
    duracao_minutos: 50,
    intervalo_minutos: 10,
    antecedencia_horas: 12,
    janela_dias: 30,
    modalidade: 'ambas',
    mensagem: ''
  });
  const [faixas, setFaixas] = useState<Faixa[]>([]);
  const [salvando, setSalvando] = useState(false);

  const atual = useQuery({
    queryKey: ['link-agendamento'],
    enabled: supabaseConfigurado,
    queryFn: async () => {
      const {
        data: { user }
      } = await sb.auth.getUser();
      const [c, h, t] = await Promise.all([
        sb.from('agendamento_config').select('*').maybeSingle(),
        sb.from('horarios_atendimento').select('dia_semana, inicio, fim').order('dia_semana').order('inicio'),
        sb.from('terapeutas').select('nome').eq('id', user!.id).maybeSingle()
      ]);
      return { userId: user!.id, config: c.data as (Config & { terapeuta_id: string }) | null, faixas: (h.data ?? []) as Faixa[], nome: t.data?.nome ?? '' };
    }
  });

  useEffect(() => {
    if (!atual.data || !aberto) return;
    const { config, faixas: f, nome } = atual.data;
    if (config) setCfg({ ...config, mensagem: config.mensagem ?? '' });
    else setCfg((c) => ({ ...c, slug: paraSlug(nome) }));
    setFaixas(
      f.length
        ? f.map((x) => ({ ...x, inicio: x.inicio.slice(0, 5), fim: x.fim.slice(0, 5) }))
        : [1, 2, 3, 4, 5].map((d) => ({ dia_semana: d, inicio: '09:00', fim: '18:00' }))
    );
  }, [atual.data, aberto]);

  const config = atual.data?.config;
  const link = config && typeof window !== 'undefined' ? `${window.location.origin}/agendar/${config.slug}` : '';

  async function salvar() {
    const slug = paraSlug(cfg.slug);
    if (slug.length < 3) return toast.error('O endereço precisa ter pelo menos 3 letras ou números.');
    if (faixas.some((f) => f.fim <= f.inicio)) return toast.error('Em cada faixa, o fim precisa ser depois do início.');
    setSalvando(true);
    const uid = atual.data!.userId;
    const { error } = await sb.from('agendamento_config').upsert({
      terapeuta_id: uid,
      slug,
      ativo: cfg.ativo,
      duracao_minutos: cfg.duracao_minutos,
      intervalo_minutos: cfg.intervalo_minutos,
      antecedencia_horas: cfg.antecedencia_horas,
      janela_dias: cfg.janela_dias,
      modalidade: cfg.modalidade,
      mensagem: cfg.mensagem.trim() || null
    });
    if (error) {
      setSalvando(false);
      return toast.error(error.code === '23505' ? 'Esse endereço já está em uso. Escolha outro.' : 'Não foi possível salvar.');
    }
    await sb.from('horarios_atendimento').delete().eq('terapeuta_id', uid);
    if (faixas.length) {
      const { error: e2 } = await sb.from('horarios_atendimento').insert(faixas.map((f) => ({ ...f, terapeuta_id: uid })));
      if (e2) {
        setSalvando(false);
        return toast.error('Salvou o link, mas não os horários. Tente de novo.');
      }
    }
    setSalvando(false);
    qc.invalidateQueries({ queryKey: ['link-agendamento'] });
    toast.success(cfg.ativo ? 'Link de agendamento ligado.' : 'Configuração salva. O link está desligado.');
    setAberto(false);
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link copiado.');
    } catch {
      toast('Link de agendamento', { description: link, duration: 20000 });
    }
  }

  const muda = <K extends keyof Config>(k: K, v: Config[K]) => setCfg((c) => ({ ...c, [k]: v }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 text-base'>
          <IconLink className='size-4' /> Link de agendamento
          {config?.ativo ? <Badge>Ligado</Badge> : <Badge variant='outline'>Desligado</Badge>}
        </CardTitle>
        <CardDescription>O cliente escolhe o horário e preenche os próprios dados. A ficha e a sessão entram sozinhas aqui.</CardDescription>
      </CardHeader>
      <CardContent className='space-y-2'>
        {config?.ativo && (
          <div className='flex gap-2'>
            <Button size='sm' variant='outline' className='flex-1' onClick={copiar}>
              <IconCopy /> Copiar link
            </Button>
            <Button size='sm' variant='ghost' render={<a href={link} target='_blank' rel='noreferrer' />} nativeButton={false}>
              <IconExternalLink />
            </Button>
          </div>
        )}
        <Button size='sm' className='w-full' variant={config ? 'ghost' : 'default'} onClick={() => setAberto(true)} disabled={!supabaseConfigurado}>
          {config ? 'Ajustar horários' : 'Criar meu link'}
        </Button>
      </CardContent>

      <Sheet open={aberto} onOpenChange={setAberto}>
        <SheetContent className='w-full overflow-y-auto sm:max-w-lg'>
          <SheetHeader>
            <SheetTitle>Link de agendamento</SheetTitle>
            <SheetDescription>Horários de Brasília. Sessões já marcadas ficam fora dos horários livres.</SheetDescription>
            <BotaoAjuda artigo='agenda' rotulo='Como funciona o link' className='w-fit' />
          </SheetHeader>
          <div className='grid gap-5 px-4 pb-4'>
            <label className='flex items-center gap-3 text-sm'>
              <Switch checked={cfg.ativo} onCheckedChange={(v) => muda('ativo', v)} /> Link ligado
            </label>
            <div className='grid gap-1.5'>
              <Label htmlFor='la-slug'>Endereço</Label>
              <div className='flex items-center gap-2'>
                <span className='text-muted-foreground text-sm'>/agendar/</span>
                <Input id='la-slug' value={cfg.slug} onChange={(e) => muda('slug', e.target.value.toLowerCase())} />
              </div>
            </div>
            <div className='grid grid-cols-2 gap-3'>
              <div className='grid gap-1.5'>
                <Label htmlFor='la-dur'>Duração da sessão (min)</Label>
                <Input id='la-dur' type='number' min={15} max={240} step={5} value={cfg.duracao_minutos} onChange={(e) => muda('duracao_minutos', Number(e.target.value))} />
              </div>
              <div className='grid gap-1.5'>
                <Label htmlFor='la-int'>Intervalo entre sessões (min)</Label>
                <Input id='la-int' type='number' min={0} max={120} step={5} value={cfg.intervalo_minutos} onChange={(e) => muda('intervalo_minutos', Number(e.target.value))} />
              </div>
              <div className='grid gap-1.5'>
                <Label htmlFor='la-ant'>Antecedência mínima (horas)</Label>
                <Input id='la-ant' type='number' min={0} max={168} value={cfg.antecedencia_horas} onChange={(e) => muda('antecedencia_horas', Number(e.target.value))} />
              </div>
              <div className='grid gap-1.5'>
                <Label htmlFor='la-jan'>Mostrar até quantos dias</Label>
                <Input id='la-jan' type='number' min={1} max={90} value={cfg.janela_dias} onChange={(e) => muda('janela_dias', Number(e.target.value))} />
              </div>
            </div>
            <div className='grid gap-1.5'>
              <Label htmlFor='la-mod'>Atendimento</Label>
              <select id='la-mod' className={selectClasse} value={cfg.modalidade} onChange={(e) => muda('modalidade', e.target.value as Config['modalidade'])}>
                <option value='ambas'>Presencial e online (o cliente escolhe)</option>
                <option value='presencial'>Só presencial</option>
                <option value='online'>Só online</option>
              </select>
            </div>

            <div className='grid gap-2'>
              <Label>Dias e horários em que você atende</Label>
              {faixas.map((f, i) => (
                <div key={i} className='flex items-center gap-2'>
                  <select
                    className={`${selectClasse} w-32`}
                    value={f.dia_semana}
                    onChange={(e) => setFaixas((l) => l.map((x, j) => (j === i ? { ...x, dia_semana: Number(e.target.value) } : x)))}
                  >
                    {DIAS.map((d, n) => (
                      <option key={d} value={n}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <Input type='time' value={f.inicio} onChange={(e) => setFaixas((l) => l.map((x, j) => (j === i ? { ...x, inicio: e.target.value } : x)))} />
                  <span className='text-muted-foreground text-sm'>às</span>
                  <Input type='time' value={f.fim} onChange={(e) => setFaixas((l) => l.map((x, j) => (j === i ? { ...x, fim: e.target.value } : x)))} />
                  <Button variant='ghost' size='icon-sm' aria-label='Tirar faixa' onClick={() => setFaixas((l) => l.filter((_, j) => j !== i))}>
                    <IconTrash />
                  </Button>
                </div>
              ))}
              <Button variant='outline' size='sm' onClick={() => setFaixas((l) => [...l, { dia_semana: 1, inicio: '09:00', fim: '12:00' }])}>
                <IconPlus /> Adicionar faixa
              </Button>
              <p className='text-muted-foreground text-xs'>Para atender de manhã e à tarde no mesmo dia, adicione duas faixas.</p>
            </div>

            <div className='grid gap-1.5'>
              <Label htmlFor='la-msg'>Recado na página (opcional)</Label>
              <Textarea id='la-msg' maxLength={240} value={cfg.mensagem} onChange={(e) => muda('mensagem', e.target.value)} placeholder='Ex.: Atendo online pelo Google Meet. O link chega pelo WhatsApp.' />
            </div>
          </div>
          <SheetFooter>
            <Button onClick={salvar} disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar'}
            </Button>
            <Button variant='outline' onClick={() => setAberto(false)}>
              Cancelar
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </Card>
  );
}
