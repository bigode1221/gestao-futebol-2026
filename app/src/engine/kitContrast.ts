type Palette = { primaryColor: string; secondaryColor: string };
const PITCH = '#24543a';
const THIRD = ['#F8FAFC','#FACC15','#38BDF8','#0F172A','#F97316'];
export function safeKitColor(color: string): string {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(color)) return '#' + color.slice(1).split('').map(x=>x+x).join('').toUpperCase();
  return '#64748B';
}
function rgb(color: string) { return safeKitColor(color).slice(1).match(/../g)!.map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4); }
function lab(color: string) {
  const [r,g,b]=rgb(color), f=(v:number)=>v>.008856?Math.cbrt(v):7.787*v+16/116;
  const x=f((.4124564*r+.3575761*g+.1804375*b)/.95047), y=f(.2126729*r+.7151522*g+.072175*b), z=f((.0193339*r+.119192*g+.9503041*b)/1.08883);
  return [116*y-16,500*(x-y),200*(y-z)];
}
export function deltaE(a:string,b:string) { const x=lab(a),y=lab(b);return Math.hypot(...x.map((v,i)=>v-y[i])); }
export function luminance(color:string){const [r,g,b]=rgb(color);return .2126*r+.7152*g+.0722*b;}
export function contrast(a:string,b:string){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
export function kitStyle(color:string){const fill=safeKitColor(color);return {fill,stroke:contrast(fill,'#FFFFFF')>=contrast(fill,'#000000')?'#FFFFFF':'#000000',text:contrast(fill,'#FFFFFF')>=contrast(fill,'#000000')?'#FFFFFF':'#000000'};}
const visible=(color:string)=>deltaE(color,PITCH)>=32 && contrast(color,PITCH)>=1.45;
export function resolveMatchKitColors(home:Palette,away:Palette){
  const h=safeKitColor(home.primaryColor); // mantém identidade do mandante, com anel contrastante.
  const a=safeKitColor(away.primaryColor), second=safeKitColor(away.secondaryColor);
  const acceptable=(v:string)=>deltaE(h,v)>=32&&visible(v);
  const alternatives=THIRD.filter(acceptable);
  const selected=acceptable(a)?a:acceptable(second)?second:alternatives.sort((x,y)=>Math.min(deltaE(h,y),deltaE(y,PITCH))-Math.min(deltaE(h,x),deltaE(x,PITCH)))[0]??THIRD.slice().sort((x,y)=>deltaE(h,y)-deltaE(h,x))[0];
  return {homeKit:kitStyle(h),awayKit:kitStyle(selected)};
}
