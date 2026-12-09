"use client";

/**
 * Demonstração animada do painel do Mapa 2027 na landing (08/12/2026).
 * Um cursor "fantasma" clica nas abas, passa os meses, marca metas e mostra os
 * Dias de Ouro de uma pessoa de exemplo (Ana, 14/06). Os números são calculados
 * de verdade pelo método; as metas são ilustrativas.
 */
import { useEffect, useRef, useState } from "react";
import { goldenDates, personalMonths, personalYear, yearCycle } from "@/lib/numerology";
import type { Teaser } from "@/components/Funnel";

const BIRTH = { day: 14, month: 6 };
const NOME = "Ana";
const M = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

const METAS: Record<number, string[]> = {
  1: ["Lançar o projeto que ficou na gaveta", "Começar a academia", "Abrir a conta da reserva"],
  2: ["Conversar com calma sobre a parceria", "Pedir ajuda no que pesa", "Cuidar da casa"],
  3: ["Divulgar o meu trabalho nas redes", "Rever os amigos", "Fazer o curso de comunicação"],
  4: ["Organizar as finanças do mês", "Montar a rotina de estudos", "Resolver a papelada pendente"],
  5: ["Fazer a viagem curta", "Testar uma ideia nova", "Mudar a rotina que cansou"],
  6: ["Dar atenção à família", "Ajustar a casa", "Marcar os exames do ano"],
  7: ["Estudar o tema que me chama", "Tirar um dia só para mim", "Rever as metas do semestre"],
  8: ["Fechar o orçamento com o cliente", "Pedir o aumento que venho adiando", "Negociar a dívida"],
  9: ["Encerrar o que já não serve", "Doar o que não uso", "Fechar o ciclo com gratidão"],
};

