// GitHub Pages previously served a different career format on this origin.
// Keep those saves intact and keep the existing Android and local keys.
export function careerKey(key:string, host=typeof location==='undefined'?'':location.hostname){
  return host.endsWith('.github.io') ? key+'_partida3d' : key;
}
