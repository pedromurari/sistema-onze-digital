'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { IconArrowUpRight, IconCheck, IconClock, IconDownload, IconFileText, IconReceipt } from '@tabler/icons-react';
import PageContainer from '@/components/layout/page-container';
import { BotaoAjuda } from '@/components/botao-ajuda';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { selectClasse } from '@/features/clientes/formulario-cliente';
import { dataSP, diaSP, mesSP, reais, ultimosMeses } from '@/lib/datas';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { cn } from '@/lib/utils';
import {
  useAtualizarDocumento,
  usePerfilFiscal,
  useRecebidoAno,
  useRecebimentosMes,
  useSalvarPerfilFiscal,
  type PerfilFiscal,
  type Recebimento
} from './dados';
import { DOCUMENTOS, REGIMES, exigencia, limiteMei, limiteNano, resumoRegime, type DocumentoTipo, type Exigencia, type Regime } from './regras';

const ARTIGOS = [
  { slug: 'nota-fiscal', titulo: 'Preciso emitir nota fiscal?', resumo: 'O que vale sem CNPJ, no MEI e na microempresa.' },
  { slug: 'mei-e-cnpj', titulo: 'Terapeuta pode ser MEI?', resumo: 'Ocupações, CNAE e o caminho de quem não cabe no MEI.' },
  { slug: 'reforma-tributaria', titulo: 'Reforma tributária', resumo: 'IBS, CBS, nanoempreendedor e o MEI a partir de 2027.' }
];

const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const rotuloMesLongo = (m: string) => `${NOMES_MES[Number(m.slice(5, 7)) - 1]} de ${m.slice(0, 4)}`;

const COR_NIVEL: Record<Exigencia['nivel'], string> = {
  obrigatorio: 'bg-[#FCE8DF] text-[#8A3B22]',
  recomendado: 'bg-[#EAEEF5] text-[#1F3352]',
  dispensado: 'bg-muted text-muted-foreground',
  indefinido: 'border text-muted-foreground'
};
const ROTULO_NIVEL: Record<Exigencia['nivel'], string> = {
  obrigatorio: 'Obrigatório',
  recomendado: 'Recomendado',
  dispensado: 'Dispensado',
  indefinido: 'Defina seu caso'
};

const temDocumento = (r: Recebimento) => !!r.documento_tipo && r.documento_tipo !== 'nenhum';

