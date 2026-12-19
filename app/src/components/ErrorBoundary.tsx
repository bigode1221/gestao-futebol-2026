import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
  label?: string;
}

interface ErrorBoundaryState {
  error: Error | null;
}

const CHUNK_RELOAD_KEY = 'gf_chunk_reload_v1';

export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err ?? '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError|dynamically imported module/i.test(msg);
}

/**
 * Envolve React.lazy com retry automático e recarga limpa (1x) quando um deploy novo substitui os hashes dos chunks.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  loader: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    try {
      const mod = await loader();
      try { sessionStorage.removeItem(CHUNK_RELOAD_KEY); } catch { /* ignore */ }
      return mod;
    } catch (firstError) {
      await new Promise((r) => setTimeout(r, 350));
      try {
        return await loader();
      } catch (secondError) {
        if (isChunkLoadError(secondError) && typeof window !== 'undefined') {
          try {
            const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
            if (Date.now() - last > 15_000) {
              sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
              window.location.reload();
              return new Promise<never>(() => {});
            }
          } catch { /* ignore */ }
        }
        throw secondError ?? firstError;
      }
    }
  });
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error) {
    if (isChunkLoadError(error) && typeof window !== 'undefined') {
      try {
        const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
        if (Date.now() - last > 15_000) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
        }
      } catch { /* ignore */ }
    }
  }

  handleRecover = () => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  render() {
    if (!this.state.error) return this.props.children;
    const chunkErr = isChunkLoadError(this.state.error);
    return (
      <div className="h-full w-full bg-[#090D16] text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#111929] border border-rose-500/60 rounded-2xl p-4 space-y-3 shadow-2xl">
          <div className="text-sm font-black text-rose-300">
            {chunkErr ? 'Nova versão disponível — recarregue o jogo' : `Ops! Erro ao abrir ${this.props.label ?? 'esta tela'}`}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {chunkErr
              ? 'Os arquivos do jogo foram atualizados enquanto esta aba estava aberta. Recarregue para carregar a versão nova (seu save continua intacto).'
              : 'O jogo bloqueou a tela preta e protegeu seu save. Você pode voltar ao painel ou recarregar.'}
          </p>
          {!chunkErr && (
            <pre className="text-[10px] text-rose-200 bg-[#090D16] border border-slate-800 rounded-lg p-2 overflow-auto max-h-28 whitespace-pre-wrap break-words">
              {this.state.error.message || String(this.state.error)}
            </pre>
          )}
          <div className="flex gap-2">
            {this.props.onReset && !chunkErr && (
              <button
                type="button"
                onClick={this.handleRecover}
                className="flex-1 py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
              >
                Voltar ao jogo
              </button>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="flex-1 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-xs cursor-pointer"
            >
              Recarregar página
            </button>
          </div>
        </div>
      </div>
    );
  }
}