type Tab = "ano" | "meses" | "oro" | "metas";
const TABS: [Tab, string][] = [["ano", "Meu ano"], ["meses", "Mês a mês"], ["oro", "Dias de Ouro"], ["metas", "Metas"]];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function PanelDemo({ teaser, birth = BIRTH, nome = NOME }: { teaser: Teaser; birth?: { day: number; month: number }; nome?: string }) {
  const py = personalYear(birth).number;
  const months = personalMonths(birth);
  const oro = goldenDates(birth).slice(0, 6);
  const y = teaser.years[String(py)];
  const cyc = yearCycle(birth);
  const yNow = teaser.years[String(cyc.now)];
  const virada = `${birth.day} de ${M[birth.month - 1].toLowerCase()}`;

  const box = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>("ano");
  const [mes, setMes] = useState(4);
  const [feitas, setFeitas] = useState<Record<number, number[]>>({});
  const [hl, setHl] = useState(-1);
  const [cur, setCur] = useState({ x: 70, y: 40, click: 0, on: false });

  const total = Object.values(feitas).reduce((a, v) => a + v.length, 0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let vivo = true;
    const visivel = () => {
      const r = el.getBoundingClientRect();
      return document.visibilityState !== "hidden" && r.top < window.innerHeight * 0.8 && r.bottom > window.innerHeight * 0.2;
    };

    const alvo = (k: string) => {
      const t = el.querySelector<HTMLElement>(`[data-demo="${k}"]`);
      if (!t) return null;
      const a = el.getBoundingClientRect(), b = t.getBoundingClientRect();
      return { x: b.left - a.left + Math.min(b.width * 0.55, 60), y: b.top - a.top + b.height * 0.6 };
    };
    const vai = async (k: string, ms = 750) => {
      const p = alvo(k);
      if (p) setCur((c) => ({ ...c, x: p.x, y: p.y, on: true }));
      await sleep(ms);
    };
    const clica = async () => { setCur((c) => ({ ...c, click: c.click + 1 })); await sleep(260); };
    const espera = async (ms: number) => { await sleep(ms); while (vivo && !visivel()) await sleep(300); };

    (async () => {
      while (vivo) {
        setTab("ano"); setMes(4); setFeitas({}); setHl(-1);
        await espera(1800);
        await vai("tab-meses"); await clica(); setTab("meses"); setMes(4);
        await espera(1400);
        await vai("next"); await clica(); setMes(5); await espera(900);
        await clica(); setMes(6); await espera(1100);
        await vai("meta-0"); await clica(); setFeitas((f) => ({ ...f, 6: [0] })); await espera(700);
        await vai("meta-1"); await clica(); setFeitas((f) => ({ ...f, 6: [0, 1] })); await espera(1100);
        await vai("next"); await clica(); setMes(7); await espera(900);
        await vai("meta-2"); await clica(); setFeitas((f) => ({ ...f, 7: [2] })); await espera(1200);
        await vai("tab-oro"); await clica(); setTab("oro");
        for (let i = 0; i < Math.min(oro.length, 4) && vivo; i++) { await vai(`oro-${i}`, 650); setHl(i); await espera(650); }
        await espera(800);
        await vai("tab-metas"); await clica(); setTab("metas"); setHl(-1);
        await espera(2600);
        await vai("tab-ano"); await clica();
        if (!vivo) break;
      }
    })();
    return () => { vivo = false; };
  }, [oro.length]);

  const n = months[mes];
  const mt = teaser.months[String(n)];

  return (
    <div ref={box} className="relative select-none">
      <div className="card overflow-hidden bg-night-2 p-0 shadow-[0_40px_100px_-40px_rgba(255,184,0,.35)]">
        {/* barra do "app" */}
        <div className="flex items-center gap-1.5 border-b border-line px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-white/15" /><span className="size-2.5 rounded-full bg-white/15" /><span className="size-2.5 rounded-full bg-white/15" />
          <span className="ml-3 truncate rounded bg-white/5 px-3 py-0.5 text-[11px] text-muted">institutodespertamente.com.br/mapa-2027/mapa</span>
        </div>

        <div className="px-5 pt-5 sm:px-7">
          <div className="flex items-center gap-4">
            <span className="display grid size-14 shrink-0 place-items-center rounded-full border border-gold/50 text-2xl text-gold">{cyc.now}</span>
            <div className="min-w-0">
              <p className="display text-2xl leading-tight">Olá, {nome}</p>
              <p className="truncate text-sm text-muted">Hoje você está no <span className="text-paper">Ano Pessoal {cyc.now}</span> · {yNow?.name}</p>
              <p className="text-xs text-muted">Em {virada} de {cyc.turnYear} você entra no <span className="text-gold">Ano {cyc.next}</span></p>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex justify-between text-xs text-muted"><span>Metas cumpridas</span><span>{total}/36</span></div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
              <div className="h-full bg-gold transition-all duration-700" style={{ width: `${(total / 36) * 100 + 2}%` }} />
            </div>
          </div>
        </div>

        <nav className="mt-4 flex gap-1 overflow-hidden border-y border-line px-4 py-2 sm:px-6">
          {TABS.map(([k, l]) => (
            <span key={k} data-demo={`tab-${k}`} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] transition-colors duration-300 ${tab === k ? "bg-gold font-semibold text-[#09122c]" : "text-muted"}`}>{l}</span>
          ))}
        </nav>

        <div className="relative h-[300px] overflow-hidden px-5 py-5 sm:px-7">
          {tab === "ano" && (
            <div key="ano" className="rise">
              <p className="label">Seu Ano Pessoal 2027 · começa em {virada} de 2027</p>
              <div className="mt-2 flex items-end gap-4">
                <span className="display shimmer text-7xl leading-none">{py}</span>
                <div className="pb-1">
                  <p className="display text-2xl">{y?.name}</p>
                  <p className="text-xs uppercase tracking-[0.18em] text-muted">{y?.keyword}</p>
                </div>
              </div>
              <p className="mt-4 line-clamp-4 text-[15px] leading-relaxed text-muted">{y?.teaser}</p>
            </div>
          )}

          {tab === "meses" && (
            <div key={`m${mes}`} className="rise">
              <div className="flex items-center justify-between">
                <span className="grid size-8 place-items-center rounded-full border border-line text-muted">‹</span>
                <div className="text-center">
                  <p className="display text-2xl">{M[mes]}</p>
                  <p className="text-xs text-muted">Mês pessoal <span className="text-gold">{n}</span> · {mt?.name}</p>
                </div>
                <span data-demo="next" className="grid size-8 place-items-center rounded-full border border-gold/50 text-gold">›</span>
              </div>
              <p className="mt-3 text-center text-[13px] uppercase tracking-[0.16em] text-gold-2">{mt?.keyword}</p>
              <div className="mt-4 space-y-2 text-sm">
                {(METAS[n] ?? METAS[1]).map((g, i) => {
                  const ok = feitas[mes]?.includes(i);
                  return (
                    <div key={g} data-demo={`meta-${i}`} className={`flex items-center gap-3 rounded border px-3 py-2.5 transition-colors duration-300 ${ok ? "border-gold/40 bg-gold/5" : "border-line"}`}>
                      <span className={`grid size-5 shrink-0 place-items-center rounded border text-xs transition-all duration-300 ${ok ? "border-gold bg-gold text-[#09122c]" : "border-line"}`}>{ok ? "✓" : ""}</span>
                      <span className={`transition-colors duration-300 ${ok ? "text-muted line-through" : ""}`}>{g}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "oro" && (
            <div key="oro" className="rise">
              <p className="label">Seus Dias de Ouro</p>
              <p className="mt-1 text-sm text-muted">Datas para começar, assinar, pedir e negociar.</p>
              <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
                {oro.map((d, i) => (
                  <li key={i} data-demo={`oro-${i}`} className={`flex items-center gap-3 rounded border px-3 py-2 transition-all duration-300 ${hl === i ? "scale-[1.03] border-gold bg-gold/10" : "border-line"}`}>
                    <span className="display text-xl text-gold">{d.day}</span>
                    <span className="leading-tight"><span className="block">{M[d.month - 1]}</span><span className="text-[11px] text-muted">{d.pDay === 1 ? "começar" : "assinar e negociar"}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === "metas" && (
            <div key="metas" className="rise">
              <p className="label">Seu ano em metas</p>
              <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {months.map((num, i) => {
                  const f = feitas[i]?.length ?? 0;
                  return (
                    <div key={i} className={`rounded border px-2 py-2 text-center ${f ? "border-gold/50 bg-gold/5" : "border-line"}`}>
                      <p className="text-[11px] text-muted">{M[i].slice(0, 3)}</p>
                      <p className="display text-xl text-gold">{num}</p>
                      <p className="text-[10px] text-muted">{f}/3</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted">Demonstração com uma data de exemplo. O seu painel é gerado com a sua data.</p>

      {/* cursor */}
      <div aria-hidden className="pointer-events-none absolute left-0 top-0 z-10 transition-[transform,opacity] duration-700 ease-[cubic-bezier(.45,.05,.25,1)]"
        style={{ transform: `translate(${cur.x}px, ${cur.y}px)`, opacity: cur.on ? 1 : 0 }}>
        <span key={cur.click} className="click-ring absolute -left-3 -top-3 size-6 rounded-full border-2 border-gold" />
        <svg width="22" height="26" viewBox="0 0 22 26" className="drop-shadow-[0_2px_4px_rgba(0,0,0,.6)]">
          <path d="M2 2 L2 21 L7 16.5 L10.5 24 L14 22.5 L10.5 15 L17.5 15 Z" fill="#fff" stroke="#09122c" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
