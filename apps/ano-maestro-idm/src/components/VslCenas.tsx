"use client";

/*
 * Cenas animadas da VSL (gancho e pós-revelação), no mesmo estilo dos anúncios animados do Mapa 2027:
 * traço dourado que se desenha, barras, bateria, gráfico, cartões entrando, carimbo vermelho.
 * Nenhum texto inventado: só desenho (e os números que o Rodrygo fala). A fala vai na legenda.
 */

import type { Timeline } from "@/lib/vsl-script";

const G = "#ffb800";
const R = "#e0584c";
const L = "rgba(255,255,255,.22)";

type Cena =
  | "planos" | "falha" | "ano2027" | "onze" | "portas" | "relogio" | "depois"
  | "virada" | "reger" | "areas" | "fecha" | "erros" | "escuro" | "painel" | "meses" | "datas"
  | "preco" | "jantar" | "esquece" | "escolha" | "repetir";

/** [gatilho, cena]. Gatilhos em ordem de fala (cada um é procurado depois do anterior). */
export const CENAS_GANCHO: [string, Cena][] = [
  ["Se", "planos"], ["termina", "falha"], ["2027", "ano2027"], ["Universal", "onze"],
  ["reativa,", "portas"], ["minutos", "relogio"], ["importante", "depois"],
];
export const CENAS_PONTE: [string, Cena][] = [
  ["Hoje", "virada"], ["reger", "reger"], ["relacionamento.", "areas"], ["dinheiro.", "areas"], ["filhos.", "areas"], ["cansada.", "areas"],
  ["maioria", "fecha"], ["Forçando", "erros"], ["Começando", "erros"], ["cobrando", "erros"], ["fluíram.", "erros"],
  ["escuro.", "escuro"], ["genérico.", "painel"], ["mês", "meses"], ["datas", "datas"], ["Universal", "onze"],
  ["R$", "preco"], ["jantar", "jantar"], ["esquece", "esquece"], ["timing.", "relogio"], ["escolha", "escolha"], ["fechar", "repetir"],
];

/** Desenha um traço (stroke) do começo ao fim. */
const d = (delay = 0, dur = 0.9) => ({ className: "dr", pathLength: 1, style: { animationDelay: `${delay}s`, animationDuration: `${dur}s` } });
const f = (delay = 0) => ({ className: "fi", style: { animationDelay: `${delay}s` } });

export function CenaAnimada({ lista, tl, wi, now, next }: { lista: [string, Cena][]; tl: Timeline | null; wi: number; now?: number; next?: number }) {
  if (!tl) return null;
  let from = 0;
  const hits = lista.map(([g, c]) => {
    const at = tl.words.findIndex((w, i) => i >= from && w.w.startsWith(g));
    if (at >= 0) from = at + 1;
    return { at, c };
  }).filter((h) => h.at >= 0 && h.at <= wi);
  const cur = hits[hits.length - 1];
  if (!cur) return null;
  // quantas batidas seguidas da mesma cena já passaram (os cartões entram um a um)
  let n = 0;
  for (let i = hits.length - 1; i >= 0 && hits[i].c === cur.c; i--) n++;
  // a cena só reinicia quando muda (cartões novos entram sem redesenhar os antigos)
  let ini = hits.length - 1;
  while (ini > 0 && hits[ini - 1].c === cur.c) ini--;
  return (
    <div key={`${cur.c}-${hits[ini].at}`} className="cena-in w-full">
      <svg viewBox="0 0 300 260" className="mx-auto w-[92%] overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {render(cur.c, n, now ?? 0, next ?? 0)}
      </svg>
    </div>
  );
}

