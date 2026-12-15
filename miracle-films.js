// Original animated tableaux. The normalized clock also drives deterministic replays.
export const films={
 inannaProtection:['#170f32','#874367','#ffc35e','Inanna’s protection'],
 relicAwakening:['#031629','#096574','#64f7e9','Awakening of the deep'],
 earthMemory:['#241328','#ae5034','#ffd198','Memory of the earth'],
 cat:['#171638','#605181','#ffcb7a','The divine cat'],
 rain:['#08152f','#386686','#91ecff','Heavenly rain'],
 abundance:['#29192b','#ad4925','#ffdc72','Abundance'],
 bless:['#22133c','#a45773','#ffe3a2','Blessing'],
 fertility:['#082e34','#648148','#ffdf77','Breath of the earth'],
 richCatch:['#051e39','#087d8d','#bbf5e1','Bountiful catch'],
 inspiration:['#29112b','#b44628','#ffb751','Hands of the creator'],
 haste:['#132b46','#2b858b','#fce6ae','Favorable wind'],
 revelation:['#101432','#523984','#f1c6ff','Revelation'],
 peace:['#251934','#a06683','#ffdeba','Quiet hearts'],
 sunlight:['#462035','#db6127','#fff8aa','Golden radiance'],
 healing:['#18293d','#ab6050','#ffde97','Call of new residents'],
 stars:['#050d23','#283873','#acdfff','Wisdom of the stars'],
 shaping:['#32192a','#a4422e','#ffd194','Command the clay']
};
const tau=2*Math.PI,{sin,cos,pow}=Math;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const rnd=n=>{const x=sin(n*123.456+42)*23565;return x-Math.floor(x);};
const textures=new WeakMap();
function patina(c){
 if(!textures.has(c)){
  const tile=c.canvas.ownerDocument.createElement('canvas');tile.width=tile.height=192;
  const g=tile.getContext('2d'),im=g.createImageData(192,192);
  for(let i=0;i<im.data.length;i+=4){
   im.data[i]=im.data[i+1]=im.data[i+2]=rnd(i)>.52?255:0;im.data[i+3]=rnd(i+1)*17;
  }
  g.putImageData(im,0,0);textures.set(c,c.createPattern(tile,'repeat'));
 }
 return textures.get(c);
}
export function paintMiracle(c,id,t,title){
 const [night,dusk,gold]=films[id],ink='#100f20',ivory='#fff4d1',W=1280,H=720;
 const rise=ease((t-.05)/.46),power=ease((t-.27)/.32),pulse=sin(Math.PI*clamp((t-.25)/.72));
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const path=(d,fill,stroke,width=2)=>{
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p);}
 };
 const at=(x,y,scale,angle,draw)=>{c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);draw();c.restore();};
 const oval=(x,y,w,h,color,angle=0)=>{c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fillStyle=color;c.fill();};
 const ring=(x,y,r,color,width=1,ratio=1)=>{c.beginPath();c.ellipse(x,y,r,r*ratio,0,0,tau);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 const gradient=(x,y,X,Y,...colors)=>{const g=c.createLinearGradient(x,y,X,Y);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;};
 const shine=(x,y,r,color)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');rect(x-r,y-r,r*2,r*2,g);};
 const star=(x,y,r,color,n=4,a=0)=>{
  let d='';for(let i=0;i<n*2;i++){const u=a+i*Math.PI/n,l=i%2?r*.24:r;d+=(i?'L':'M')+(x+l*cos(u))+' '+(y+l*sin(u));}path(d+'Z',color);
 };
 const ripple=(x,y,w,phase)=>{
  for(let j=0;j<4;j++){const f=(t*2+j/4+phase)%1;c.save();c.globalAlpha*=(1-f)*.8;ring(x,y,1+w*f,gold,2,.14);c.restore();}
 };
 const grain=(x,y,h,angle)=>{
  at(x,y,h/100,angle,()=>{
   path('M0 0 Q-3 -38 0 -95 M0 -32 Q-26 -45 -22 -64 M0 -16 Q22 -35 24 -57',null,gold,2);
   for(let j=0;j<6;j++)for(const s of [-1,1]){oval(s*4,-58-j*7,3.8,7,gold,-s*.55);path('M'+s*6+' '+(-60-j*7)+'l'+s*5+' -16',null,ivory,1);}
  });
 };
 const tablet=(x,y,s,a,marks)=>at(x,y,s,a,()=>{
  path('M-102 -101 Q-98 -127 -72 -128 L77 -123 Q108 -122 107 -84 L103 102 Q101 124 72 127 L-84 124 Q-113 119 -108 87Z',gradient(-90,-110,90,120,'#ffdda0','#cc7745','#763422'),gold,4);
  for(let i=0;i<42*marks;i++)at(-77+i%6*30,-87+Math.floor(i/6)*29,.85,rnd(i)>.5?0:1.57,()=>{
   path('M-11 -7L12 0L-11 7Z','#723826','#f6b66c',1);path('M-5 8L10 11L-6 14Z','#70311e');
  });
 });
 c.save();c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);c.lineJoin='round';c.lineCap='round';
 rect(0,0,W,H,gradient(0,0,0,H,night,dusk,gold,night));
 shine(640,350,490,gold+'66');
 for(let i=0;i<126;i++){
  const x=rnd(i)*W,y=rnd(400+i)*340,r=.4+1.5*rnd(i+75);
  oval(x,y,r,r,ivory+'99');if(i%13===0)star(x,y,4+2*sin(17*t+i),ivory);
 }
 const sunY=330-119*rise;
 const sideLight=['rain','haste','richCatch','bless','fertility','abundance','inspiration','shaping','earthMemory','relicAwakening'].includes(id);
 c.save();
 if(sideLight){
  const right=['rain','abundance','earthMemory','bless','haste'].includes(id);
  c.translate(right?977:307,247-49*rise);c.scale(.65,.65);c.translate(-640,-sunY);
 }
 shine(640,sunY,280,gold+'aa');
 if(id!=='stars'&&id!=='revelation'){
  oval(640,sunY,107,107,gradient(640,sunY-105,640,sunY+100,ivory,gold,dusk));
  for(let i=0;i<3;i++)ring(640,sunY,118+i*8+5*power,gold+'88',i===1?2:1);
 }
 c.restore();
 if(id==='rain'||id==='relicAwakening'){
  for(let i=0;i<22;i++)oval(i*77-200+136*t,6+54*rnd(i),147,42+52*rnd(i+5),night+'bd');
 }
 if(id==='fertility'||id==='abundance'){
  for(let i=0;i<48;i++)grain(28*i,486,40+58*rnd(i),.18*sin(8*t+i*.2));
 }
 // Parallax mudbrick terraces and a reed-lined river.
 for(let k=0;k<2;k++){
  const color=k?night:night+'85';
  for(let i=-1;i<48;i++){
   const x=i*31-(15+25*k)*t,y=385+k*34-56*rnd(i+44*k);
   rect(x,y,34,470-y,color);rect(x+4,y-8,20,10,color);
   if(k)rect(x+8,y+7,4,8,gold+'aa');
  }
 }
 function temple(x,y,s){at(x,y,s,0,()=>{
  for(let j=0;j<4;j++){
   const w=168-j*33,h=-j*32;
   path('M'+(-w)+' '+h+'l9 -34h'+(2*w-18)+'l9 34Z',ink,dusk,2);
   for(let i=-w+19;i<w-9;i+=19)rect(i,h-30,4,29,dusk+'79');
  }
  rect(-33,-161,66,34,ink);rect(-10,-151,20,25,gold);
  path('M-23 0L-10 -128H10L23 0',night,gold,1);
  for(let i=0;i<22;i++)rect(-21+i*.53,-i*5.7,42-i*1.06,1,gold+'99');
 });}
 temple(224-48*t,431,.94);temple(1083+32*t,428,.64);
 rect(0,431,W,289,gradient(0,431,0,710,dusk,night,ink));
 for(let j=0;j<180;j++){
  const q=rnd(140+j),x=640+(rnd(500+j)-.5)*(j%3?1340:120+450*q)+11*sin(t*16+j);
  rect(x,431+q*196,8+q*62*rnd(j),.8+q*1.7,j%3?night+'77':gold+'ac');
 }
 function palm(x,y,s){at(x,y,s,0,()=>{
  path('M-14 0Q16 -144 0 -238Q32 -161 12 0Z',ink);
  for(const side of [-1,1])for(let i=0;i<5;i++){
   const a=side*(.4+i*.49+.05*sin(6*t+i));
   at(4,-229,1,a,()=>{
    path('M0 0 Q-32 -62 12 -122 Q-9 -63 0 0',ink,ink,3);
    for(let j=1;j<16;j++){const q=j/16,xx=-12*sin(q*3.14)+11*q*q;path('M'+xx+' '+(-q*116)+'l-19 -15 M'+xx+' '+(-q*116)+'l14 -19',null,ink,3);}
   });
  }
 });}
 palm(51-63*t,505,1.52);palm(1215+63*t,499,1.25);
 const water=['richCatch','relicAwakening','rain','haste','peace'].includes(id);
 if(!water)path('M0 445Q207 470 355 520Q585 467 779 497Q1080 514 1280 422V720H0Z',gradient(0,440,0,660,night,ink));
 for(let i=0;i<92;i++){
  const u=(rnd(i+91)+t*(.33+rnd(i)*.59))%1;
  const x=640+(rnd(i+991)-.5)*(780-385*u)+35*sin(u*7+i),y=563-459*u;
  const r=(.8+rnd(i)*2.8)*sin(u*Math.PI)*(1+.65*pulse);
  oval(x,y,r,r,gold+'cf');
 }
 c.save();c.translate(640,322);c.scale(.79+.23*rise,.79+.23*rise);c.globalAlpha=ease(t/.18);
 const metal=gradient(-130,-100,130,130,'#774128',gold,ivory,'#bc7132');
 const vessel=(h)=>{path('M-59 -105 Q-32 -71 -94 -39 Q-135 21 -67 '+h+' L67 '+h+' Q135 21 94 -39 Q32 -71 59 -105Z',gradient(-103,0,100,0,'#5e2923','#ef9756','#a4512e','#481e22'),gold,3);
  oval(0,-105,59,12,ink);ring(0,-105,59,gold,5,.2);
  for(let i=-3;i<=3;i++)path('M'+(i*26-12)+' 2l12 -16l12 16l-12 16Z',null,gold,3);
  for(const y of [-27,27])rect(-99,y,198,4,gold);
 };
 const rays=(x,y,r,n,a)=>{for(let i=0;i<n;i++)at(x,y,1,a+i*tau/n,()=>path('M-3 -48L0 '+(-r*(i%2?.72:1))+'L3 -48Z',gold+'b0'));};
 switch(id){
  case 'inannaProtection':
   path('M-171 177V-42H-78V177M78 177V-42H171V177',ink,gold,5);
   for(const x of [-170,80])for(let i=0;i<3;i++)rect(x+i*34,-62,21,24,ink);
   for(let j=0;j<3;j++){const r=175+54*power+j*14;path('M-'+r+' 166A'+r+' '+r+' 0 0 1 '+r+' 166',null,gold+'cc',3);}
   at(0,-97,1,.48*(1-rise),()=>{star(0,0,134,ink,8);star(0,0,111,metal,8);ring(0,0,41,ivory,3);oval(0,0,24,24,night);});break;
  case 'relicAwakening':
   ripple(0,152,352,0);
   for(let j=0;j<9;j++){const x=(j-4)*26,h=power*(226-28*Math.abs(j-4));path('M'+x+' 149q'+(x*.73)+' '+(-h)+' '+(x*1.6)+' '+(-h*.78),null,gold+'90',6);}
   at(0,137-222*rise,1,t*1.1,()=>{shine(0,0,132,gold);path('M0 -87L59 -19L34 50L0 83L-51 17L-55 -41Z',night,ivory,4);path('M0 -87L12 0L59 -19L0 83L12 0L-55 -41Z',gold);});break;
  case 'earthMemory':
   for(let i=0;i<6;i++)path('M-380 '+(87+i*19)+'q174 -38 320 0t431 2',null,i%2?dusk:gold,7);
   at(0,125-183*rise,.95,-.35+rise*.26,()=>tablet(0,0,1,0,power));break;
  case 'cat':
   path('M-67 158Q-253 209 -217 73Q-196 5 '+(-158+22*sin(t*8))+' '+(45+19*cos(t*8)),null,ink,29);
   path('M-94 168Q-120 94 -57 5L-40 -46L-79 -97L-82 -176L-28 -132Q-1 -142 28 -132L82 -176L79 -97L40 -46L57 5Q120 94 94 168Z',ink,gold,4);
   for(const s of [-1,1]){
    oval(s*33,-94,19,1+8*ease(Math.abs(t-.66)*30),gold,s*-.23);oval(s*33,-94,3,9,ink);
    for(let j=0;j<3;j++)path('M'+s*15+' '+(-65+j*5)+'l'+s*88+' '+(j*10-10),null,ivory,1);
    oval(s*31,167,31,9,gold);path('M'+s*22+' 158l'+s*5+' -74',null,gold,2);
   }
   path('M-8 -74H8L0 -66Z M-48 -26Q0 3 48 -26',gold,gold,5);star(0,2,23,ivory,8,t);break;
  case 'rain':
   for(let j=0;j<100;j++){const x=rnd(j)*1110-555,y=(rnd(84+j)*700+1500*t)%700-390;path('M'+x+' '+y+'l-10 34',null,gold+'a6',2);}
   path('M-141 68Q0 284 141 68Z',ink,gold,6);oval(0,68,141,19,gold);
   at(0,-178+239*pow((t*2.6)%1,2),1,0,()=>path('M0 -66C-21 -23 -64 38 0 47C64 38 21 -23 0 -66',gold,ivory,3));
   ripple(0,58,162,0);break;
  case 'abundance':
   for(let i=-7;i<=7;i++)grain(0,60,220+43*rnd(i),i*.147+.04*sin(t*9+i));
   path('M-165 1H165L119 161H-119Z',ink,gold,5);
   for(let i=0;i<10;i++)rect(-158+i*4,11+i*15,316-i*8,6,i%2?gold:'#bd753c');
   for(let i=-5;i<=5;i++)path('M'+i*29+' 4L'+i*21+' 159',null,gold,4);
   for(let i=0;i<84;i++){const x=rnd(i)*272-136;oval(x,2-(1-x*x/20000)*rnd(i+77)*60*power,10,5,metal,i);}break;
  case 'bless':
   for(const side of [-1,1]){c.save();c.scale(side,1);at(0,55-41*rise,1,0,()=>{
    path('M39 168Q40 112 90 76L166 -36L180 -132Q207 -137 209 -99L201 12Q196 45 144 123L134 168Z',ink,gold,4);
    path('M58 108Q20 59 91 15L142 -38Q162 -41 153 -17L96 47',ink,gold,4);
    path('M45 140L142 157M50 128L149 145',null,gold,7);
   });c.restore();}
   shine(0,-71,135,gold);star(0,-71,100*rise,night,8,t*.8);star(0,-71,76*rise,ivory,8,t*.8);break;
  case 'fertility':
   for(let i=-8;i<=8;i++)grain(i*38,170,(133+rnd(i)*146)*ease(t*2.2-Math.abs(i)*.065)+.01,.12*sin(t*9+i*.4));
   for(let i=0;i<3;i++)path('M-368 '+(168+i*13)+'q183 -33 370 0t340 0',null,gold,3);break;
  case 'richCatch':
   for(let j=-1;j<=1;j++){
    const u=clamp((t-.07-j*.08)*1.25),x=355*(u-.5)+j*227;
    ripple(x,169,116,j*.12+1);
    at(x,167-(235-j*57)*sin(u*Math.PI), .86-j*.12,-.93*cos(u*Math.PI),()=>{
     path('M-80 0L-131 -43Q-110 0 -131 43L-80 0Q-3 -82 94 0Q-3 82 -80 0Z',night,gold,4);
     for(let i=-2;i<=1;i++)path('M'+i*19+' -30q-24 30 0 60',null,gold,3);
     oval(60,-5,6,6,ivory);path('M37 -29Q12 0 37 29',null,gold,4);
    });
   }break;
  case 'inspiration':
   at(-92,28,.8,-.25,()=>tablet(0,0,1,0,power));
   at(-135+125*power,2+61*sin(t*13),1,.59,()=>{path('M0 0L-12 -214H12Z',metal,ink,2);shine(0,0,41,gold);});
   for(let i=0;i<12;i++)star(61+114*power+rnd(i)*74,86-i*21,4+11*power,gold,4,t+i);break;
  case 'haste':
   for(let i=0;i<12;i++){const x=((t*970+i*98)%1200)-650;path('M'+x+' '+(-195+i*26)+'q106 -40 236 0t205 0q68 -2 39 -35q-22 -13 -24 7',null,gold+'ac',2);}
   at(304*(t-.5),85+6*sin(17*t),1,.05*sin(17*t),()=>{
    path('M-174 -25Q-69 27 174 -32L101 26H-108Z',ink,gold,4);
    rect(-13,-228,8,232,ink);path('M-2 -221Q141 -163 118 -48L-2 -37Q28 -119 -2 -221',ivory,gold,3);
    path('M19 -197Q96 -132 89 -51',null,dusk,12);
   });break;
  case 'revelation':
   at(0,-30,1,0,()=>{rays(0,0,253,37,t*.2);c.scale(1,.08+.92*rise);
    path('M-214 0Q0 -199 214 0Q0 199 -214 0Z',ink,gold,6);
    ring(0,0,82,gold,5);oval(0,0,54,54,gold);star(0,0,56,night,8,t);oval(0,0,12,12,ivory);
   });break;
  case 'peace':
   for(const side of [-1,1]){c.save();c.scale(side,1);at(242-143*rise,12-26*rise,1,.1*sin(t*6),()=>{
    path('M-81 -13Q-68 -72 -32 -44Q0 -29 25 -17L119 -28L77 13Q30 73 -33 30Z',ivory,gold,2);
    at(0,-5,1,.29*sin(t*13)*(1-power),()=>path('M-16 0Q-12 -44 107 -145Q105 -12 17 10Z',gold,ivory,3));
    oval(-57,-29,4,4,ink);path('M-75 -23L-96 -14L-73 -9Z',gold);
   });c.restore();}ripple(0,123,246,0);break;
  case 'sunlight':
   rays(0,-44,353,64,t*.31);shine(0,-44,300,ivory+'99');oval(0,-44,132,132,metal);ring(0,-44,149,ivory,4);star(0,-44,117,ivory,8,-t*.5);break;
  case 'healing':
   path('M-250 190L-71 -38L-68 -108H68L71 -38L250 190Z',metal);
   for(const x of [-142,142]){rect(x-43,-146,86,255,ink);rect(x-53,-158,106,32,night);rect(x-11,-86,22,121,gold);}
   for(let i=-1;i<=1;i++)at(i*74,92+rise*82+(i===0?8:0),(.62+.48*rise)*(i===0?.59:1),0,()=>{
    for(const k of [-1,1])rect(k*(9+6*sin(20*t+i))-5,-43,10,44,ink);
    oval(0,-130,19,21,ink);path('M-17 -111L-37 -29H36L17 -111Z',ink);path('M-15 -96L20 -62',null,gold,5);
   });break;
  case 'stars':{
   const points=[[-297,44],[-225,-113],[-129,-55],[0,-191],[77,-80],[187,-122],[274,9],[98,90],[-45,42]];
   for(let i=0;i<points.length;i++){
    const [x,y]=points[i],v=ease(t*12-i);
    if(i){const [a,b]=points[i-1];path('M'+a+' '+b+'L'+(a+(x-a)*v)+' '+(b+(y-b)*v),null,gold,2);}
    shine(x,y,1+55*v,gold+'ae');star(x,y,1+(20+6*sin(i+18*t))*v,ivory);
   }break;}
  case 'shaping':
   for(let i=0;i<4;i++){const y=152+i*12;oval(0,y,166,19,i%2?ink:gold);}
   at(0,133-130*rise,1,0,()=>{c.scale(1.22-rise*.22,.19+.81*rise);vessel(128);});
   for(let j=0;j<3;j++)ring(0,132-(t*450+j*91)%275,123+15*sin(t*17+j),gold+'aa',2,.15);break;
 }
 c.restore();
 const shade=c.createRadialGradient(640,310,170,640,310,720);shade.addColorStop(0,'#08061200');shade.addColorStop(1,'#060615bc');rect(0,0,W,H,shade);
 rect(0,469,W,251,gradient(0,469,0,692,'#08061100','#080611f8'));
 rect(0,0,W,H,patina(c));
 c.save();c.globalAlpha=ease(t/.25);
 c.textAlign='center';c.font='bold 54px Georgia, serif';c.fillStyle=ivory;
 c.fillText(title||films[id][3],640,611,830);
 for(const side of [-1,1])rect(640+side*153-117,644,234,1,gold);
 star(640,645,16,gold,8,t*.8);c.restore();
 rect(0,0,W,H,'rgba(8,6,17,'+(1-ease(t/.12)*ease((1-t)/.14))+')');
 c.restore();
}

