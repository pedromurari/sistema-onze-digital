'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import { IconCalendarCheck, IconCheck, IconChevronLeft, IconLock } from '@tabler/icons-react';
import { cn } from '@/lib/utils';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/supabase/config';

export type DadosAgenda = {
  slug: string;
  nome: string;
  foto_url: string | null;
  duracao_minutos: number;
  modalidade: 'presencial' | 'online' | 'ambas';
  mensagem: string | null;
  horarios: string[];
};

const FUSO = 'America/Sao_Paulo';
const diaChave = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date(iso));
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' });
const rotuloDia = (chave: string) =>
  new Date(`${chave}T12:00:00-03:00`).toLocaleDateString('pt-BR', { timeZone: FUSO, weekday: 'short', day: '2-digit', month: 'short' });
const dataLonga = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { timeZone: FUSO, weekday: 'long', day: '2-digit', month: 'long' });

function mascaraZap(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

const campo =
  'mt-1.5 w-full rounded-xl border border-[#E1DACE] bg-white px-4 py-3 text-[#101B2D] outline-none transition focus:border-[#2F4A6D] focus:ring-4 focus:ring-[#2F4A6D]/15';

export function Agendar({ dados }: { dados: DadosAgenda }) {
  const porDia = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const h of dados.horarios) {
      const k = diaChave(h);
      m.set(k, [...(m.get(k) ?? []), h]);
    }
    return m;
  }, [dados.horarios]);
  const dias = [...porDia.keys()];
  const [dia, setDia] = useState(dias[0] ?? '');
  const [horario, setHorario] = useState('');
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [modalidade, setModalidade] = useState<'presencial' | 'online'>(dados.modalidade === 'online' ? 'online' : 'presencial');
  const [observacao, setObservacao] = useState('');
  const [autorizo, setAutorizo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [feito, setFeito] = useState(false);

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    if (!horario) return setErro('Escolha um horário.');
    if (!autorizo) return setErro('Marque a autorização de uso dos dados para agendar.');
    setEnviando(true);
    const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const { data, error } = await sb.rpc('agendar_pelo_link', {
      p_slug: dados.slug,
      p_inicio: horario,
      p_nome: nome,
      p_whatsapp: whatsapp,
      p_email: email,
      p_modalidade: modalidade,
      p_consentimento: autorizo,
      p_observacao: observacao || null
    });
    setEnviando(false);
    const r = Array.isArray(data) ? data[0] : null;
    if (error || !r) return setErro('Não foi possível agendar agora. Tente de novo em instantes.');
    if (!r.ok) {
      setErro(r.mensagem);
      if (String(r.mensagem).includes('ocupado')) setHorario('');
      return;
    }
    setFeito(true);
  }

  return (
    <div className='min-h-dvh bg-[#FBF7F2] text-[#101B2D]'>
      <header className='bg-[linear-gradient(170deg,#101B2D_0%,#1F3352_70%,#2F4A6D_100%)] px-5 pt-10 pb-16 text-center text-[#FBF7F2]'>
        {dados.foto_url ? (
          <img src={dados.foto_url} alt={dados.nome} className='mx-auto size-20 rounded-full object-cover ring-4 ring-[#FBF7F2]/20' />
        ) : (
          <div className='mx-auto grid size-20 place-items-center rounded-full bg-[#F2A68B] text-2xl font-semibold text-[#101B2D]'>
            {dados.nome
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')}
          </div>
        )}
        <h1 className='font-titulo mt-4 text-3xl'>{dados.nome}</h1>
        <p className='mt-1 text-sm text-[#FBF7F2]/70'>Agende a sua sessão · {dados.duracao_minutos} minutos</p>
        {dados.mensagem && <p className='mx-auto mt-3 max-w-md text-sm text-[#FBF7F2]/80'>{dados.mensagem}</p>}
      </header>

      <main className='mx-auto -mt-8 max-w-xl px-4 pb-12'>
        <div className='rounded-3xl bg-white p-5 shadow-lg md:p-7'>
          {feito ? (
            <div className='py-6 text-center'>
              <div className='mx-auto grid size-14 place-items-center rounded-full bg-[#EAEEF5] text-[#1F3352]'>
                <IconCheck className='size-7' />
              </div>
              <h2 className='font-titulo mt-4 text-3xl'>Sessão agendada.</h2>
              <p className='mt-2 text-[#5C6B8A]'>
                {dataLonga(horario)}, às {hora(horario)}, {modalidade === 'online' ? 'online' : 'presencial'}.
              </p>
              <p className='mt-1 text-sm text-[#5C6B8A]'>{dados.nome} vai entrar em contato pelo seu WhatsApp, se precisar.</p>
            </div>
          ) : dias.length === 0 ? (
            <div className='py-8 text-center'>
              <IconCalendarCheck className='mx-auto size-10 text-[#9FB3CF]' />
              <p className='mt-3 font-semibold'>Nenhum horário livre nos próximos dias.</p>
              <p className='mt-1 text-sm text-[#5C6B8A]'>Fale diretamente com {dados.nome} para combinar um horário.</p>
            </div>
          ) : !horario ? (
            <>
              <h2 className='font-semibold'>Escolha o dia</h2>
              <div className='-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-2'>
                {dias.map((d) => (
                  <button
                    key={d}
                    type='button'
                    onClick={() => setDia(d)}
                    className={cn(
                      'shrink-0 rounded-2xl border-2 px-3.5 py-2.5 text-sm capitalize transition',
                      dia === d ? 'border-[#2F4A6D] bg-[#EAEEF5] font-semibold' : 'border-[#E6E0D6] hover:border-[#9FB3CF]'
                    )}
                  >
                    {rotuloDia(d).replace('.', '')}
                  </button>
                ))}
              </div>
              <h2 className='mt-5 font-semibold'>Escolha o horário</h2>
              <div className='mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4'>
                {(porDia.get(dia) ?? []).map((h) => (
                  <button
                    key={h}
                    type='button'
                    onClick={() => setHorario(h)}
                    className='rounded-xl border-2 border-[#E6E0D6] py-2.5 text-sm font-semibold tabular-nums transition hover:border-[#2F4A6D] hover:bg-[#EAEEF5]'
                  >
                    {hora(h)}
                  </button>
                ))}
              </div>
              <p className='mt-4 text-xs text-[#5C6B8A]'>Horários de Brasília.</p>
            </>
          ) : (
            <form onSubmit={confirmar} className='grid gap-4'>
              <button type='button' onClick={() => setHorario('')} className='flex w-fit items-center gap-1 text-sm text-[#5C6B8A] hover:text-[#101B2D]'>
                <IconChevronLeft className='size-4' /> Trocar horário
              </button>
              <div className='rounded-2xl bg-[#EAEEF5] px-4 py-3'>
                <div className='text-sm text-[#5C6B8A] capitalize'>{dataLonga(horario)}</div>
                <div className='text-xl font-bold tabular-nums'>{hora(horario)}</div>
              </div>
              <label className='text-sm font-medium'>
                Seu nome completo
                <input className={campo} value={nome} onChange={(e) => setNome(e.target.value)} autoComplete='name' required />
              </label>
              <label className='text-sm font-medium'>
                WhatsApp
                <input className={campo} inputMode='tel' value={whatsapp} onChange={(e) => setWhatsapp(mascaraZap(e.target.value))} required />
              </label>
              <label className='text-sm font-medium'>
                E-mail (opcional)
                <input className={campo} type='email' value={email} onChange={(e) => setEmail(e.target.value)} autoComplete='email' />
              </label>
              {dados.modalidade === 'ambas' && (
                <div className='grid grid-cols-2 gap-2'>
                  {(['presencial', 'online'] as const).map((m) => (
                    <button
                      key={m}
                      type='button'
                      onClick={() => setModalidade(m)}
                      className={cn(
                        'rounded-xl border-2 py-2.5 text-sm font-semibold capitalize transition',
                        modalidade === m ? 'border-[#2F4A6D] bg-[#EAEEF5]' : 'border-[#E6E0D6]'
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
              <label className='text-sm font-medium'>
                Quer contar algo antes? (opcional)
                <textarea className={`${campo} min-h-20`} maxLength={500} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
              </label>
              <label className='flex items-start gap-3 rounded-xl border border-[#E6E0D6] p-3 text-sm'>
                <input type='checkbox' className='mt-1 size-4 accent-[#2F4A6D]' checked={autorizo} onChange={(e) => setAutorizo(e.target.checked)} />
                <span>
                  Autorizo {dados.nome} a guardar os meus dados para o atendimento, conforme a{' '}
                  <Link href='/privacidade' target='_blank' className='underline'>
                    política de privacidade
                  </Link>
                  .
                </span>
              </label>
              {erro && <p className='rounded-xl bg-[#FCE8DF] px-4 py-3 text-sm text-[#8A3B22]'>{erro}</p>}
              <button
                type='submit'
                disabled={enviando}
                className='rounded-full bg-[#101B2D] px-6 py-4 font-semibold text-[#FBF7F2] transition hover:bg-[#1F3352] disabled:opacity-60'
              >
                {enviando ? 'Agendando...' : 'Confirmar agendamento'}
              </button>
            </form>
          )}
          {!feito && erro && !horario && <p className='mt-4 rounded-xl bg-[#FCE8DF] px-4 py-3 text-sm text-[#8A3B22]'>{erro}</p>}
        </div>
        <p className='mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-[#5C6B8A]'>
          <IconLock className='size-3.5' /> Seus dados ficam só com o terapeuta. Agenda feita com a Despertaweb by IDM.
        </p>
      </main>
    </div>
  );
}