function baixarCsv(mes: string, linhas: Recebimento[]) {
  const num = (v: number) => v.toFixed(2).replace('.', ',');
  const esc = (t: string | null | undefined) => `"${(t ?? '').replace(/"/g, '""')}"`;
  const cab = ['Data', 'Cliente', 'CPF do cliente', 'Descrição', 'Valor', 'Forma', 'Pagador', 'Documento', 'Número do documento'];
  const corpo = linhas.map((r) =>
    [
      dataSP(r.pago_em),
      esc(r.cliente?.nome),
      esc(r.cliente?.cpf),
      esc(r.descricao),
      num(Number(r.valor)),
      esc(r.forma),
      r.pagador === 'pj' ? 'Empresa' : 'Pessoa física',
      esc(r.documento_tipo ? DOCUMENTOS[r.documento_tipo] : ''),
      esc(r.documento_numero)
    ].join(';')
  );
  const blob = new Blob(['﻿' + [cab.join(';'), ...corpo].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `recebimentos-${mes}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function ComoVoceTrabalha({ userId, inicial }: { userId: string; inicial: PerfilFiscal }) {
  const [p, setP] = useState<PerfilFiscal>(inicial);
  const salvar = useSalvarPerfilFiscal();
  useEffect(() => setP(inicial), [inicial]);

  async function gravar() {
    try {
      await salvar.mutateAsync({
        userId,
        perfil: { ...p, documento: p.documento?.trim() || null, municipio: p.municipio?.trim() || null }
      });
      toast.success('Salvo.');
    } catch {
      toast.error('Não foi possível salvar.');
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className='text-base'>Como você trabalha</CardTitle>
        <CardDescription>Opcional. Serve só para a tela mostrar o que vale no seu caso.</CardDescription>
      </CardHeader>
      <CardContent className='grid gap-4'>
        <div className='grid gap-2 sm:grid-cols-3'>
          {(Object.keys(REGIMES) as Regime[]).map((r) => (
            <button
              key={r}
              type='button'
              onClick={() => setP((x) => ({ ...x, regime: x.regime === r ? null : r }))}
              className={cn(
                'rounded-xl border-2 p-3 text-left transition',
                p.regime === r ? 'border-primary bg-primary/5' : 'hover:border-muted-foreground/30'
              )}
            >
              <div className='text-sm font-semibold'>{REGIMES[r].titulo}</div>
              <div className='text-muted-foreground mt-0.5 text-xs'>{REGIMES[r].descricao}</div>
            </button>
          ))}
        </div>
        <label className='flex items-start gap-3 text-sm'>
          <input
            type='checkbox'
            className='accent-primary mt-0.5 size-4'
            checked={p.receita_saude}
            onChange={(e) => setP((x) => ({ ...x, receita_saude: e.target.checked }))}
          />
          <span>
            Sou psicólogo, médico, dentista, fisioterapeuta, fonoaudiólogo ou terapeuta ocupacional{' '}
            <span className='text-muted-foreground'>(profissões obrigadas ao Receita Saúde)</span>
          </span>
        </label>
        <div className='grid gap-3 sm:grid-cols-2'>
          <div className='grid gap-1.5'>
            <Label htmlFor='f-doc'>CPF ou CNPJ (sai no recibo)</Label>
            <Input id='f-doc' value={p.documento ?? ''} maxLength={20} onChange={(e) => setP((x) => ({ ...x, documento: e.target.value }))} />
          </div>
          <div className='grid gap-1.5'>
            <Label htmlFor='f-mun'>Cidade onde atende</Label>
            <Input id='f-mun' value={p.municipio ?? ''} maxLength={80} onChange={(e) => setP((x) => ({ ...x, municipio: e.target.value }))} />
          </div>
        </div>
        <Button className='w-fit' onClick={gravar} disabled={salvar.isPending}>
          {salvar.isPending ? 'Salvando...' : 'Salvar'}
        </Button>
      </CardContent>
    </Card>
  );
}

function LinhaRecebimento({ r, regime, receitaSaude }: { r: Recebimento; regime: Regime | null; receitaSaude: boolean }) {
  const atualizar = useAtualizarDocumento();
  const [numero, setNumero] = useState(r.documento_numero ?? '');
  useEffect(() => setNumero(r.documento_numero ?? ''), [r.documento_numero]);
  const ex = exigencia(regime, receitaSaude, r.pagador, diaSP(r.pago_em));

  const muda = (campos: Parameters<typeof atualizar.mutate>[0]) =>
    atualizar.mutate(campos, { onError: () => toast.error('Não foi possível salvar.') });

  return (
    <tr className='border-b align-top last:border-0'>
      <td className='py-3 pr-3 whitespace-nowrap tabular-nums'>{dataSP(r.pago_em, { day: '2-digit', month: '2-digit' })}</td>
      <td className='py-3 pr-3'>
        <div className='font-medium'>{r.cliente?.nome ?? 'Sem cliente'}</div>
        <div className='text-muted-foreground text-xs'>{r.descricao}</div>
      </td>
      <td className='py-3 pr-3 text-right whitespace-nowrap tabular-nums'>{reais(Number(r.valor), true)}</td>
      <td className='py-3 pr-3'>
        <select
          aria-label='Quem pagou'
          className={cn(selectClasse, 'h-8 w-32 text-xs')}
          value={r.pagador}
          onChange={(e) => muda({ id: r.id, pagador: e.target.value as 'pf' | 'pj' })}
        >
          <option value='pf'>Pessoa física</option>
          <option value='pj'>Empresa</option>
        </select>
      </td>
      <td className='py-3 pr-3'>
        <div className='flex min-w-56 flex-col gap-1.5'>
          <select
            aria-label='Documento emitido'
            className={cn(selectClasse, 'h-8 text-xs')}
            value={r.documento_tipo ?? ''}
            onChange={(e) => {
              const v = (e.target.value || null) as DocumentoTipo | null;
              muda({ id: r.id, documento_tipo: v, documento_em: v && v !== 'nenhum' ? diaSP(new Date()) : null });
            }}
          >
            <option value=''>Não informado</option>
            {(Object.keys(DOCUMENTOS) as DocumentoTipo[]).map((d) => (
              <option key={d} value={d}>
                {DOCUMENTOS[d]}
              </option>
            ))}
          </select>
          {temDocumento(r) && (
            <Input
              className='h-8 text-xs'
              placeholder='Número (opcional)'
              maxLength={60}
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              onBlur={() => numero !== (r.documento_numero ?? '') && muda({ id: r.id, documento_numero: numero.trim() || null })}
            />
          )}
        </div>
      </td>
      <td className='py-3 pr-3'>
        <Link
          href={`/ajuda/${ex.artigo}`}
          target='_blank'
          title={ex.texto}
          className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap', COR_NIVEL[ex.nivel])}
        >
          {temDocumento(r) && <IconCheck className='size-3.5' />}
          {ROTULO_NIVEL[ex.nivel]}
        </Link>
        <div className='text-muted-foreground mt-1 max-w-56 text-xs'>{ex.texto}</div>
      </td>
      <td className='py-3 text-right'>
        <Button size='sm' variant='outline' render={<Link href={`/dashboard/nota-fiscal/recibo/${r.id}`} target='_blank' />} nativeButton={false}>
          <IconReceipt /> Recibo
        </Button>
      </td>
    </tr>
  );
}

function Total({ titulo, valor, detalhe }: { titulo: string; valor: string; detalhe?: string }) {
  return (
    <div className='bg-card rounded-2xl border p-4'>
      <div className='text-muted-foreground text-xs'>{titulo}</div>
      <div className='mt-1 text-xl font-bold tabular-nums'>{valor}</div>
      {detalhe && <div className='text-muted-foreground mt-0.5 text-xs'>{detalhe}</div>}
    </div>
  );
}

export function Fiscal() {
  const meses = useMemo(() => ultimosMeses(12).reverse(), []);
  const [mes, setMes] = useState(mesSP(new Date()));
  const ano = Number(mes.slice(0, 4));
  const perfil = usePerfilFiscal();
  const lista = useRecebimentosMes(mes);
  const anoTotal = useRecebidoAno(ano);

  const regime = perfil.data?.perfil.regime ?? null;
  const receitaSaude = perfil.data?.perfil.receita_saude ?? false;
  const linhas = lista.data ?? [];
  const soma = (f: (r: Recebimento) => boolean) => linhas.filter(f).reduce((t, r) => t + Number(r.valor), 0);
  const total = soma(() => true);
  const pf = soma((r) => r.pagador === 'pf');
  const pj = soma((r) => r.pagador === 'pj');
  const comDoc = linhas.filter(temDocumento).length;

  const limite = regime === 'mei' ? limiteMei(ano) : regime === 'pessoa_fisica' ? limiteNano(ano) : null;
  const acumulado = anoTotal.data ?? 0;

  return (
    <PageContainer
      pageTitle='Fiscal e notas'
      pageDescription='Cada recebimento ao lado do documento que saiu. Tudo aqui é opcional: a tela orienta, não bloqueia nada.'
      pageHeaderAction={<BotaoAjuda artigo='nota-fiscal' className='h-9' />}
    >
      {!supabaseConfigurado ? (
        <p className='text-muted-foreground rounded-xl border p-6 text-sm'>Entre com a sua conta para ver os seus recebimentos.</p>
      ) : (
        <div className='flex flex-col gap-6'>
          <section className='grid gap-3 md:grid-cols-3'>
            {ARTIGOS.map((a) => (
              <Link
                key={a.slug}
                href={`/ajuda/${a.slug}`}
                target='_blank'
                className='group rounded-2xl bg-[linear-gradient(160deg,#101B2D_0%,#1F3352_100%)] p-5 text-[#FBF7F2] transition hover:shadow-lg'
              >
                <div className='flex items-start justify-between gap-2'>
                  <IconFileText className='size-5 text-[#F6C667]' />
                  <IconArrowUpRight className='size-4 text-[#FBF7F2]/60 transition group-hover:text-[#FBF7F2]' />
                </div>
                <div className='mt-3 font-semibold'>{a.titulo}</div>
                <div className='mt-1 text-sm text-[#FBF7F2]/70'>{a.resumo}</div>
              </Link>
            ))}
          </section>

          {perfil.isLoading ? (
            <Skeleton className='h-64 w-full rounded-xl' />
          ) : perfil.data ? (
            <div className='grid gap-4 lg:grid-cols-[1.2fr_1fr]'>
              <ComoVoceTrabalha userId={perfil.data.userId} inicial={perfil.data.perfil} />
              <Card className='bg-muted/40'>
                <CardHeader>
                  <CardTitle className='text-base'>O que vale para você</CardTitle>
                  <CardDescription>{regime ? REGIMES[regime].titulo : 'Ainda não informado'}</CardDescription>
                </CardHeader>
                <CardContent className='grid gap-3 text-sm'>
                  <ul className='grid gap-2'>
                    {resumoRegime(regime, receitaSaude).map((t) => (
                      <li key={t} className='flex gap-2'>
                        <span className='mt-2 size-1.5 shrink-0 rounded-full bg-[#F2A68B]' />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href='/ajuda/nota-fiscal' target='_blank' className='text-primary inline-flex items-center gap-1 font-medium hover:underline'>
                    Ler a explicação completa com as fontes oficiais <IconArrowUpRight className='size-4' />
                  </Link>
                  <p className='text-muted-foreground text-xs'>Resumo das regras federais conferidas em 04/12/2026. Não substitui o seu contador.</p>
                </CardContent>
              </Card>
            </div>
          ) : null}

          <section className='flex flex-col gap-4'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div className='flex items-center gap-2'>
                <Label htmlFor='f-mes' className='text-muted-foreground'>
                  Mês
                </Label>
                <select id='f-mes' className={cn(selectClasse, 'w-48')} value={mes} onChange={(e) => setMes(e.target.value)}>
                  {meses.map((m) => (
                    <option key={m} value={m}>
                      {rotuloMesLongo(m)}
                    </option>
                  ))}
                </select>
              </div>
              <Button variant='outline' onClick={() => baixarCsv(mes, linhas)} disabled={!linhas.length}>
                <IconDownload /> Baixar planilha do mês (CSV)
              </Button>
            </div>

            <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
              <Total titulo='Recebido no mês' valor={reais(total, true)} detalhe={`${linhas.length} ${linhas.length === 1 ? 'recebimento' : 'recebimentos'}`} />
              <Total
                titulo='De pessoas físicas'
                valor={reais(pf, true)}
                detalhe={regime === 'pessoa_fisica' ? 'Valor para declarar no Carnê-Leão do mês' : undefined}
              />
              <Total titulo='De empresas' valor={reais(pj, true)} />
              <Total titulo='Com documento' valor={`${comDoc} de ${linhas.length}`} detalhe={linhas.length - comDoc > 0 ? `${linhas.length - comDoc} sem documento informado` : undefined} />
            </div>

            <div className='bg-card rounded-2xl border p-4'>
              <div className='flex flex-wrap items-baseline justify-between gap-2'>
                <div className='text-sm font-semibold'>Recebido em {ano}</div>
                <div className='text-lg font-bold tabular-nums'>{reais(acumulado, true)}</div>
              </div>
              {limite ? (
                <>
                  <div className='bg-muted mt-3 h-2 overflow-hidden rounded-full'>
                    <div
                      className={cn('h-full rounded-full', acumulado / limite >= 0.8 ? 'bg-[#E58F70]' : 'bg-primary')}
                      style={{ width: `${Math.min(100, (acumulado / limite) * 100)}%` }}
                    />
                  </div>
                  <p className='text-muted-foreground mt-2 text-xs'>
                    {regime === 'mei'
                      ? `Limite do MEI em ${ano}: ${reais(limite)} por ano.`
                      : `Referência do nanoempreendedor em ${ano}: até ${reais(limite)} no ano (metade do limite do MEI). Abaixo disso, a pessoa física sem CNPJ não paga IBS e CBS.`}{' '}
                    <Link href={regime === 'mei' ? '/ajuda/mei-e-cnpj' : '/ajuda/reforma-tributaria'} target='_blank' className='underline'>
                      Entenda
                    </Link>
                  </p>
                </>
              ) : (
                <p className='text-muted-foreground mt-1 text-xs'>Soma das cobranças marcadas como pagas no ano.</p>
              )}
            </div>

            <Card className='gap-0 py-0'>
              {lista.isLoading ? (
                <Skeleton className='m-4 h-40 rounded-xl' />
              ) : linhas.length === 0 ? (
                <div className='text-muted-foreground p-8 text-center text-sm'>
                  Nenhum recebimento em {rotuloMesLongo(mes)}. As cobranças marcadas como pagas na ficha do cliente aparecem aqui.
                </div>
              ) : (
                <div className='overflow-x-auto p-4'>
                  <table className='w-full text-sm'>
                    <thead>
                      <tr className='text-muted-foreground border-b text-left text-xs'>
                        <th className='pb-2 font-medium'>Data</th>
                        <th className='pb-2 font-medium'>Cliente</th>
                        <th className='pb-2 text-right font-medium'>Valor</th>
                        <th className='pb-2 font-medium'>Quem pagou</th>
                        <th className='pb-2 font-medium'>Documento</th>
                        <th className='pb-2 font-medium'>O que a lei pede</th>
                        <th className='pb-2' />
                      </tr>
                    </thead>
                    <tbody>
                      {linhas.map((r) => (
                        <LinhaRecebimento key={r.id} r={r} regime={regime} receitaSaude={receitaSaude} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </section>

          <div className='flex items-start gap-3 rounded-2xl border border-dashed p-4 text-sm'>
            <IconClock className='text-muted-foreground mt-0.5 size-5 shrink-0' />
            <div>
              <div className='font-semibold'>Emissão automática de nota fiscal: em breve</div>
              <p className='text-muted-foreground'>
                Quando ficar pronta, você liga o seu emissor uma vez e a nota sai a cada pagamento. Enquanto isso, emita pelo Emissor Nacional ou pelo
                sistema da sua prefeitura e registre aqui.
              </p>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
