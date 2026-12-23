// Tempo em passos do motor (0,25 s). O zero é o primeiro quadro da bola em voo.
// t, avanço do tornozelo, elevação, ângulo da chuteira, flexão, tronco, giro e braço.
const poses = [
  [-1.55,  .08, .04, -.10, .02, .15,  .05, -.05],
  [-1.00, -.32, .17, -.65, .04, .12,  .18,  .32],
  [ -.57, -.63, .47,-1.07, .07, .08,  .31,  .62],
  [ -.30, -.49, .29, -.98, .09, .16,  .26,  .44],
  [ -.10, -.09, .10, -.57, .09, .24,  .12,  .06],
  [    0,  .18, .03, -.13, .08, .27,  .00, -.23],
  [  .20,  .59, .19,  .10, .06, .29, -.19, -.61],
  [  .51,  .73, .51,  .39, .03, .25, -.31, -.85],
  [  .90,  .54, .35,  .21, .02, .17, -.25, -.64],
  [ 1.40,  .28, .08,  .07, .04, .14, -.08, -.24],
  [ 1.85,  .12, .01, -.04, .01, .12,  .00,  .00],
];
const ease=(t:number)=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};

// Interpolação cúbica com tangentes limitadas. A perna atravessa o contato
// em velocidade, sem parar entre as poses nem ultrapassar o ponto de retorno.
export function shotPose(t:number,foot:-1|1) {
  if(t<=poses[0][0]||t>=poses[poses.length-1][0])return;
  let i=0;
  while(t>poses[i+1][0])i++;
  const a=poses[i],b=poses[i+1],dt=b[0]-a[0],u=(t-a[0])/dt;
  function sample(j:number){
    function slope(k:number){
      if(!k||k===poses.length-1)return 0;
      const p=poses[k-1],q=poses[k],r=poses[k+1];
      const l=(q[j]-p[j])/(q[0]-p[0]),h=(r[j]-q[j])/(r[0]-q[0]);
      return l*h>0?2*l*h/(l+h):0;
    }
    return a[j]+(b[j]-a[j])*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*slope(i)-u*slope(i+1));
  }
  const weight=ease((t+1.55)/.92)*ease((1.85-t)/1.15);
  const drive=.25*t;
  return {foot,weight,drive,reach:sample(1),rise:sample(2),toe:sample(3),
    crouch:sample(4),tilt:sample(5),twist:foot*sample(6),arm:sample(7),
    plant:.19-drive,heel:.08*ease((t-.36)/.67)};
}
