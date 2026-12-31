import {useCallback,useEffect,useRef,useState} from 'react';

export function useCleanPitch(interrupted:boolean){
  const field=useRef<HTMLDivElement>(null);
  const [clean,setClean]=useState(false),[controls,setControls]=useState(false);
  const [score,setScore]=useState(false);
  const timer=useRef<number|undefined>(undefined),native=useRef(false);
  const show=useCallback(()=>{
    window.clearTimeout(timer.current);
    setControls(true);
    timer.current=window.setTimeout(()=>setControls(false),3000);
  },[]);
  const close=useCallback(()=>{
    setClean(false);
    window.clearTimeout(timer.current);
    if(document.fullscreenElement===field.current && document.fullscreenElement)
      void document.exitFullscreen().catch(()=>{});
    if(history.state?.gfClean)history.back();
  },[]);
  const open=()=>{
    const node=field.current;
    if(!node)return;
    native.current=false;
    setClean(true);
    setControls(false);
    // O CSS também ocupa a janela nas WebViews sem tela cheia nativa.
    try{history.pushState({...history.state,gfClean:true},'');}catch{}
    if(node.requestFullscreen)void node.requestFullscreen().catch(()=>{});
  };
  useEffect(()=>{
    if(!clean)return;
    if(interrupted){close();return;}
    const change=()=>{
      if(document.fullscreenElement===field.current)native.current=true;
      else if(native.current)close();
    };
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape')close();
      else if(e.key==='Tab'||e.code==='Space')show();
    };
    change();
    document.addEventListener('fullscreenchange',change);
    window.addEventListener('keydown',key);
    window.addEventListener('popstate',close);
    return ()=>{
      window.clearTimeout(timer.current);
      document.removeEventListener('fullscreenchange',change);
      window.removeEventListener('keydown',key);
      window.removeEventListener('popstate',close);
    };
  },[clean,interrupted,close,show]);
  return {field,clean,controls,show,open,close,score,setScore};
}
