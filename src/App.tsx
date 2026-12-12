import React, { Component, ErrorInfo, Suspense } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { RastreioPublico } from "@/components/RastreioPublico";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { ehChunkVelho, recarregarUmaVez } from '@/lib/chunk-velho';

// Turmas do Curso Gratuito que ganham domínio próprio (ex: turma48.semanadodespertar.online)
// apontam pra raiz do mesmo deploy -- sem isso, a raiz cairia no login do
// sistema em vez da página de captura. Genérico pra não precisar editar
// isto de novo a cada turma nova com subdomínio.
function RaizPorDominio() {
  const match = window.location.hostname.match(/^turma(\d+)\.semanadodespertar\.online$/);
  if (match) return <Navigate to={`/turma/${match[1]}${window.location.search}`} replace />;
  return <Index />;
}

// Code splitting: páginas públicas carregadas apenas quando acessadas
const TarefaPublica   = React.lazy(() => import("./pages/TarefaPublica"));
const ContratoPublico = React.lazy(() => import("./pages/ContratoPublico"));
const FormularioAluno = React.lazy(() => import("./pages/FormularioAluno"));
const MatriculaTimeComercial = React.lazy(() => import("./pages/MatriculaTimeComercial"));
const MatriculaNPS = React.lazy(() => import("./pages/MatriculaNPS"));
const PnlContrato = React.lazy(() => import("./pages/PnlContrato"));
const AreaMembros     = React.lazy(() => import("./pages/AreaMembros"));
const Checkout        = React.lazy(() => import("./pages/Checkout"));
const PagarParcela    = React.lazy(() => import("./pages/PagarParcela"));
const InscricaoFormacao = React.lazy(() => import("./pages/InscricaoFormacao"));
const LegalInstituto  = React.lazy(() => import("./pages/LegalInstituto"));
const LinkRedirect    = React.lazy(() => import("./pages/LinkRedirect"));
const PresencaPublica = React.lazy(() => import("./pages/PresencaPublica"));
const AtualizarDados   = React.lazy(() => import("./pages/AtualizarDados"));
const RevisaoAvaliacaoPublica = React.lazy(() => import("./pages/RevisaoAvaliacaoPublica"));
const AvaliacaoPublica = React.lazy(() => import("./pages/AvaliacaoPublica"));
const WebinarioCaptura  = React.lazy(() => import("./pages/webinario/WebinarioCaptura"));
const WebinarioObrigado = React.lazy(() => import("./pages/webinario/WebinarioObrigado"));
const WebinarioSala     = React.lazy(() => import("./pages/webinario/WebinarioSala"));
const WebinarioOferta   = React.lazy(() => import("./pages/webinario/WebinarioOferta"));
const WorkshopCaptura   = React.lazy(() => import("./pages/WorkshopCaptura"));
const WorkshopConfirmacao = React.lazy(() => import("./pages/WorkshopConfirmacao"));
const WorkshopCheckout  = React.lazy(() => import("./pages/WorkshopCheckout"));
const DivaCaptura      = React.lazy(() => import("./pages/DivaCaptura"));
const DivaConfirmacao  = React.lazy(() => import("./pages/DivaConfirmacao"));
const DivaTerapeutaPainel = React.lazy(() => import("./pages/DivaTerapeutaPainel"));
const TurmaCaptura     = React.lazy(() => import("./pages/turma/TurmaCaptura"));
const TurmaObrigado    = React.lazy(() => import("./pages/turma/TurmaObrigado"));
const NPACaptura       = React.lazy(() => import("./pages/npa/NPACaptura"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Fallback leve para Suspense
function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
    </div>
  );
}

