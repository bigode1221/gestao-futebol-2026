import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

const TravelPreview=lazy(()=>import('./components/TravelPreview'));
const MatchPreview=lazy(()=>import('./components/MatchPreview'));
const params=new URLSearchParams(location.search);
const preview=params.get('cenas')==='viagem';
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary label="o aplicativo">
      <Suspense fallback={<div className="h-full flex items-center justify-center bg-[#090D16] text-slate-300 text-sm">Carregando painel…</div>}>{preview?<TravelPreview/>:params.get('teste')==='3d'?<MatchPreview/>:<App/>}</Suspense>
    </ErrorBoundary>
  </StrictMode>
);