function render(c: Cena, n: number, now: number, next: number) {
  switch (c) {
    case "planos": return <Checklist ok />;
    case "falha": return (<>
      <Checklist ok={false} />
      <Bateria x={160} drena />
      <path d="M215 200 C 235 190, 245 120, 262 95 S 280 150, 292 205" stroke={R} strokeWidth={3} {...d(0.4, 1.4)} />
      <line x1={212} y1={206} x2={295} y2={206} stroke={L} strokeWidth={1.5} {...d(0, 0.5)} />
    </>);
    case "ano2027": return (<>
      <text x={150} y={150} textAnchor="middle" className="display eco" fontSize={92} fill={G} opacity={0.18}>2027</text>
      <text x={150} y={150} textAnchor="middle" className="display pop-svg" fontSize={92} fill={G}>2027</text>
      <line x1={70} y1={175} x2={230} y2={175} stroke={G} strokeWidth={2} {...d(0.5, 0.8)} />
    </>);
    case "onze": return (<>
      <circle cx={150} cy={130} r={92} stroke={G} strokeOpacity={0.35} strokeWidth={1.5} {...d(0, 1.2)} />
      <circle cx={150} cy={130} r={72} stroke={G} strokeWidth={2.5} strokeDasharray="4 8" className="gira" />
      <circle cx={150} cy={38} r={6} fill={G} className="orbita" style={{ transformOrigin: "150px 130px" }} />
      <text x={150} y={160} textAnchor="middle" className="display pop-svg" fontSize={96} fill={G}>11</text>
    </>);
    case "portas": return (<>
      <rect x={40} y={50} width={90} height={160} rx={6} stroke={L} strokeWidth={2} {...d(0)} />
      <path d="M62 110 L108 156 M108 110 L62 156" stroke={R} strokeWidth={5} {...d(0.6, 0.5)} />
      <path d="M20 130 h22" stroke={G} strokeWidth={3} className="empurra" />
      <rect x={170} y={50} width={90} height={160} rx={6} stroke={G} strokeWidth={2} {...d(0.2)} />
      <path d="M170 50 L222 64 L222 200 L170 210 Z" fill={G} fillOpacity={0.12} stroke={G} strokeWidth={2} className="abre" style={{ transformOrigin: "170px 130px" }} />
      <circle cx={240} cy={130} r={26} fill={G} opacity={0.25} className="brilho" />
    </>);
    case "relogio": return (<>
      <circle cx={150} cy={130} r={88} stroke={G} strokeWidth={3} {...d(0, 1)} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return <line key={i} x1={150 + 74 * Math.sin(a)} y1={130 - 74 * Math.cos(a)} x2={150 + 82 * Math.sin(a)} y2={130 - 82 * Math.cos(a)} stroke={G} strokeWidth={2} {...f(0.05 * i)} />;
      })}
      <rect x={140} y={28} width={20} height={10} rx={2} fill={G} />
      <line x1={150} y1={130} x2={150} y2={66} stroke={G} strokeWidth={4} className="ponteiro" style={{ transformOrigin: "150px 130px" }} />
      <circle cx={150} cy={130} r={6} fill={G} />
    </>);
    case "depois": return (<>
      <path d="M40 220 H90 V185 H140 V150 H190 V115 H240 V80 H280" stroke={G} strokeWidth={3} {...d(0, 1.3)} />
      <circle r={8} fill={G} className="sobe" />
      <path d="M262 52 l18 28 l-36 0 z" fill={G} {...f(1.1)} />
    </>);
    case "virada": return (<>
      <text x={70} y={150} textAnchor="middle" className="display pop-svg" fontSize={110} fill="rgba(255,255,255,.75)">{now}</text>
      <path d="M115 120 H185 M170 104 L188 120 L170 136" stroke={G} strokeWidth={4} {...d(0.4, 0.6)} />
      <circle cx={232} cy={118} r={58} stroke={G} strokeWidth={2.5} {...d(0.8, 0.9)} />
      <text x={232} y={152} textAnchor="middle" className="display fi" fontSize={110} fill={G} style={{ animationDelay: "0.9s" }}>{next}</text>
    </>);
    case "reger": return (<>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return <circle key={i} cx={150 + 100 * Math.sin(a)} cy={130 - 100 * Math.cos(a)} r={9} stroke={G} strokeWidth={2} fill={G} fillOpacity={0.15} {...f(0.08 * i)} />;
      })}
      <circle cx={150} cy={130} r={100} stroke={G} strokeOpacity={0.3} strokeWidth={1.5} {...d(0, 1.2)} />
      <text x={150} y={165} textAnchor="middle" className="display pop-svg" fontSize={100} fill={G}>{next}</text>
    </>);
    case "areas": return (<>
      {[
        <path key="c" d="M0 8 C0 -6 18 -6 18 6 C18 -6 36 -6 36 8 C36 22 18 30 18 36 C18 30 0 22 0 8 Z" stroke={G} strokeWidth={2.5} {...d(0)} />,
        <g key="m"><circle cx={18} cy={16} r={20} stroke={G} strokeWidth={2.5} {...d(0)} /><path d="M18 4 v24 M24 9 c-4 -3 -13 -2 -12 3 c1 6 13 3 13 9 c0 5 -10 5 -14 2" stroke={G} strokeWidth={2.5} {...d(0.3)} /></g>,
        <g key="f"><circle cx={6} cy={2} r={7} stroke={G} strokeWidth={2.5} {...d(0)} /><path d="M-6 36 v-12 a12 12 0 0 1 24 0 v12" stroke={G} strokeWidth={2.5} {...d(0.2)} /><circle cx={32} cy={12} r={5} stroke={G} strokeWidth={2.5} {...d(0.3)} /><path d="M24 36 v-8 a8 8 0 0 1 16 0 v8" stroke={G} strokeWidth={2.5} {...d(0.4)} /></g>,
        <g key="b"><rect x={0} y={0} width={36} height={22} rx={3} stroke={G} strokeWidth={2.5} {...d(0)} /><rect x={36} y={7} width={4} height={8} fill={G} /><rect x={4} y={4} width={7} height={14} fill={R} {...f(0.4)} /></g>,
      ].map((ic, i) => {
        const x = i % 2 === 0 ? 40 : 160, y = i < 2 ? 15 : 140;
        return i < n && (
          <g key={i} className="fi">
            <rect x={x} y={y} width={100} height={105} rx={10} fill="rgba(12,14,20,.8)" stroke={i === n - 1 ? G : L} strokeWidth={1.5} />
            <g transform={`translate(${x + 32} ${y + 34})`}>{ic}</g>
          </g>
        );
      })}
    </>);
    case "fecha": return (<>
      <g className="fecha-janela" style={{ transformOrigin: "150px 130px" }}>
        <rect x={45} y={50} width={210} height={150} rx={10} stroke={L} strokeWidth={2} fill="rgba(12,14,20,.8)" />
        <line x1={45} y1={74} x2={255} y2={74} stroke={L} strokeWidth={1.5} />
        <circle cx={60} cy={62} r={3} fill={L} /><circle cx={72} cy={62} r={3} fill={L} />
        <path d="M236 56 l12 12 m0 -12 l-12 12" stroke={R} strokeWidth={2.5} />
        <circle cx={150} cy={135} r={30} stroke={G} strokeWidth={2} />
        <text x={150} y={150} textAnchor="middle" className="display" fontSize={40} fill={G}>?</text>
      </g>
      <path d="M0 0 L0 22 L6 16 L11 26 L15 24 L10 14 L18 14 Z" fill="#fff" className="cursor" />
    </>);
    case "erros": return (<>
      {[
        <g key="p"><line x1={30} y1={-6} x2={30} y2={46} stroke={L} strokeWidth={3} /><path d="M-6 20 h28 m-8 -8 l8 8 l-8 8" stroke={R} strokeWidth={3} className="empurra" /></g>,
        <g key="s"><path d="M18 44 V22" stroke={G} strokeWidth={2.5} /><path d="M18 26 C 6 26 2 16 4 10 C 14 10 18 18 18 26 Z" stroke={G} strokeWidth={2} className="murcha" style={{ transformOrigin: "18px 26px" }} /><line x1={0} y1={44} x2={36} y2={44} stroke={L} strokeWidth={2} /></g>,
        <g key="b"><rect x={8} y={2} width={22} height={40} rx={3} stroke={G} strokeWidth={2.5} /><rect x={14} y={-2} width={10} height={4} fill={G} /><rect x={12} y={30} width={14} height={9} fill={R} className="pisca" /></g>,
        <g key="l"><path d="M34 20 A16 16 0 1 1 26 6" stroke={R} strokeWidth={3} className="gira" style={{ transformOrigin: "18px 20px" }} /><path d="M22 0 l6 6 l-8 3" stroke={R} strokeWidth={3} className="gira" style={{ transformOrigin: "18px 20px" }} /></g>,
      ].map((ic, i) => {
        const x = i % 2 === 0 ? 40 : 160, y = i < 2 ? 15 : 140;
        return i < n && (
          <g key={i} className="fi">
            <rect x={x} y={y} width={100} height={105} rx={10} fill="rgba(12,14,20,.8)" stroke={i === n - 1 ? R : L} strokeWidth={1.5} />
            <g transform={`translate(${x + 32} ${y + 30})`}>{ic}</g>
          </g>
        );
      })}
    </>);
    case "escuro": return (<>
      <defs>
        <radialGradient id="luz" cx="50%" cy="0%" r="100%"><stop offset="0%" stopColor={G} stopOpacity={0.55} /><stop offset="100%" stopColor={G} stopOpacity={0} /></radialGradient>
      </defs>
      <path d="M150 40 L60 240 H240 Z" fill="url(#luz)" className="acende" />
      <path d="M130 22 h40 l-6 18 h-28 z" stroke={G} strokeWidth={2.5} fill="rgba(12,14,20,.9)" {...f(0)} />
      <path d="M90 230 C 120 200, 130 170, 150 150 S 190 110, 200 90" stroke={G} strokeWidth={3} strokeDasharray="6 8" {...d(0.6, 1.4)} />
      <circle cx={200} cy={90} r={7} fill={G} {...f(1.8)} />
    </>);
    case "painel": return (<>
      <rect x={95} y={10} width={110} height={225} rx={18} stroke={G} strokeWidth={2.5} {...d(0, 0.9)} />
      <line x1={135} y1={22} x2={165} y2={22} stroke={G} strokeWidth={3} {...f(0.4)} />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} {...f(0.5 + i * 0.2)}>
          <rect x={108} y={40 + i * 38} width={84} height={30} rx={5} fill={i === 1 ? "rgba(255,184,0,.18)" : "rgba(255,255,255,.05)"} stroke={i === 1 ? G : L} strokeWidth={1.2} />
          <rect x={115} y={48 + i * 38} width={24 + ((i * 17) % 30)} height={5} rx={2} fill={i === 1 ? G : L} />
          <rect x={115} y={58 + i * 38} width={50} height={4} rx={2} fill={L} />
        </g>
      ))}
    </>);
    case "meses": case "datas": return (<>
      {Array.from({ length: 12 }, (_, i) => {
        const x = 30 + (i % 4) * 62, y = 20 + Math.floor(i / 4) * 75;
        const ouro = c === "datas" && [0, 2, 3, 5, 6, 7, 8, 9, 10, 11, 1].slice(0, 11).includes(i) && i !== 4;
        return (
          <g key={i} {...f(0.08 * i)}>
            <rect x={x} y={y} width={52} height={62} rx={7} fill={c === "meses" && i === 2 ? "rgba(255,184,0,.22)" : "rgba(20,24,36,.95)"} stroke={c === "meses" && i === 2 ? G : "rgba(255,184,0,.55)"} strokeWidth={1.6} />
            <rect x={x} y={y} width={52} height={13} rx={4} fill={c === "meses" && i === 2 ? G : "rgba(255,184,0,.35)"} />
            <text x={x + 26} y={y + 10} textAnchor="middle" fontSize={9} fontWeight={700} fill={c === "meses" && i === 2 ? "#08090d" : "rgba(255,255,255,.85)"}>{"JFMAMJJASOND"[i]}</text>
            {c === "meses" && [0, 1, 2].map((k) => <rect key={k} x={x + 8} y={y + 22 + k * 11} width={k === 1 ? 26 : 36} height={4} rx={2} fill="rgba(255,255,255,.3)" />)}
            {c === "datas" && ouro && <path className="estrela" style={{ animationDelay: `${0.6 + i * 0.12}s`, transformOrigin: `${x + 26}px ${y + 38}px` }}
              d={`M${x + 26} ${y + 24} l4 9 l10 1 l-7 7 l2 10 l-9 -5 l-9 5 l2 -10 l-7 -7 l10 -1 z`} fill={G} />}
          </g>
        );
      })}
    </>);
    case "preco": return (<>
      {[["R$ 29", 85, 0], ["R$ 44", 215, 0.25]].map(([t, x, dl]) => (
        <g key={t as string} className="balanca-tag" style={{ transformOrigin: `${x}px 40px`, animationDelay: `${dl}s` }}>
          <line x1={x as number} y1={10} x2={x as number} y2={60} stroke={L} strokeWidth={1.5} />
          <path d={`M${(x as number) - 52} 60 h104 v110 h-104 z`} fill="rgba(12,14,20,.9)" stroke={G} strokeWidth={2.5} />
          <circle cx={x as number} cy={78} r={5} stroke={G} strokeWidth={2} />
          <text x={x as number} y={135} textAnchor="middle" className="display" fontSize={36} fill={G}>{t}</text>
        </g>
      ))}
    </>);
    case "jantar": return (<>
      <circle cx={150} cy={130} r={78} stroke={L} strokeWidth={2} {...d(0)} />
      <circle cx={150} cy={130} r={56} stroke={G} strokeWidth={2.5} {...d(0.3)} />
      <path d="M48 70 v40 m-8 -40 v22 a8 8 0 0 0 16 0 v-22 M48 112 v80" stroke={G} strokeWidth={3} {...d(0.6)} />
      <path d="M252 70 c-14 10 -14 40 0 44 v78" stroke={G} strokeWidth={3} {...d(0.8)} />
    </>);
    case "esquece": return (<>
      <path d="M70 70 h160 a20 20 0 0 1 20 20 v60 a20 20 0 0 1 -20 20 h-100 l-30 26 v-26 h-30 a20 20 0 0 1 -20 -20 v-60 a20 20 0 0 1 20 -20 z" stroke={G} strokeWidth={2.5} className="some" />
      {[0, 1, 2].map((i) => <circle key={i} cx={120 + i * 30} cy={120} r={7} fill={G} className="some" style={{ animationDelay: `${0.2 * i}s` }} />)}
    </>);
    case "escolha": return (<>
      <line x1={150} y1={40} x2={150} y2={225} stroke={G} strokeWidth={3} {...d(0, 0.6)} />
      <path d="M110 225 h80" stroke={G} strokeWidth={3} {...d(0.2, 0.4)} />
      <g className="balanca" style={{ transformOrigin: "150px 60px" }}>
        <line x1={60} y1={60} x2={240} y2={60} stroke={G} strokeWidth={3} />
        <path d="M60 60 l-28 70 h56 z M240 60 l-28 70 h56 z" stroke={G} strokeWidth={2} />
        <path d="M32 130 a28 12 0 0 0 56 0 M212 130 a28 12 0 0 0 56 0" stroke={G} strokeWidth={2.5} />
      </g>
    </>);
    case "repetir": return (<>
      <path d="M220 130 A70 70 0 1 1 196 77" stroke={R} strokeWidth={5} className="gira" style={{ transformOrigin: "150px 130px" }} />
      <path d="M180 58 l22 16 l-22 14" stroke={R} strokeWidth={5} className="gira" style={{ transformOrigin: "150px 130px" }} />
      <text x={150} y={150} textAnchor="middle" className="display fi" fontSize={52} fill={G}>2027</text>
    </>);
  }
}

