import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary label="o aplicativo">
      <Suspense fallback={<div className="h-full flex items-center justify-center bg-[#090D16] text-slate-300 text-sm">Carregando painel…</div>}><App /></Suspense>
    </ErrorBoundary>
  </StrictMode>
);