export const filmSeconds=5;
export function scoreMiracle(audio,id,when=audio.currentTime){
 const mix=audio.createGain();mix.gain.value=.18;mix.connect(audio.destination);
 const index=Object.keys(films).indexOf(id);
 const root=[110,130.81,146.83,98,123.47][index%5];
 const notes=[0,3,5,7,10,12,15,17,19,22,24];
 const tone=(freq,start,length,level,attack)=>{
  const o=audio.createOscillator(),v=audio.createGain(),at=when+start;
  o.frequency.value=freq;v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(level,at+attack);
  v.gain.exponentialRampToValueAtTime(.0001,at+length);
  o.connect(v);v.connect(mix);o.start(at);o.stop(at+length);
 };
 tone(root,0,4.9,.85,.66);tone(root*1.5,.15,4.65,.43,.65);
 for(let i=0;i<9;i++){
  const start=.2+i*.43,melody=(index+i*(index%3+1))%5;
  const f=root*2**(notes[(i===8?5:melody+2+Math.floor(i/3))]/12);
  tone(f,start,Math.min(1.9,4.94-start),.47,.012);
  tone(f*2.01,start,.75,.13,.01);
 }
 return ()=>mix.disconnect();
}

export function createMiracleCinema(doc,tr,sound){
 const panel=doc.createElement('dialog'),canvas=doc.createElement('canvas'),skip=doc.createElement('button');
 panel.id='miracle-cinema';canvas.width=1280;canvas.height=720;
 skip.type='button';skip.textContent=tr('Пропустить','Skip')+'  ›';
 panel.append(canvas,skip);doc.body.append(panel);
 let raf=0,audio,silence,onFinish;
 function close(){
  cancelAnimationFrame(raf);silence?.();silence=null;
  if(panel.open)panel.close();
  const finish=onFinish;onFinish=null;finish?.();
 }
 panel.oncancel=e=>{e.preventDefault();close();};
 skip.onclick=close;
 panel.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}};
 function play(id,name,preview=false,finish){
  if(!Object.hasOwn(films,id)||(!preview&&globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches))return finish?.();
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return finish?.();
  close();onFinish=finish;
  const title=tr(name,films[id][3]);panel.setAttribute('aria-label',title);
  panel.dataset.film=id;
  panel.style.setProperty('--film-color',films[id][1]);
  try{panel.showModal();}catch{close();return;}
  if(sound()&&globalThis.AudioContext){
   try{audio??=new AudioContext();audio.resume().catch(()=>{});silence=scoreMiracle(audio,id);}catch{ /* Sound is optional. */ }
  }
  const start=performance.now();
  function draw(now){
   const t=Math.max(0,(now-start)/(1000*filmSeconds));
   if(t>=1){close();return;}
   try{paintMiracle(ctx,id,t,title);}catch(error){close();console.error(error);return;}
   raf=requestAnimationFrame(draw);
  }
  draw(start);
 }
 return {get active(){return panel.open;},play,close};
}

// A short, non-interactive transition back to the real world effects.
export function miracleWake(world,id){
 if(!world.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const color=films[id][2],layer=world.ownerDocument.createElement('div');
 layer.className='miracle-wake';
 layer.style.background='radial-gradient(ellipse at center,transparent 38%,'+color+'66)';
 world.append(layer);
 for(let i=0;i<24;i++){
  const spark=world.ownerDocument.createElement('i');
  const angle=i*tau/24,r=26+14*rnd(i);
  spark.style.background=color;
  layer.append(spark);
  spark.animate([{opacity:0,transform:'scale(0)'},{opacity:1,offset:.24},{opacity:0,transform:'translate('+cos(angle)*r+'vw,'+sin(angle)*r+'vh) scale(1.6)'}],{duration:940+340*rnd(i),easing:'ease-out',fill:'both'});
 }
 const fade=layer.animate([{opacity:.85},{opacity:0}],{duration:1350,easing:'ease-in',fill:'both'});
 fade.onfinish=fade.oncancel=()=>layer.remove();
}