function Checklist({ ok }: { ok: boolean }) {
  const x = ok ? 75 : 20;
  return (
    <g>
      <rect x={x} y={40} width={150} height={180} rx={12} fill="rgba(12,14,20,.85)" stroke={ok ? G : L} strokeWidth={2} {...d(0, 0.8)} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={x + 20} y={72 + i * 45} width={20} height={20} rx={4} stroke={ok ? G : L} strokeWidth={2} {...f(0.3 + i * 0.15)} />
          <line x1={x + 54} y1={82 + i * 45} x2={x + 130} y2={82 + i * 45} stroke={L} strokeWidth={2} {...d(0.4 + i * 0.15, 0.5)} />
          {ok ? <path d={`M${x + 24} ${82 + i * 45} l5 5 l9 -10`} stroke={G} strokeWidth={3} {...d(0.8 + i * 0.35, 0.35)} />
            : <path d={`M${x + 24} ${82 + i * 45} l5 5 l9 -10`} stroke={G} strokeWidth={3} className="apaga" style={{ animationDelay: `${0.3 + i * 0.3}s` }} />}
        </g>
      ))}
    </g>
  );
}

function Bateria({ x, drena }: { x: number; drena?: boolean }) {
  return (
    <g>
      <rect x={x} y={60} width={44} height={140} rx={8} stroke={G} strokeWidth={2.5} {...d(0, 0.7)} />
      <rect x={x + 14} y={50} width={16} height={10} rx={2} fill={G} />
      <rect x={x + 6} y={66} width={32} height={128} rx={4} fill={drena ? R : G} className={drena ? "drena" : ""} style={{ transformOrigin: `${x + 22}px 194px` }} />
    </g>
  );
}
