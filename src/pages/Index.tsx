import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { LeadsProvider } from '@/contexts/LeadsContext';
import { LoginPage } from '@/components/crm/LoginPage';
import { CRMLayout } from '@/components/crm/CRMLayout';
import { ParceiroPortal } from '@/components/crm/ParceiroPortal';
import { Loader2 } from 'lucide-react';
import React from 'react';
import type { AppView } from '@/lib/access-control';
import { ehChunkVelho, recarregarUmaVez } from '@/lib/chunk-velho';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
  constructor(props: any) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { if (ehChunkVelho(error)) recarregarUmaVez(); }
  render() {
    if (this.state.error) {
      // Log completo apenas no console — nunca exibir stack trace ao usuário final
      console.error('[ErrorBoundary]', this.state.error);
      const isDev = import.meta.env.DEV;
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-8">
          <div className="max-w-lg w-full space-y-4 text-center">
            <p className="text-xl font-bold text-red-600">Algo deu errado</p>
            <p className="text-muted-foreground text-sm">
              Ocorreu um erro inesperado. Por favor, recarregue a página.
              Se o problema persistir, entre em contato com o suporte.
            </p>
            {isDev && (
              <pre className="text-xs text-left bg-muted p-4 rounded overflow-auto max-h-48 text-red-700">
                {this.state.error.message}
              </pre>
            )}
            <button onClick={() => window.location.reload()} className="px-4 py-2 bg-primary text-white rounded">
              Recarregar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppContent({ viewInicial }: { viewInicial?: AppView }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  if (user.tipo === 'parceiro') return <ParceiroPortal />;

  return (
    <LeadsProvider>
      <CRMLayout viewInicial={viewInicial} />
    </LeadsProvider>
  );
}

// `viewInicial` existe para dar URL propria a um modulo (ex: /painel). O CRM
// navega por estado, nao por rota, entao sem isto nao ha link que abra uma tela
// especifica -- so entrar e clicar no menu.
const Index = ({ viewInicial }: { viewInicial?: AppView } = {}) => (
  <ErrorBoundary>
    <AuthProvider>
      <AppContent viewInicial={viewInicial} />
    </AuthProvider>
  </ErrorBoundary>
);

export default Index;
