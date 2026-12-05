'use client';

import { useEffect, useRef, useState } from 'react';
import { BotaoAjuda } from '@/components/botao-ajuda';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { IconArrowDown, IconArrowUp, IconCamera, IconCopy, IconExternalLink, IconPlus, IconTrash } from '@tabler/icons-react';
import PageContainer from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { criarClienteNavegador } from '@/lib/supabase/client';
import { LAYOUTS, PaginaBio, TEMAS, type DadosBio, type LinkBio, type TemaId } from './pagina-bio';

type Bio = DadosBio & { slug: string; publicado: boolean };

const vazio: Bio = { slug: '', nome: '', descricao: '', foto_url: null, layout: 'acolhedor', tema: 'dourado', subtitulo: '', links: [], whatsapp: '', publicado: false };

function paraSlug(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function EditorBio() {
  const qc = useQueryClient();
  const sb = criarClienteNavegador();
  const [bio, setBio] = useState<Bio>(vazio);
  const [salvando, setSalvando] = useState(false);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);

  const atual = useQuery({
    queryKey: ['bio'],
    enabled: supabaseConfigurado,
    queryFn: async () => {
      const {
        data: { user }
      } = await sb.auth.getUser();
      const [pagina, perfil] = await Promise.all([
        sb.from('paginas_bio').select('*').eq('terapeuta_id', user!.id).maybeSingle(),
        sb.from('terapeutas').select('nome, whatsapp, foto_url').eq('id', user!.id).maybeSingle()
      ]);
      return { userId: user!.id, pagina: pagina.data as (Bio & { terapeuta_id: string }) | null, perfil: perfil.data };
    }
  });

  useEffect(() => {
    if (!atual.data) return;
    const { pagina, perfil } = atual.data;
    if (pagina) {
      setBio({ ...vazio, ...pagina, descricao: pagina.descricao ?? '', subtitulo: pagina.subtitulo ?? '', whatsapp: pagina.whatsapp ?? '', links: pagina.links ?? [] });
    } else {
      setBio({
        ...vazio,
        nome: perfil?.nome ?? '',
        slug: paraSlug(perfil?.nome ?? ''),
        whatsapp: perfil?.whatsapp ?? '',
        foto_url: perfil?.foto_url ?? null,
        links: [{ titulo: 'Agende sua sessão', url: '' }]
      });
    }
  }, [atual.data]);

  const muda = <K extends keyof Bio>(campo: K, valor: Bio[K]) => setBio((b) => ({ ...b, [campo]: valor }));
  const mudaLink = (i: number, campo: keyof LinkBio, valor: string) =>
    setBio((b) => ({ ...b, links: b.links.map((l, j) => (j === i ? { ...l, [campo]: valor } : l)) }));
  const moveLink = (i: number, d: -1 | 1) =>
    setBio((b) => {
      const l = [...b.links];
      const j = i + d;
      if (j < 0 || j >= l.length) return b;
      [l[i], l[j]] = [l[j], l[i]];
      return { ...b, links: l };
    });

  async function enviarFoto(f: File) {
    if (!atual.data) return;
    if (f.size > 3 * 1024 * 1024) {
      toast.error('A foto pode ter até 3 MB.');
      return;
    }
    setEnviandoFoto(true);
    const ext = f.type === 'image/png' ? 'png' : f.type === 'image/webp' ? 'webp' : 'jpg';
    const caminho = `${atual.data.userId}/perfil-${Date.now()}.${ext}`;
    const { error } = await sb.storage.from('fotos').upload(caminho, f, { contentType: f.type });
    setEnviandoFoto(false);
    if (error) {
      toast.error('Não foi possível enviar a foto. Use JPG, PNG ou WEBP.');
      return;
    }
    muda('foto_url', sb.storage.from('fotos').getPublicUrl(caminho).data.publicUrl);
  }

  async function salvar() {
    const slug = paraSlug(bio.slug);
    if (slug.length < 3) {
      toast.error('O endereço precisa ter pelo menos 3 letras ou números.');
      return;
    }
    if (!bio.nome.trim()) {
      toast.error('Coloque o seu nome.');
      return;
    }
    setSalvando(true);
    const { error } = await sb.from('paginas_bio').upsert({
      terapeuta_id: atual.data!.userId,
      slug,
      nome: bio.nome.trim(),
      descricao: bio.descricao?.trim() || null,
      foto_url: bio.foto_url,
      layout: bio.layout,
      tema: bio.tema ?? 'dourado',
      subtitulo: bio.subtitulo?.trim() || null,
      links: bio.links
        .filter((l) => l.titulo.trim() || l.url.trim())
        .map((l) => ({
          titulo: l.titulo.trim(),
          url: l.url.trim(),
          ...(l.subtitulo?.trim() ? { subtitulo: l.subtitulo.trim() } : {}),
          ...(l.etiqueta?.trim() ? { etiqueta: l.etiqueta.trim() } : {})
        })),
      whatsapp: bio.whatsapp?.trim() || null,
      publicado: bio.publicado
    });
    setSalvando(false);
    if (error) {
      toast.error(error.code === '23505' ? 'Esse endereço já está em uso. Escolha outro.' : 'Não foi possível salvar.');
      return;
    }
    setBio((b) => ({ ...b, slug }));
    qc.invalidateQueries({ queryKey: ['bio'] });
    toast.success(bio.publicado ? 'Página salva e publicada.' : 'Página salva. Ative "Publicada" para ela aparecer.');
  }

  const endereco = typeof window !== 'undefined' ? `${window.location.origin}/b/${paraSlug(bio.slug) || 'seu-nome'}` : '';
  const salvo = atual.data?.pagina;

  if (!supabaseConfigurado) {
    return (
      <PageContainer pageTitle='Link da bio'>
        <p className='text-muted-foreground text-sm'>Entre com a sua conta para montar o seu link da bio.</p>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      pageTitle='Link da bio'
      pageDescription='Uma página com seus links para colocar na bio do Instagram.'
      pageHeaderAction={
        <>
          <BotaoAjuda artigo='link-da-bio' className='h-9' />
          <Button onClick={salvar} disabled={salvando || atual.isLoading}>
            {salvando ? 'Salvando...' : 'Salvar'}
          </Button>
        </>
      }
    >
      {atual.isLoading ? (
        <Skeleton className='h-[600px] w-full rounded-xl' />
      ) : (
        <div className='grid gap-6 lg:grid-cols-[1fr_360px]'>
          <div className='flex flex-col gap-4'>
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2 text-base'>
                  Endereço {salvo?.publicado ? <Badge>Publicada</Badge> : <Badge variant='outline'>Não publicada</Badge>}
                </CardTitle>
                <CardDescription>É esse link que vai na sua bio.</CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='flex flex-wrap items-center gap-2'>
                  <span className='text-muted-foreground text-sm'>/b/</span>
                  <Input className='max-w-xs' value={bio.slug} onChange={(e) => muda('slug', e.target.value.toLowerCase())} placeholder='seu-nome' />
                  {salvo?.publicado && (
                    <>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => {
                          navigator.clipboard.writeText(endereco);
                          toast.success('Link copiado.');
                        }}
                      >
                        <IconCopy /> Copiar
                      </Button>
                      <Button variant='ghost' size='sm' render={<a href={endereco} target='_blank' rel='noreferrer' />} nativeButton={false}>
                        <IconExternalLink /> Abrir
                      </Button>
                    </>
                  )}
                </div>
                <label className='flex items-center gap-3 text-sm'>
                  <Switch checked={bio.publicado} onCheckedChange={(v) => muda('publicado', v)} />
                  Publicada (qualquer pessoa com o link vê a página)
                </label>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className='text-base'>Layout</CardTitle>
              </CardHeader>
              <CardContent className='grid gap-3 sm:grid-cols-2'>
                {(Object.keys(LAYOUTS) as (keyof typeof LAYOUTS)[]).map((k) => (
                  <button
                    key={k}
                    type='button'
                    onClick={() => muda('layout', k)}
                    className={cn(
                      'rounded-xl border-2 p-3 text-left transition',
                      bio.layout === k ? 'border-primary bg-primary/5' : 'hover:border-muted-foreground/30'
                    )}
                  >
                    <div className={cn('mb-3 flex h-20 items-center justify-center gap-2 rounded-lg', k === 'classico' ? 'bg-[#101B2D]' : k === 'acolhedor' ? 'bg-[#FAF3E8]' : 'bg-[#FBF7F2]')}>
                      {k === 'acolhedor' ? (
                        <div className='flex w-24 flex-col items-center gap-1.5'>
                          <span className='size-5 rounded-full bg-gradient-to-br from-[#E2B866] to-[#C8963A]' />
                          <span className='h-2.5 w-full rounded-md bg-gradient-to-r from-[#E2B866] to-[#C8963A]' />
                          <span className='h-2.5 w-full rounded-md bg-white shadow-sm' />
                        </div>
                      ) : k === 'classico' ? (
                        <div className='flex w-24 flex-col items-center gap-1.5'>
                          <span className='size-5 rounded-full bg-[#F2A68B]' />
                          <span className='h-2 w-full rounded-full bg-[#FBF7F2]' />
                          <span className='h-2 w-full rounded-full bg-[#FBF7F2]' />
                        </div>
                      ) : (
                        <div className='flex w-24 flex-col items-center gap-1.5 rounded-md bg-white p-1.5 shadow'>
                          <span className='size-5 rounded-md bg-[#F2A68B]' />
                          <span className='h-2 w-full rounded-full border border-[#101B2D]/40' />
                          <span className='h-2 w-full rounded-full border border-[#101B2D]/40' />
                        </div>
                      )}
                    </div>
                    <div className='text-sm font-semibold'>{LAYOUTS[k].nome}</div>
                    <div className='text-muted-foreground text-xs'>{LAYOUTS[k].descricao}</div>
                  </button>
                ))}
              </CardContent>
            </Card>

            {bio.layout === 'acolhedor' && (
              <Card>
                <CardHeader>
                  <CardTitle className='text-base'>Cor</CardTitle>
                </CardHeader>
                <CardContent className='flex flex-wrap gap-3'>
                  {(Object.keys(TEMAS) as TemaId[]).map((k) => (
                    <button
                      key={k}
                      type='button'
                      onClick={() => muda('tema', k)}
                      className={cn('flex items-center gap-2 rounded-full border-2 py-1 pr-3 pl-1 text-sm transition', (bio.tema ?? 'dourado') === k ? 'border-primary' : 'border-transparent hover:border-muted-foreground/30')}
                    >
                      <span className='size-7 rounded-full' style={{ background: `linear-gradient(135deg, ${TEMAS[k].de}, ${TEMAS[k].ate})` }} />
                      {TEMAS[k].nome}
                    </button>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className='text-base'>Perfil</CardTitle>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='flex items-center gap-4'>
                  <div className='bg-muted relative size-20 shrink-0 overflow-hidden rounded-full'>
                    {bio.foto_url && (
                      <img src={bio.foto_url} alt='Foto de perfil' className='size-full object-cover' />
                    )}
                  </div>
                  <div className='flex flex-col gap-2'>
                    <input
                      ref={arquivo}
                      type='file'
                      accept='image/jpeg,image/png,image/webp'
                      className='hidden'
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) enviarFoto(f);
                        e.target.value = '';
                      }}
                    />
                    <Button variant='outline' size='sm' onClick={() => arquivo.current?.click()} disabled={enviandoFoto}>
                      <IconCamera /> {enviandoFoto ? 'Enviando...' : bio.foto_url ? 'Trocar foto' : 'Enviar foto'}
                    </Button>
                    {bio.foto_url && (
                      <Button variant='ghost' size='sm' onClick={() => muda('foto_url', null)}>
                        Tirar foto
                      </Button>
                    )}
                  </div>
                </div>
                <div className='grid gap-1.5'>
                  <Label htmlFor='b-nome'>Nome</Label>
                  <Input id='b-nome' value={bio.nome} onChange={(e) => muda('nome', e.target.value)} placeholder='Como você quer aparecer' />
                </div>
                {bio.layout === 'acolhedor' && (
                  <div className='grid gap-1.5'>
                    <Label htmlFor='b-sub'>Subtítulo</Label>
                    <Input id='b-sub' maxLength={80} value={bio.subtitulo ?? ''} onChange={(e) => muda('subtitulo', e.target.value)} placeholder='Ex.: Terapeuta · Psicanálise Integrativa' />
                  </div>
                )}
                <div className='grid gap-1.5'>
                  <Label htmlFor='b-desc'>Frase curta</Label>
                  <Textarea
                    id='b-desc'
                    maxLength={280}
                    value={bio.descricao ?? ''}
                    onChange={(e) => muda('descricao', e.target.value)}
                    placeholder='Ex.: Psicanalista · atendimento online e presencial em São Paulo'
                  />
                </div>
                <div className='grid gap-1.5'>
                  <Label htmlFor='b-wpp'>WhatsApp (vira o botão principal)</Label>
                  <Input id='b-wpp' inputMode='tel' value={bio.whatsapp ?? ''} onChange={(e) => muda('whatsapp', e.target.value)} placeholder='(11) 99999-9999' />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className='text-base'>Links</CardTitle>
                <CardDescription>Até 20. O primeiro aparece em cima.</CardDescription>
              </CardHeader>
              <CardContent className='space-y-3'>
                {bio.links.map((l, i) => (
                  <div key={i} className='flex items-start gap-2 rounded-lg border p-3'>
                    <div className='grid flex-1 gap-2 sm:grid-cols-2'>
                      <Input value={l.titulo} onChange={(e) => mudaLink(i, 'titulo', e.target.value)} placeholder='Nome do botão' />
                      <Input value={l.url} onChange={(e) => mudaLink(i, 'url', e.target.value)} placeholder='https://...' inputMode='url' />
                      {bio.layout === 'acolhedor' && (
                        <>
                          <Input value={l.subtitulo ?? ''} maxLength={60} onChange={(e) => mudaLink(i, 'subtitulo', e.target.value)} placeholder='Linha de baixo (opcional)' />
                          <Input value={l.etiqueta ?? ''} maxLength={14} onChange={(e) => mudaLink(i, 'etiqueta', e.target.value)} placeholder='Etiqueta, ex.: R$ 47,90' />
                        </>
                      )}
                    </div>
                    <div className='flex'>
                      <Button variant='ghost' size='icon-sm' aria-label='Subir' onClick={() => moveLink(i, -1)} disabled={i === 0}>
                        <IconArrowUp />
                      </Button>
                      <Button variant='ghost' size='icon-sm' aria-label='Descer' onClick={() => moveLink(i, 1)} disabled={i === bio.links.length - 1}>
                        <IconArrowDown />
                      </Button>
                      <Button
                        variant='ghost'
                        size='icon-sm'
                        aria-label='Tirar link'
                        onClick={() => setBio((b) => ({ ...b, links: b.links.filter((_, j) => j !== i) }))}
                      >
                        <IconTrash />
                      </Button>
                    </div>
                  </div>
                ))}
                <Button
                  variant='outline'
                  className='w-full'
                  disabled={bio.links.length >= 20}
                  onClick={() => setBio((b) => ({ ...b, links: [...b.links, { titulo: '', url: '' }] }))}
                >
                  <IconPlus /> Adicionar link
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className='lg:sticky lg:top-4 lg:self-start'>
            <div className='text-muted-foreground mb-2 text-center text-xs font-medium uppercase'>Como fica no celular</div>
            <div className='mx-auto h-[640px] w-[320px] overflow-hidden rounded-[2.5rem] border-8 border-neutral-900 bg-neutral-900 shadow-xl'>
              <div className='h-full overflow-y-auto rounded-[2rem] bg-white'>
                <PaginaBio dados={bio} preview />
              </div>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
