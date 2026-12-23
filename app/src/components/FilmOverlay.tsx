import type { RefObject } from 'react';
import { Captions, Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';

export function FilmOverlay({
  paused,onPause,onRestart,captions=true,onCaptions,
  location,
  speaker,
  caption,
  sound,
  onToggleSound,
  onSkip,
  skipLabel = 'Pular',
  progress,
}: {
  paused?:boolean;onPause?:()=>void;onRestart?:()=>void;captions?:boolean;onCaptions?:()=>void;
  location: string;
  speaker: string | undefined;
  caption: string;
  sound: boolean;
  onToggleSound: () => void;
  onSkip: () => void;
  skipLabel?: string;
  progress: RefObject<HTMLDivElement | null>;
}) {
  return (
    <>
      <div
        className="absolute inset-x-0 top-0 flex justify-between items-center px-[3%] py-[2%] gap-2"
        style={{ fontSize: 'clamp(10px,1.2cqw,17px)', textShadow: '0 1px 6px #000' }}
      >
        <b className="uppercase tracking-[.16em] truncate">{location}</b>
        <div className="flex items-center shrink-0 gap-1">
          {onRestart&&<button aria-label="Rever do início" className="rounded-full p-2 bg-black/60" onClick={onRestart}><RotateCcw size={17}/></button>}
          {onPause&&<button aria-label={paused?'Continuar cena':'Pausar cena'} className="rounded-full p-2 bg-black/60" onClick={onPause}>{paused?<Play size={17}/>:<Pause size={17}/>}</button>}
          {onCaptions&&<button aria-label="Legendas" aria-pressed={captions} className={'rounded-full p-2 bg-black/60 '+(captions?'text-amber-200':'text-slate-400')} onClick={onCaptions}><Captions size={17}/></button>}
          <button
            className="rounded-full p-2 bg-black/50 hover:bg-black/80"
            aria-label={sound ? 'Silenciar' : 'Ativar som'}
            onClick={onToggleSound}
          >
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            className="flex items-center rounded-full px-4 py-2 gap-2 bg-black/50 hover:bg-black/80"
            onClick={onSkip}
          >
            {skipLabel} <SkipForward size={16} />
          </button>
        </div>
      </div>
      {captions&&<div
        className="absolute inset-x-0 bottom-[max(7%,28px)] px-[4%] text-center text-balance drop-shadow-lg"
        style={{ textShadow: '0 2px 6px #000, 0 0 16px #000' }}
        aria-live="polite"
      >
        <div
          className="font-bold uppercase text-amber-200 tracking-[.18em] truncate mb-[.55%]"
          style={{ fontSize: 'clamp(10px,1.32cqw,19px)' }}
        >
          {speaker}
        </div>
        <p className="font-semibold leading-tight" style={{ fontSize: 'clamp(14px,2.22cqw,36px)' }}>
          {caption}
        </p>
      </div>}
      <div
        ref={progress}
        className="absolute inset-x-0 bottom-0 h-0.5 bg-amber-100/70 origin-left"
        style={{ transform: 'scaleX(0)' }}
      />
    </>
  );
}
