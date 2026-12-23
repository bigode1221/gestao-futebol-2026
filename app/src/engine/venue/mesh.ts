export type V3 = [number, number, number];
export type RGB = [number, number, number];
export const color = (hex: string): RGB => {
  const value = /^#[\da-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0x63858b;
  return [((value >>> 16) & 255) / 255, ((value >>> 8) & 255) / 255, (value & 255) / 255];
};
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit = (a: V3): V3 => {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};
export const tint = (c: RGB, factor: number): RGB => c.map(v => Math.min(1, v * factor)) as RGB;
const light = unit([-.52, .87, -.34]);

/** Interleaved world position and baked face color. One upload for all static geometry. */
export class Mesh {
  readonly vertices: number[] = [];
  triangle(a: V3, b: V3, c: V3, rgb: RGB, unlit = false) {
    const l = unlit ? 1 : .73 + .27 * Math.max(0, dot(unit(cross(sub(b,a),sub(c,a))), light));
    for (const v of [a,b,c]) this.vertices.push(v[0], v[1], v[2], rgb[0]*l, rgb[1]*l, rgb[2]*l);
  }
  quad(a: V3, b: V3, c: V3, d: V3, rgb: RGB, unlit = false) {
    this.triangle(a,b,c,rgb,unlit);
    this.triangle(a,c,d,rgb,unlit);
  }
  flat(x: number, z: number, w: number, d: number, y: number, c: RGB) {
    this.quad([x,y,z],[x,y,z+d],[x+w,y,z+d],[x+w,y,z],c,true);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: RGB, top = c) {
    const X=x+w,Y=y+h,Z=z+d;
    const a:V3=[x,y,z], b:V3=[X,y,z], e:V3=[x,y,Z], f:V3=[X,y,Z];
    const aa:V3=[x,Y,z], bb:V3=[X,Y,z], ee:V3=[x,Y,Z], ff:V3=[X,Y,Z];
    this.quad(aa,ee,ff,bb,top);
    this.quad(a,aa,bb,b,c); this.quad(b,bb,ff,f,c);
    this.quad(f,ff,ee,e,c); this.quad(e,ee,aa,a,c);
  }
  beam(a: V3, b: V3, r: number, c: RGB, endRadius = r, sides = 5) {
    const axis = unit(sub(b,a)), u = unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])), v=cross(axis,u);
    const point = (at:V3, angle:number, radius:number):V3 => {
      const cs=Math.cos(angle)*radius, sn=Math.sin(angle)*radius;
      return [at[0]+u[0]*cs+v[0]*sn,at[1]+u[1]*cs+v[1]*sn,at[2]+u[2]*cs+v[2]*sn];
    };
    for(let i=0;i<sides;i++){
      const t=i*2*Math.PI/sides, next=(i+1)*2*Math.PI/sides;
      const p=point(a,t,r), q=point(a,next,r), h=point(b,t,endRadius), k=point(b,next,endRadius);
      this.quad(p,h,k,q,c); this.triangle(b,k,h,c);
    }
  }
  // Interpola a iluminação nos vértices sem aumentar o formato do buffer WebGL.
  smoothBand(a:V3[],b:V3[],shades:number[],c:RGB){
    const put=(p:V3,k:number)=>this.vertices.push(p[0],p[1],p[2],c[0]*k,c[1]*k,c[2]*k);
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      put(a[i],shades[i]);put(b[i],shades[i]);put(b[j],shades[j]);
      put(a[i],shades[i]);put(b[j],shades[j]);put(a[j],shades[j]);
    }
  }
  limb(a:V3,b:V3,r:number,end:number,c:RGB,sides:number){
    const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);
    const start:V3[]=[],finish:V3[]=[],shades:number[]=[];
    for(let i=0;i<sides;i++){
      const t=i*2*Math.PI/sides,cs=Math.cos(t),sn=Math.sin(t);
      const n:V3=[u[0]*cs+v[0]*sn,u[1]*cs+v[1]*sn,u[2]*cs+v[2]*sn];
      start.push([a[0]+n[0]*r,a[1]+n[1]*r,a[2]+n[2]*r]);
      finish.push([b[0]+n[0]*end,b[1]+n[1]*end,b[2]+n[2]*end]);
      shades.push(.84+.22*dot(n,light));
    }
    this.smoothBand(start,finish,shades,c);
    for(let i=0;i<sides;i++)this.triangle(b,finish[(i+1)%sides],finish[i],c);
  }
  ellipsoid(at:V3, r:V3, c:RGB, sides=8, rows=5) {
    const pt = (lat:number,lon:number):V3 => [
      at[0]+r[0]*Math.sin(lat)*Math.cos(lon),at[1]+r[1]*Math.cos(lat),at[2]+r[2]*Math.sin(lat)*Math.sin(lon),
    ];
    for(let i=0;i<rows;i++) for(let j=0;j<sides;j++){
      const a=i*Math.PI/rows,b=(i+1)*Math.PI/rows,u=j*2*Math.PI/sides,v=(j+1)*2*Math.PI/sides;
      this.quad(pt(a,u),pt(a,v),pt(b,v),pt(b,u),c);
    }
  }
  floats() { return new Float32Array(this.vertices); }
}

export function cameraMatrix(eye:V3,target:V3,aspect:number,fov:number) {
  const back=unit(sub(eye,target)), right=unit(cross([0,1,0],back)), up=cross(back,right);
  const view=[right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,-dot(right,eye),-dot(up,eye),-dot(back,eye),1];
  const scale=1/Math.tan(fov*Math.PI/360), near=.8, far=720;
  const projection=[scale/aspect,0,0,0,0,scale,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0];
  const out=new Float32Array(16);
  for(let col=0;col<4;col++) for(let row=0;row<4;row++){
    for(let k=0;k<4;k++) out[col*4+row]+=projection[k*4+row]*view[col*4+k];
  }
  return out;
}

export function project(matrix:Float32Array,p:V3,width:number,height:number) {
  const [x,y,z]=p,m=matrix;
  const w=m[3]*x+m[7]*y+m[11]*z+m[15];
  if(w<=0)return null;
  return {
    x:(.5+(m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5)*width,
    y:(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*height,
    depth:w,
  };
}
