"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MONTHS } from "@/lib/copy";
import { trackPurchase } from "@/lib/track";
import PrintButton from "@/components/PrintButton";
import Imprint from "@/components/Imprint";
import {
  CHALLENGE, DESTINY, GROUPS, IMAGE, MANIFIESTO, MONEY, MONEY_MONTH, QUIZ, TONE_LABEL, TRIAD, TRIAD_TEXT,
  key, prosperityMap, type Group,
} from "@/lib/prosperidad";

const M = MONTHS.es;

/** Entrega do upsell "Mapa de Prosperidad 2027" (full) e do downsell "Tu Número del Dinero 2027". */
export default function ProsperidadView({ full }: { full: boolean }) {
  const q = useSearchParams();
  const c = new URLSearchParams(q.get("custom") ?? "");
  const [name, setName] = useState("");
  const [birth, setBirth] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const [d, m] = (c.get("d") ?? "").split("-");
    const y = c.get("y");
    if (d && m && y) setBirth(`${y}-${m}-${d}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    trackPurchase(full ? 27 : 12, q.get("order_id") ?? undefined, full ? "prosperidad" : "dinero");
  }, [q, full]);

  const ok = name.trim().split(/\s+/).length >= 2 && /^\d{4}-\d{2}-\d{2}$/.test(birth);
  const [y, m, d] = birth.split("-").map(Number);

  return (
    <main lang="es" className="mx-auto max-w-2xl px-5 py-10">
      <header className="text-center">
        <p className="label">Año Maestro 2027 · Método NPS</p>
        <h1 className="display mt-3 text-4xl sm:text-5xl">{full ? "Tu Mapa de Prosperidad 2027" : "Tu Número del Dinero 2027"}</h1>
        {!done && <p className="mx-auto mt-3 max-w-md text-muted">Escribe tu nombre completo de nacimiento y tu fecha. Calculamos tu mapa al instante.</p>}
      </header>

      {!done ? (
        <form className="no-print card mx-auto mt-8 max-w-md space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); if (ok) setDone(true); }}>
          <label className="block text-sm">
            Tu nombre completo de nacimiento (tal como aparece en tu partida de nacimiento)
            <input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Lucía Fernández García" />
          </label>
          <label className="block text-sm">
            Tu fecha de nacimiento
            <input type="date" className="field mt-1" value={birth} onChange={(e) => setBirth(e.target.value)} />
          </label>
          <button className="btn w-full" disabled={!ok}>Ver mi mapa</button>
        </form>
      ) : (
        <Doc name={name.trim()} birth={{ day: d, month: m, year: y }} full={full} />
      )}

      <p className="mt-12 text-center text-xs text-muted">Contenido de autoconocimiento y entretenimiento. No sustituye asesoramiento financiero ni profesional.</p>
      <Imprint />
    </main>
  );
}

function Section({ n, label, title, children }: { n: string; label: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-14 break-before-page">
      <p className="label">{n} · {label}</p>
      <h2 className="display mt-2 text-3xl sm:text-4xl">{title}</h2>
      <div className="mt-5 space-y-4 leading-relaxed">{children}</div>
    </section>
  );
}

const Big = ({ n }: { n: number }) => (
  <div className="relative mx-auto my-6 grid size-40 place-items-center">
    <div className="glow absolute -inset-4 rounded-full" />
    <div className="absolute inset-0 rounded-full border border-dashed border-gold/50" />
    <span className="display shimmer relative text-8xl font-semibold leading-none">{n}</span>
  </div>
);

function Doc({ name, birth, full }: { name: string; birth: { day: number; month: number; year: number }; full: boolean }) {
  const p = prosperityMap(name, birth);
  const money = MONEY[key(p.money)];
  const g = GROUPS[p.dominant];
  let i = 0;
  const num = () => String(++i).padStart(2, "0");

  return (
    <article className="rise mt-10">
      {/* Portada */}
      <div className="card border-gold/40 p-6 text-center">
        <p className="text-sm text-muted">{name} · {String(birth.day).padStart(2, "0")}/{String(birth.month).padStart(2, "0")}/{birth.year}</p>
        <div className={`mt-5 grid gap-2 ${full ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-2"}`}>
          {[["Dinero", p.money], ...(full ? [["Motivo", p.soul], ["Actitud", p.expression], ["Permiso", p.destiny], ["Imagen", p.image]] : [["Perfil", g.title.split(" ·")[0]]])].map(([l, v]) => (
            <div key={String(l)} className="rounded-xl border border-line px-2 py-3">
              <p className="display text-3xl text-gold-2">{v}</p>
              <p className="text-[10px] uppercase tracking-wider text-muted">{l}</p>
            </div>
          ))}
        </div>
        <p className="display mt-6 text-2xl italic text-gold-2">«La prosperidad es un estado de espíritu.»</p>
        <p className="mt-1 text-xs text-muted">Rodrygo Murari · Método NPS</p>
      </div>

      <div className="no-print mt-6 text-center"><PrintButton label="Guardar en PDF" /></div>

      {full && (
        <Section n={num()} label="Antes de empezar" title="Quien vive sus números vive una vida más próspera">
          <p>Este mapa no es una predicción. Es una lectura de cómo tu nombre y tu fecha de nacimiento marcan tu relación con el dinero: qué te mueve, cómo lo ganas, qué te permites recibir y dónde te bloqueas.</p>
          <p>Está basado en el método NPS (Numerología Pitagórica Sistémica) de Rodrygo Murari, que une la numerología pitagórica con la mirada sistémica: lo que hacemos con el dinero también tiene que ver con la historia de nuestra familia.</p>
          <p>Léelo con calma, márcalo y vuelve a él cada mes. Al final tienes tu calendario del dinero de 2027 y un ritual de 7 días para activar tu talento.</p>
        </Section>
      )}

      <Section n={num()} label="Tu Número Personal del Dinero" title={money.title}>
        <Big n={p.money} />
        <p className="text-center text-sm text-muted">Día {birth.day} + mes {birth.month} → {p.money} · <span className="text-gold-2">{TONE_LABEL[money.tone]}</span></p>
        <ul className="space-y-2">{money.traits.map((t) => <li key={t} className="flex gap-3"><span className="text-gold">✦</span><span>{t}</span></li>)}</ul>
        <div className="card p-5"><p className="label">Lo que te frena</p><p className="mt-2">{money.blocks}</p></div>
        <div className="card border-gold/40 p-5">
          <p className="label">Tus 3 prácticas</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">{money.practice.map((t) => <li key={t}>{t}</li>)}</ol>
        </div>
        <p className="display text-center text-2xl italic text-gold-2">«{money.affirmation}»</p>
      </Section>

      {full && (
        <Section n={num()} label="La Tríada de la Prosperidad" title="Motivo, Actitud y Permiso">
          <p>Tres números de tu mapa dicen para qué quieres el dinero, cómo lo ganas y cuánto te permites recibir. Cuando los tres están alineados, la prosperidad deja de ser lucha.</p>
          {(["motivo", "actitud", "permiso"] as const).map((k) => {
            const v = k === "motivo" ? p.soul : k === "actitud" ? p.expression : p.destiny;
            return (
              <div key={k} className="card flex gap-5 p-5">
                <span className="display text-6xl leading-none text-gold-2">{v}</span>
                <div>
                  <p className="display text-2xl">{TRIAD[k].label}</p>
                  <p className="text-xs text-muted">{TRIAD[k].calc}</p>
                  <p className="mt-2 text-sm text-muted">{TRIAD[k].lead}</p>
                  <p className="mt-2">{TRIAD_TEXT[k][key(v)] ?? TRIAD_TEXT[k][String(v % 9 || 9)]}</p>
                </div>
              </div>
            );
          })}
        </Section>
      )}

      <Section n={num()} label="Tu perfil con el dinero" title={g.title}>
        <p className="text-sm text-muted">Calculado con {full ? "tus 5 números del mapa" : "tus números"}: {GROUPS.hacedor.title.split(" ·")[0]} {p.count.hacedor} · {GROUPS.controlador.title.split(" ·")[0]} {p.count.controlador} · {GROUPS.disfrutador.title.split(" ·")[0]} {p.count.disfrutador}</p>
        <p>{g.lead}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="card p-5"><p className="label">Tus desafíos</p><p className="mt-2">{g.challenges}</p></div>
          <div className="card p-5"><p className="label">Visión sistémica</p><p className="mt-2">{g.systemic}</p></div>
        </div>
        <div className="card border-gold/40 p-5">
          <p><span className="text-gold-2">Riesgo:</span> {g.risk}</p>
          <p className="mt-2"><span className="text-gold-2">Pregunta clave:</span> {g.tip}</p>
          <p className="mt-2"><span className="text-gold-2">Ejercicio:</span> {g.exercise}</p>
        </div>
        {p.absent.length > 0 && (
          <p>El grupo que falta en tu mapa: <strong className="text-gold-2">{p.absent.map((a) => GROUPS[a].title.split(" ·")[0]).join(" y ")}</strong>. Es la energía que más te conviene integrar. {GROUPS[p.absent[0]].exercise}</p>
        )}
        <Quiz numbers={p.dominant} />
        <p className="italic text-muted">El camino del medio es siempre el mejor. Integra los tres arquetipos: honra al ancestro que hizo, al que cuidó y al que celebró. Todos tienen lugar en tu sistema y dentro de ti.</p>
      </Section>

      {full && (
        <>
          <Section n={num()} label="Tu Camino de Destino" title={DESTINY[String(p.destiny)]?.title ?? ""}>
            <Big n={p.destiny} />
            <p>{DESTINY[String(p.destiny)]?.text}</p>
            <p className="display text-center text-2xl italic text-gold-2">«{DESTINY[String(p.destiny)]?.quote}»</p>
            <p className="text-sm text-muted">Si no sabes adónde vas, cualquier camino sirve. Tu número de destino te acompaña hasta el final.</p>
          </Section>

          <Section n={num()} label="Los desafíos de tu caminata" title="Tres lecciones que la vida te repite">
            <p className="text-sm text-muted">Se calculan restando día, mes y año de tu nacimiento. El tercero es el mayor desafío: el que más pesa.</p>
            {([["Primer desafío", p.challenges.first], ["Segundo desafío", p.challenges.second], ["Desafío mayor", p.challenges.major]] as const).map(([l, v]) => (
              <div key={l} className={`card flex gap-5 p-5 ${l === "Desafío mayor" ? "border-gold/50" : ""}`}>
                <span className="display text-5xl leading-none text-gold-2">{v}</span>
                <div><p className="label">{l}</p><p className="display mt-1 text-2xl">{CHALLENGE[String(v)].title}</p><p className="mt-1">{CHALLENGE[String(v)].text}</p></div>
              </div>
            ))}
            <p className="italic text-muted">Quien conoce a los demás es sabio; quien se conoce a sí mismo es un iluminado.</p>
          </Section>

          <Section n={num()} label="Tu Número de Imagen" title="La máscara que usas en el mundo">
            <Big n={p.image} />
            <p>Tu Número de Imagen (las consonantes de tu nombre) es la energía que proyectas: la primera impresión que causas, a menudo distinta de tu esencia. En el dinero importa: la gente compra a quien le transmite confianza.</p>
            <p>Proyectas <strong className="text-gold-2">{IMAGE[String(p.image)].projects}</strong>.</p>
            <div className="card p-5"><p className="label">Cómo te ven</p><p className="mt-2">{IMAGE[String(p.image)].traits}</p></div>
            <div className="card p-5"><p className="label">Tu estilo</p><p className="mt-2">{IMAGE[String(p.image)].style}</p></div>
            <div className="card border-gold/40 p-5"><p className="label">Cómo proyectarte en positivo</p><p className="mt-2">{IMAGE[String(p.image)].tip}</p></div>
            <p className="display text-center text-2xl italic text-gold-2">«Si no echas el anzuelo, no hay pez.»</p>
          </Section>
        </>
      )}

      <Section n={num()} label="Tu calendario del dinero 2027" title="Qué hacer con el dinero cada mes">
        <p className="text-sm text-muted">Según tu Mes Personal. Antes de tu cumpleaños aún vives la energía de 2026.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {p.months.map((pm, idx) => {
            const mm = MONEY_MONTH[pm];
            const hot = pm === 8 || pm === 1;
            return (
              <div key={idx} className={`card flex gap-4 p-4 ${hot ? "border-gold/60" : ""}`}>
                <div className="w-14 shrink-0 text-center"><p className="text-xs text-muted">{M[idx].slice(0, 3)}</p><p className="display text-3xl text-gold-2">{pm}</p></div>
                <div><p className="font-semibold">{hot ? "★ " : ""}{mm.tag}</p><p className="text-sm text-muted">{mm.action}</p></div>
              </div>
            );
          })}
        </div>
      </Section>

      {full && (
        <Section n={num()} label="Ritual de 7 días" title="El Manifiesto del Talento">
          <p>7 días, una lectura consciente al día. Siete días son un ciclo completo de asimilación: el inconsciente necesita repetición e intervalo. No es memorizar; es bajar de la mente al cuerpo.</p>
          <div className="card border-gold/40 p-6">
            {MANIFIESTO.split("\n").map((l) => <p key={l} className="display text-xl leading-snug">{l}</p>)}
          </div>
          <Days />
        </Section>
      )}

      <div className="no-print mt-12 text-center"><PrintButton label="Guardar en PDF" /></div>
    </article>
  );
}

function Quiz({ numbers }: { numbers: Group }) {
  const [ans, setAns] = useState<(number | null)[]>(QUIZ.map(() => null));
  const done = ans.every((a) => a !== null);
  const tally = [0, 1, 2].map((k) => ans.filter((a) => a === k).length);
  const res: Group = (["hacedor", "controlador", "disfrutador"] as Group[])[tally.indexOf(Math.max(...tally))];
  return (
    <div className="no-print card p-5">
      <p className="label">Test · ¿Qué dice tu forma de actuar?</p>
      <p className="mt-1 text-sm text-muted">Tus números dicen una cosa; tu comportamiento puede decir otra. Responde con sinceridad.</p>
      <ol className="mt-4 space-y-4">
        {QUIZ.map((x, qi) => (
          <li key={x.q}>
            <p className="font-medium">{qi + 1}. {x.q}</p>
            <div className="mt-2 grid gap-1">
              {x.a.map((a, ai) => (
                <button key={a} type="button" onClick={() => setAns(ans.map((v, j) => (j === qi ? ai : v)))}
                  className={`rounded-lg border px-3 py-2 text-left text-sm ${ans[qi] === ai ? "border-gold bg-gold/10" : "border-line"}`}>{a}</button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      {done && (
        <p className="mt-5 rounded-lg bg-gold/10 p-4">
          Tu comportamiento es de <strong className="text-gold-2">{GROUPS[res].title.split(" ·")[0]}</strong>.{" "}
          {res === numbers ? "Coincide con tu mapa: vives tu energía natural con el dinero." : `Tu mapa dice ${GROUPS[numbers].title.split(" ·")[0]}: estás actuando desde una energía que no es la tuya de origen. Vale la pena mirar por qué.`}
        </p>
      )}
    </div>
  );
}

function Days() {
  const [d, setD] = useState<boolean[]>(Array(7).fill(false));
  useEffect(() => { try { const s = localStorage.getItem("manifiesto7"); if (s) setD(JSON.parse(s)); } catch {} }, []);
  const toggle = (i: number) => { const n = d.map((v, j) => (j === i ? !v : v)); setD(n); localStorage.setItem("manifiesto7", JSON.stringify(n)); };
  return (
    <div className="grid grid-cols-7 gap-2">
      {d.map((v, i) => (
        <button key={i} type="button" onClick={() => toggle(i)} className={`rounded-lg border py-3 text-center text-sm ${v ? "border-gold bg-gold text-night" : "border-line"}`}>
          Día {i + 1}{v ? " ✓" : ""}
        </button>
      ))}
    </div>
  );
}