// Error Boundary — captura erros de renderização e evita tela branca
interface EBState { error: Error | null }
class ErrorBoundary extends Component<{ children: React.ReactNode }, EBState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): EBState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (ehChunkVelho(error)) recarregarUmaVez();
    console.error("[ErrorBoundary]", error.message, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-8 text-center">
          <h2 className="text-xl font-semibold text-destructive">Algo deu errado</h2>
          <p className="text-muted-foreground text-sm max-w-md">{this.state.error.message}</p>
          <button
            onClick={() => this.setState({ error: null })}
            className="text-sm underline text-primary hover:opacity-80"
          >
            Tentar novamente
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster richColors position="top-right" />
      <ErrorBoundary>
        <BrowserRouter>
          <RastreioPublico />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Rotas públicas — sem autenticação */}
              <Route path="/forms/tarefa/:tarefaId" element={<TarefaPublica />} />
              <Route path="/presenca/:aulaId" element={<PresencaPublica />} />
              <Route path="/atualizar-dados/:alunoId" element={<AtualizarDados />} />
              <Route path="/revisao/:avaliacaoId" element={<RevisaoAvaliacaoPublica />} />
              <Route path="/prova/:avaliacaoId" element={<AvaliacaoPublica />} />
              <Route path="/formulario/:token"      element={<FormularioAluno />} />
              <Route path="/matricula/:vendedor"    element={<MatriculaTimeComercial />} />
              {/* Pré-matrícula: mesmo formulário, mas só boleto e com a 1ª
                  cobrança (entrada) programada pra uma data futura em vez de
                  cobrada na hora -- link separado de propósito, pra não
                  confundir com o link normal de pagamento no ato. */}
              <Route path="/pre-matricula/:vendedor" element={<MatriculaTimeComercial preMatricula />} />
              {/* Mentoria NPS (Numerologia): link próprio, formulário curto
                  (nome/whatsapp/email/CPF) -> PIX na hora. Assinatura (sem
                  wizard de 3 passos, sem N parcelas fixas) -- por isso é
                  componente separado, não um modo do MatriculaTimeComercial. */}
              <Route path="/matricula/nps"          element={<MatriculaNPS />} />
              <Route path="/pnl-contrato"           element={<PnlContrato />} />
              {/* Alias curto pra vendedor (ir.institutodespertamente.com.br/helen, /miguel) --
                  aponta pro mesmo componente que /matricula/:vendedor. Rota
                  dinâmica de 1 segmento só, então não conflita com as rotas
                  estáticas acima/abaixo (react-router v6 prioriza estáticas). */}
              <Route path="/:vendedor"              element={<MatriculaTimeComercial />} />
              <Route path="/assinar/:token"         element={<ContratoPublico />} />
              <Route path="/membros/:token"         element={<AreaMembros />} />
              <Route path="/comprar/:produtoId"     element={<Checkout />} />
              <Route path="/pagar/:token"           element={<PagarParcela />} />
              <Route path="/inscricao/:slug"        element={<InscricaoFormacao />} />
              <Route path="/politica-de-privacidade" element={<LegalInstituto />} />
              <Route path="/termos-de-uso"           element={<LegalInstituto />} />
              <Route path="/webinario/:slug"              element={<WebinarioCaptura />} />
              <Route path="/webinario/obrigado/:slug"     element={<WebinarioObrigado />} />
              <Route path="/webinario/sala/:sessionId"    element={<WebinarioSala />} />
              <Route path="/webinario/oferta/:slug"       element={<WebinarioOferta />} />
              <Route path="/turma/:slug"                  element={<TurmaCaptura />} />
              <Route path="/turma/:slug/obrigado"         element={<TurmaObrigado />} />
              <Route path="/npa/:slug"                    element={<NPACaptura />} />
              <Route path="/workshop/:slug"               element={<WorkshopCaptura />} />
              <Route path="/workshop/:slug/inscricao"     element={<WorkshopCheckout />} />
              <Route path="/workshop/confirmacao/:inscricaoId" element={<WorkshopConfirmacao />} />
              <Route path="/diva"                         element={<DivaCaptura />} />
              <Route path="/diva/confirmacao/:leadId"      element={<DivaConfirmacao />} />
              <Route path="/diva/terapeuta/:terapeutaId"   element={<DivaTerapeutaPainel />} />
              <Route path="/ir/:slug"               element={<LinkRedirect />} />
              {/* URL propria do Painel do CEO. Rota estatica, entao ganha do
                  curinga /:vendedor (react-router v6 prioriza estaticas). */}
              <Route path="/painel"                 element={<Index viewInicial="painel_ceo" />} />
              <Route path="/"                       element={<RaizPorDominio />} />
              <Route path="*"                       element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ErrorBoundary>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
