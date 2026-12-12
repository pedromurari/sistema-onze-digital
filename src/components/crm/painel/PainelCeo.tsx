import { useState } from 'react';
import Home from './Home';
import Frente from './Frente';
import Agenda from './Agenda';
import Decisoes from './Decisoes';
import Escritorio from './Escritorio';

/**
 * Painel do CEO dentro do CRM.
 *
 * 11/12/2026: o painel era um app Vite separado (`apps/painel-ceo/`) que só
 * rodava em localhost, porque o token da Vercel não cria projeto novo. Em vez de
 * insistir num deploy próprio, ele virou um módulo do CRM — que já está no ar e
 * onde o Pedro entra todo dia. O app original continua existindo; este é um port.
 *
 * O que mudou do original: o CRM não navega por URL, o módulo logado é um estado
 * só. Então as rotas do react-router viraram estado local aqui — abas no topo, e
 * a tela de Frente abre pelo slug guardado em `frenteAberta`, não por `/frente/:slug`.
 * Login e checagem de permissão saíram: o CRM já autentica, e a view é admin-only
 * (a RLS por `painel_ceo` continua valendo no banco).
 *
 * 11/12/2026 (noite): a aba Agentes saiu e deu lugar ao Escritório. O CEO nao
 * queria ler uma lista de agentes, queria andar pelo escritorio e parar em cada
 * departamento -- entao a planta do predio e a primeira aba, e o detalhe de cada
 * agente passou pra reuniao da sala, onde ele de fato mexe.
 */

type Aba = 'escritorio' | 'inicio' | 'agenda' | 'decisoes';

const ABAS: { chave: Aba; rotulo: string }[] = [
  { chave: 'escritorio', rotulo: 'Escritório' },
  { chave: 'inicio', rotulo: 'Início' },
  { chave: 'agenda', rotulo: 'Minha agenda' },
  { chave: 'decisoes', rotulo: 'Decisões' },
];

export function PainelCeo() {
  const [aba, setAba] = useState<Aba>('escritorio');
  const [frenteAberta, setFrenteAberta] = useState<string | null>(null);

  function trocarAba(nova: Aba) {
    // Sair da aba Início fecha a frente, senão voltar pra ela cairia numa frente
    // que o CEO já tinha deixado para trás.
    setFrenteAberta(null);
    setAba(nova);
  }

  // O painel foi desenhado escuro e o CRM é claro. Em vez de reescrever as telas,
  // o módulo carrega a própria casca escura — assim as classes do original valem.
  return (
    <div className="min-h-full bg-[#0a1020] text-slate-300">
      <header className="border-b border-white/5 bg-[#0a1020]/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-1 px-5 py-3">
          <span className="mr-5 text-sm font-semibold tracking-wide text-amber-300">
            Painel do CEO
          </span>
          {ABAS.map((a) => (
            <button
              key={a.chave}
              onClick={() => trocarAba(a.chave)}
              className={`rounded-md px-3 py-1.5 text-sm transition ${
                aba === a.chave ? 'bg-white/10 text-slate-100' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {a.rotulo}
            </button>
          ))}
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-7">
        {aba === 'escritorio' && <Escritorio />}
        {aba === 'inicio' &&
          (frenteAberta ? (
            <Frente slug={frenteAberta} onVoltar={() => setFrenteAberta(null)} />
          ) : (
            <Home onAbrirFrente={setFrenteAberta} onVerDecisoes={() => trocarAba('decisoes')} />
          ))}
        {aba === 'agenda' && <Agenda />}
        {aba === 'decisoes' && <Decisoes />}
      </div>
    </div>
  );
}
