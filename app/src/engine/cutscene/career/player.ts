import {playerCutout,terrace} from './cast';
import type {ClubBrandInfo} from '../../characterTextures';
import type {VenuePlan} from '../../venue/model';
import type {Club} from '../../types';
import type {CareerScene} from '../../careerScenes';
import {playerLook} from '../../playerLook';
import {badge,ease,flag,glow,gradient,label,layer,path,random,rect,spot,zoom,type Ctx} from './art';

type Athlete=NonNullable<CareerScene['player']>;

function shirt(c:Ctx,club:Club,p:Athlete,wave:number){
  const base=club.primaryColor,trim=club.secondaryColor;
  const ink=parseInt(base.slice(1,3),16)*.3+parseInt(base.slice(3,5),16)*.6+parseInt(base.slice(5),16)*.1>160?'#0c1529':'#fffcef';
  // Rotate the cuff with the upper arm, keeping the shoulder seam attached.
  function sleeve(x:number,y:number,downX:number,downY:number){
    const a=(1-wave)*1.84;
    const u=93+x*Math.cos(a)-y*Math.sin(a),v=46+x*Math.sin(a)+y*Math.cos(a);
    const rest=1-ease(wave*2);
    const atRest=1.84;
    return (u+rest*(downX-93-x*Math.cos(atRest)+y*Math.sin(atRest)))+' '+
      (v+rest*(downY-46-x*Math.sin(atRest)-y*Math.cos(atRest)));
  }
  const arm= 'L'+sleeve(93,2,92,147)+' L'+sleeve(43,-67,147,125)+' Q95 16 84 15';
  const body='M-43 0 Q-86 12 -105 27 Q-122 43 -147 125 L-92 147 L-85 128 Q-77 220 -91 309 Q0 321 91 309 Q79 201 87 136 L'+(87+wave*27)+' '+(134-wave*19)+' '+arm+' Q81 14 43 0 Q0 18 -43 0Z';
  path(c,body,base);
  c.save();c.clip(new Path2D(body));
  for(let x=-150;x<151;x+=6)rect(c,x,0,2,320,'#ffffff0a');
  path(c,'M-147 104 L-87 125 L-89 148 L-149 128Z M-92 34 Q-66 121 -83 181 L-72 314 L-96 321Z',trim);
  path(c,'M'+sleeve(93,2,92,147)+' L'+sleeve(43,-67,147,125)+' L'+sleeve(27,-55,139,106)+' L'+sleeve(77,14,86,126)+'Z',trim);
  path(c,'M-108 30 L-37 1 M-106 36 L-33 6 M38 1 L96 24 M36 6 L98 30',trim,3);
  path(c,'M-51 -5 Q0 49 52 -5Z',trim);
  path(c,'M-48 0 Q0 45 48 0 M-140 104 L-81 126','#ffefcc90',1.4);
  const surname=p.name.trim().split(/\s+/).at(-1)!.toUpperCase();
  label(c,surname,0,68,27,ink,141,'900');
  if(p.shirtNumber)label(c,String(p.shirtNumber),0,205,151,ink,131,'900');
  else badge(c,club,0,148,92);
  path(c,'M-126 75 L-90 34 L-110 75 L-91 64 L-141 109Z M-115 124 Q-85 96 -97 60 L-82 78 L-72 143 L-43 186 L-80 158 L-64 206 L-85 191Z M88 50 L108 134 L84 197 L49 223 L75 186 L55 199 Q83 149 88 50 M-96 251 L35 224 L-60 254 L13 251 L-84 278Z','#060c263d');
  path(c,'M-99 47 L-83 31 L-94 78 M-69 44 L-28 27 L-37 38 M44 66 L99 21 L78 49 M19 257 L86 221 L89 236 M-59 184 L-15 208 L-51 197','#ffffff1c');
  rect(c,-150,-24,350,350,gradient(c,-132,0,122,18,'#070e2773','#02082142','#02071710','#080b1830','#01081a84'));
  rect(c,-150,-24,350,360,gradient(c,0,-14,0,285,'#ffca6d48','#00000000','#0a102526','#030716bb'));
  c.restore();
  path(c,body,'#ffe6a85c',1.7);
}
export function athlete(c:Ctx,club:Club,p:Athlete,t:number){
  const look=playerLook(p);
  const skin=gradient(c,-41,0,43,0,'#ffcf92',look.skin,'#41212a','#271923',look.skin);
  c.save();c.translate(464+Math.sin(t*1.7)*3,255+Math.sin(t*2)*2);
  const wave=ease((t-1.4)/1.65);
  c.rotate(-.036*wave);c.scale(1.05,1.05);
  path(c,'M-139 118 Q-150 150 -148 210 L-154 299 H-104 Q-104 187 -92 131Z',look.skin);
  // Shoulder, elbow and wrist rotate about their joints.
  c.save();c.translate(93,46);c.rotate((1-wave)*1.84);
  path(c,'M28 -35 Q61 -46 88 -72 L124 -44 Q98 -10 66 21 L43 34Z',look.skin);
  path(c,'M64 9 L117 -60 L127 -45 L99 -2 L51 31Z','#170b1c77');
  path(c,'M27 -32 L104 -82 L70 -50Z','#ffd591');
  c.save();c.translate(104,-58);c.rotate((1-wave)*.61);
  path(c,'M-22 1 Q-24 -28 -16 -61 L-13 -119 L11 -121 Q25 -53 22 7 Q15 26 -22 8Z',gradient(c,-21,0,22,0,'#ffcc89',look.skin,'#63372e','#2d1c26'));
  c.translate(0,-112);c.rotate(-.14+.22*Math.sin(t*5)*wave);
  path(c,'M-12 4 C-16 -11 -24 -16 -26 -25 Q-27 -31 -21 -28 L-13 -19 L-19 -51 Q-18 -57 -14 -53 L-6 -31 L-8 -59 Q-5 -65 -2 -59 L1 -32 L3 -58 Q6 -63 9 -57 L8 -30 L14 -49 Q18 -53 19 -47 L16 -21 Q17 -11 10 4Z',look.skin);
  path(c,'M-12 4 C-16 -11 -24 -16 -26 -25 Q-27 -31 -21 -28 L-13 -19 L-19 -51 Q-18 -57 -14 -53 L-6 -31 L-8 -59 Q-5 -65 -2 -59 L1 -32 L3 -58 Q6 -63 9 -57 L8 -30 L14 -49 Q18 -53 19 -47 L16 -21 Q17 -11 10 4','#ffe3aa',1.4);
  path(c,'M-14 0 Q-5 -10 1 -25 L4 -10 L14 -19 L11 6Z','#55273180');
  rect(c,-14,2,28,13,'#ece4cf',3);rect(c,-14,10,28,3,'#bab4a5');
  c.restore();c.restore();
  path(c,'M-29 -52 Q-21 -10 -45 9 Q0 35 44 6 Q23 -6 29 -52Z',skin);
  c.save();c.translate(0,-51);c.rotate(.075*Math.sin(t*1.4));
  spot(c,-36,0,8,skin,14);spot(c,36,0,8,skin,14);
  spot(c,0,-9,38,skin,49);
  path(c,'M-35 0 Q-46 -55 -19 -59 Q-5 -69 26 -56 Q43 -48 36 -1 L29 12 L24 22 Q1 18 -25 22 L-34 2Z',look.hair);
  const rand=random(look.seed);
  for(let i=0;i<80;i++){
    const a=rand()*Math.PI;
    spot(c,32*Math.cos(a),-25-31*Math.sin(a),3+rand()*(look.hairStyle===1?10:5),look.hair);
  }
  path(c,'M-36 -10 Q-45 -53 -8 -62 Q-41 -47 -36 -10 M20 -59 Q44 -46 36 -17 Q40 -41 20 -59','#ffeeac91');
  path(c,'M-35 -23 Q0 -35 37 -24 L27 15 Q0 34 -28 17Z',gradient(c,0,-28,0,25,'#00000000','#0c101acc','#0c101a33'));
  c.restore();
  shirt(c,club,p,wave);
  c.restore();
}
export function locker(c:Ctx,club:Club,p:Athlete){
  rect(c,0,0,960,540,gradient(c,0,0,0,540,'#020816','#3c4651','#121926'));
  for(const x of [66,480,894]){
    c.save();c.translate(x,0);
    rect(c,-206,32,412,497,'#030914',6);
    rect(c,-194,95,388,420,gradient(c,-194,0,194,0,'#0b1222','#44505d','#081223'));
    rect(c,-194,134,388,8,gradient(c,0,134,0,142,'#e4e1d2','#46505d','#101627'));
    rect(c,-187,98,374,5,'#ffe7a9');
    label(c,x===480?p.name.toUpperCase():club.name.toUpperCase(),0,76,19,'#ffeacc',275);
    rect(c,-23,86,46,2,club.primaryColor);
    if(x===480){
      path(c,'M-10 139 Q-10 121 3 127 Q16 132 0 147 V159 L-98 199 H98 L0 159','#d1b385',5);
      c.save();c.translate(0,169);c.scale(1.17,1.17);shirt(c,club,p,0);c.restore();

    } else {
      rect(c,-108,163,216,280,'#090d17',22);badge(c,club,0,231,68);
      rect(c,-196,0,392,540,'#03091899');
    }
    glow(c,0,106,220,'#ffc779',.34,102);c.restore();
  }
}
export function stadium(c:Ctx,club:ClubBrandInfo,venue?:VenuePlan){
  const rand=random(1891);
  rect(c,0,0,960,540,gradient(c,0,0,0,430,'#071024','#284471','#ca7161'));
  const arc=(x:number)=>-90*((x-480)/480)**2;
  path(c,'M0 60 Q480 240 960 60 V415 H0Z','#101623');
  for(let tier=0;tier<3;tier++){
    const h=154+tier*75;
    const density=venue?3800+venue.facilities.stadium.level*350+venue.projects.north.level*250:5300;
    for(let i=0;i<density;i++){
      const x=rand()*960,y=h+arc(x)+rand()*55;
      if((x+15*tier)%136<8)continue;
      const color=rand()<.45?club.primaryColor:rand()<.26?club.secondaryColor:'#454254';
      rect(c,x,y,2+rand()*3,4+2*rand(),color);
      rect(c,x+.6,y-2,2,2,rand()<.66?'#10101c':'#bd9879');
    }
    c.save();c.translate(0,h);
    path(c,'M0 -90 Q480 90 960 -90','#d8d5ce88',2);
    path(c,'M0 -27 Q480 153 960 -27',club.primaryColor,10);
    path(c,'M0 -28 Q480 152 960 -28','#ffe9cb',1);
    c.restore();
  }
  rect(c,0,112,960,285,gradient(c,0,112,0,397,'#11183145','#0c142999','#050b19a6'));
  for(let i=0;i<600;i++){
    const x=rand()*960,y=155+arc(x)+196*rand();
    spot(c,x,y,rand()*1.5,'#fffed6');if(i%8===0)glow(c,x,y,7,'#ffe5b7',.44);
  }
  path(c,'M0 376 Q480 409 960 376 V540 H0Z',gradient(c,0,378,0,540,'#86b264','#325847','#071829'));
  path(c,'M0 386 Q480 420 960 386 M0 456 H960','#e3e4bb',3);
  for(let x=0;x<960;x+=120){
    rect(c,x,353,118,24,club.primaryColor);
    label(c,club.shortName,x+59,370,14,'#fff');
  }
  if(venue?.projects.roof.level){
    path(c,'M0 0 H960 V13 Q480 203 0 13Z','#11192b');
    path(c,'M0 13 Q480 203 960 13 M0 8 Q480 198 960 8','#9cadc5',2);
  }
  if(venue?.projects.hospitality.level){
    for(let i=0;i<11;i++)rect(c,613+i*21,94+arc(613+i*21),18,17,'#ffdb94',1);
  }
  if(venue?.projects.north.remaining)path(c,'M887 119 V26 H943 M887 39 L914 26 M935 26 V49','#e6a041',3);
  for(const x of [9,160,316,645,801,951]){
    const y=121+arc(x);c.save();c.translate(x,y);c.rotate((480-x)*.00075);
    rect(c,-50,-17,100,30,'#062032');
    for(let i=0;i<30;i++)rect(c,-48+i%10*9.7,-15+Math.floor(i/10)*9,8,7,'#fffee8',1);
    glow(c,0,0,162,'#b3dfff',venue?.projects.lighting.level ? .72 : .6,141);glow(c,0,0,117,'#fbf7d2',.8,38);glow(c,0,0,300,'#b4dbff',.42,3);
    c.restore();
  }
  glow(c,480,226,420,'#ffc48a',.38,199);
}
export function wavingStands(c:Ctx,club:ClubBrandInfo,t:number){
    terrace(c,club,t,0,960,290,17,.39,4);
    terrace(c,club,t,0,960,332,13,.49,7);
    for(const [x,y,w] of [[22,222,117],[169,270,80],[315,296,44],[695,274,63],[851,198,114],[772,307,41]])
      flag(c,club,x,y,w,x<480?-.25:.22,t,343-y);
    const rand=random(91);
    for(let i=0;i<110;i++){
      const x=rand()*960,y=150+rand()*185;
      if(Math.sin(t*5+i*63)>.87)glow(c,x,y,13,'#d6ecff',.92);
    }
}
export function farewell(c:Ctx,club:Club,p:Athlete){
  const stands=layer(c,b=>stadium(b,club));
  return (t:number)=>{
    zoom(c,1+t*.008);
    stands();
    wavingStands(c,club,t);
    c.save();zoom(c,.78+.22*ease(t/2.5),470,440);
    if(t<3.45)athlete(c,club,p,t);
    else{
      const u=t-3.45;
      zoom(c,1.01+ease(u/3.5)*.10,480,168);
      playerCutout(c,club,p,u,480,212,1.75,'wave');
      if(u>2.15){
        c.globalAlpha=ease((u-2.15)/.6);
        terrace(c,club,t,-35,283,427,2,1.18,1,true);
        terrace(c,club,t,721,270,411,2,1.2,6,true);
      }
    }
    c.restore();
    const open=ease(t/2.38);
    if(open<1){
      c.save();zoom(c,1+open*1.92);
      path(c,'M0 0 H960 V540 H738 V102 H222 V540 H0Z','#060918');
      for(const mirror of [false,true]){
        c.save();if(mirror){c.translate(960,0);c.scale(-1,1);}
        path(c,'M0 0 L222 102 V540 H0Z','#151b2a');
        path(c,'M0 324 L222 285 V324 L0 422Z',club.primaryColor);
        path(c,'M0 71 L222 134 M0 91 L222 141','#dae7e0',3);
        c.restore();badge(c,club,mirror?859:101,229,99);
      }
      glow(c,480,186,392,'#fff0d1',.32*(1-open),180);c.restore();
    }
  };
}
