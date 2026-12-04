'use client'

/**
 * Grade de terapeutas do Divã IDM.
 *
 * Os dados vêm do CRM (`diva_terapeutas`, só aprovados) e a página é
 * revalidada sozinha -- quando a foto e a bio de alguém forem cadastradas,
 * aparecem aqui sem mexer em código. Sem foto, o card mostra as iniciais;
 * sem bio, simplesmente não mostra o parágrafo (nada de texto provisório no
 * ar).
 *
 * Visual (04/12/2026, pedido do Pedro): a seção ocupa a largura toda da tela,
 * sem a margem lateral do resto da página, e cada card abre com a foto
 * grande em retrato -- os cards pequenos com a bolinha de foto sumiam no meio
 * do site. Mesmas animações da página do Seu Ano 2027.
 *
 * O botão de cada card registra o lead no funil do Divã já dizendo qual
 * terapeuta a pessoa escolheu (via /api/diva-lead -> diva-registrar).
 */

import { motion } from 'framer-motion'
import { LeadWhatsappCta } from '@/components/marketing/LeadWhatsappModal'
import { Reveal, TextoDourado } from '@/app/workshop/seu-ano-2027/animacoes'

export type TerapeutaPublico = {
  id: string
  nome: string
  especialidade: string | null
  foto_url: string | null
  bio: string | null
}

const WHATSAPP_DIVA = '5511965781940'  // Helen (vendedora): todo lead do site vai pra ela
const ESPECIALIDADE_PADRAO = 'Psicanalista clínica integrativa'

function linkWhatsapp(mensagem: string) {
  return `https://wa.me/${WHATSAPP_DIVA}?text=${encodeURIComponent(mensagem)}`
}

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/)
  const primeira = partes[0]?.[0] ?? ''
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ''
  return (primeira + ultima).toUpperCase()
}

/** Nome de exibição: primeiro + último, como em qualquer agenda de clínica. */
function nomeCurto(nome: string) {
  const partes = nome.trim().split(/\s+/)
  return partes.length > 2 ? `${partes[0]} ${partes[partes.length - 1]}` : nome.trim()
}

function CardTerapeuta({ t }: { t: TerapeutaPublico }) {
  const curto = nomeCurto(t.nome)
  return (
    <motion.article
      className="group flex h-full flex-col overflow-hidden"
      style={{
        border: '1px solid var(--fds-line)',
        borderRadius: 'var(--fds-r-card)',
        background: 'rgba(255,255,255,0.02)',
      }}
      whileHover={{ y: -4, borderColor: 'rgba(255,184,0,0.35)' }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Foto em retrato, com o nome por cima do degradê. */}
      <div className="relative aspect-[4/5] w-full overflow-hidden" style={{ background: 'var(--fds-deep)' }}>
        {t.foto_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={t.foto_url}
            alt={`Foto de ${curto}`}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            style={{ objectPosition: 'center 25%' }}
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center"
            style={{ fontFamily: 'var(--fds-serif)', fontSize: 72, fontWeight: 700, color: 'var(--fds-accent)', opacity: 0.85 }}
          >
            {iniciais(t.nome)}
          </div>
        )}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-1/2"
          style={{ background: 'linear-gradient(to top, rgba(8,9,13,0.95), rgba(8,9,13,0.55) 45%, transparent)' }}
        />
        <div className="absolute inset-x-0 bottom-0" style={{ padding: 'var(--fds-6)' }}>
          <h3 className="fds-h3" style={{ fontSize: 'clamp(1.375rem, 2vw, 1.625rem)', lineHeight: 1.15 }}>{curto}</h3>
          <p className="fds-meta mt-2" style={{ color: 'var(--fds-accent)', opacity: 0.9 }}>
            {t.especialidade || ESPECIALIDADE_PADRAO}
          </p>
        </div>
      </div>

      <div className="flex flex-grow flex-col gap-5" style={{ padding: 'var(--fds-6)' }}>
        {t.bio
          ? <p className="fds-small flex-grow" style={{ color: 'var(--fds-ink-2)', maxWidth: 'none' }}>{t.bio}</p>
          : <div className="flex-grow" />}

        <div className="flex items-baseline justify-between gap-3" style={{ borderTop: '1px solid var(--fds-line)', paddingTop: 'var(--fds-4)' }}>
          <span className="fds-meta">Sessão online</span>
          <span style={{ color: 'var(--fds-ink)', fontWeight: 600 }}>a partir de R$ 70</span>
        </div>

        <LeadWhatsappCta
          texto={`Agendar com ${curto.split(' ')[0]}`}
          variante="ghost"
          className="w-full"
          endpoint="/api/diva-lead"
          corpoExtra={{ terapeuta_id: t.id }}
          whatsappUrl={linkWhatsapp(`Olá! Quero agendar uma sessão com ${curto} pelo Divã IDM.`)}
          eyebrow="Divã IDM"
          titulo={`Agendar com ${curto}`}
          descricao="Deixe seu nome e seu contato para o Divã IDM entrar em contato com você."
          textoBotao="Quero agendar"
        />
      </div>
    </motion.article>
  )
}

export function TerapeutasDiva({ terapeutas }: { terapeutas: TerapeutaPublico[] }) {
  if (terapeutas.length === 0) return null

  return (
    <section id="terapeutas" className="fds-section">
      <div className="fds-wrap">
        <Reveal>
          <p className="fds-eyebrow block">Quem pode te atender</p>
          <h2 className="fds-h2 mt-4 max-w-3xl">
            <TextoDourado>{terapeutas.length} psicanalistas</TextoDourado> credenciados pelo Instituto.
          </h2>
          <p className="fds-body mt-4">
            Todos em supervisão. Escolha com quem você quer conversar — ou deixe a gente indicar.
          </p>
        </Reveal>
      </div>

      {/* Largura total da tela: só um respiro pequeno nas bordas. */}
      <div className="mt-14 grid grid-cols-1 gap-4 px-4 sm:grid-cols-2 md:px-6 lg:grid-cols-4 lg:gap-5">
        {terapeutas.map((t, i) => (
          <Reveal key={t.id} atraso={(i % 4) * 0.08} className="h-full">
            <CardTerapeuta t={t} />
          </Reveal>
        ))}
      </div>

      <div className="fds-wrap">
        <Reveal>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 fds-card" style={{ padding: 'var(--fds-6)' }}>
            <p className="fds-body" style={{ maxWidth: 'none' }}>
              Não sabe por onde começar? A gente indica o psicanalista certo pra você.
            </p>
            <LeadWhatsappCta
              texto="Quero que me indiquem"
              endpoint="/api/diva-lead"
              whatsappUrl={linkWhatsapp('Olá! Quero fazer terapia pelo Divã IDM e gostaria de uma indicação de psicanalista.')}
              eyebrow="Divã IDM"
              titulo="A gente te indica"
              descricao="Deixe seu nome e WhatsApp: conversamos rapidinho e indicamos quem combina com o que você está vivendo."
              textoBotao="Quero uma indicação"
            />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
