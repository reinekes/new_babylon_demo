// One transient, depth-tested WebGL billboard. Coordinates in seal space, origin at its heart.
const {sin,cos,PI}=Math,turn=2*PI;
const noise=i=>(sin(93.7*i+4)*1732%1+1)%1;
export const inks={
 inannaProtection:['#ffac49','#ff7dbb'],relicAwakening:['#50ffef','#378fff'],earthMemory:['#ff993c','#ffc98e'],
 cat:['#ffcd73','#c48bff'],rain:['#60cfff','#bcfaff'],abundance:['#ffc338','#ff9236'],
 bless:['#ffdf84','#ff88be'],fertility:['#b9ff59','#3fffb2'],richCatch:['#61ffe7','#4abaff'],
 inspiration:['#ff7024','#ffe470'],haste:['#e1ffff','#63ffe9'],revelation:['#dfa3ff','#928aff'],
 peace:['#fff1c8','#ffacca'],sunlight:['#fff383','#ff952b'],healing:['#ffcb8c','#ff845b'],
 stars:['#a4deff','#9a84ff'],shaping:['#ff9551','#ffdf98']
};
export function paintSign(c,id,t){
 const [gold,blue]=inks[id],white='#fffbe0',a=t*turn;
 c.clearRect(0,0,512,512);c.save();c.translate(256,228);
 c.lineCap=c.lineJoin='round';
 function local(x,y,r,s,draw){
  c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);draw();c.restore();
 }
 function path(d,color=gold,w=4,fill=false){
  const p=new Path2D(d);c.strokeStyle=c.fillStyle=color;c.lineWidth=w;
  if(fill)c.fill(p);else c.stroke(p);
 }
 function oval(x,y,r,h,color,w=0){
  c.beginPath();c.ellipse(x,y,r,h,0,0,turn);c.lineWidth=w||1;
  c.fillStyle=c.strokeStyle=color;if(w)c.stroke();else c.fill();
 }
 function spark(x,y,r,col=white){
  local(x,y,0,r,()=>path('M0 -1 Q.1 -.1 .74 0 Q.1 .1 0 1 Q-.1 .1 -.74 0 Q-.1 -.1 0 -1',col,1,true));
 }
 const radial=(n,r,f)=>{for(let i=0;i<n;i++)local(0,0,r+i*turn/n,1,()=>f(i));};
 const glow=c.createRadialGradient(0,0,4,0,0,153);
 glow.addColorStop(0,'#1c112dcc');glow.addColorStop(.52,'#26163088');glow.addColorStop(1,'#29132f00');
 oval(0,0,153,153,glow);
 // Rising or falling motes. Their speed is independent of the simulation clock.
 for(let i=0;i<64;i++){
  const u=(noise(i)+t*(1+i%3))%1,x=(noise(i+88)-.5)*375,y=197-365*u;
  c.globalAlpha=sin(PI*u);
  if(id==='rain')path('M'+x+' '+(-y)+'l-6 28',i%2?blue:gold,2);
  else spark(x+18*sin(a+i),y,2+noise(i+7)*6,i%3?blue:white);
 }
 c.globalAlpha=1;c.shadowColor=gold;c.shadowBlur=9;
 const wave='M-145 0 Q-109 -28 -73 0 T0 0 T73 0 T145 0';
 const leaf='M0 0 Q-36 -30 0 -66 Q36 -30 0 0';
 const bird='M0 6 Q-25 -37 -66 -24 Q-29 -15 -19 11 L-32 31 L0 21 Q20 25 28 1 Q44 -14 65 -15 Q28 -31 0 6';
 const arch='M-79 85 V-34 Q0 -167 79 -34 V85';
 switch(id){
 case 'inannaProtection':
  path('M0 -130 L107 -87 Q115 58 0 141 Q-115 58 -107 -87 Z',blue,5);
  radial(8,a*.15,()=>path('M-12 -19 L0 -87 L12 -19 Z',gold,3,true));oval(0,0,18,18,white);break;
 case 'relicAwakening':
  for(let i=0;i<4;i++)local(0,65+17*i,0,1,()=>path(wave,i%2?gold:blue,4));
  local(0,-39+18*cos(a),0,1,()=>{
   path('M0 -90 L55 0 L0 90 L-55 0Z M-55 0 H55 M0 -90 L-19 0 L0 90 L19 0Z',gold);
   spark(0,0,19);
  });break;
 case 'earthMemory':
  for(let i=0;i<5;i++)local(0,105-i*23+sin(a+i)*7,0,1-i*.09,()=>path('M-149 -43 L0 10 L149 -43',i%2?blue:gold,6));
  local(0,-76,-.15,1,()=>{
   path('M-66 -49 Q0 -59 66 -49 V45 Q0 55 -66 45 Z',blue);
   for(let i=0;i<8;i++)local(i%4*30-45,i<4?-18:18,i%3,1,()=>path('M-9 -10 H9 L0 17Z',gold,1,true));
  });break;
 case 'cat':
  path('M-85 -10 L-99 -114 L-41 -72 Q0 -84 41 -72 L99 -114 L85 -10 Q113 58 0 95 Q-113 58 -85 -10Z');
  for(const s of [-1,1]){
   oval(s*42,0,21,11+5*cos(a),blue);oval(s*42,0,4,13,'#442255');
   for(let j=0;j<3;j++)path('M'+s*28+' '+(34+j*9)+'l'+s*102+' '+(j*20-19),white,2);
  }
  path('M-11 30 H11 L0 41 Z M0 41 Q-6 61 -22 52 M0 41 Q6 61 22 52',gold);spark(0,-41,18);break;
 case 'rain':
  path('M-92 -51 C-175 -61 -117 -147 -64 -119 C-42 -193 62 -182 71 -126 C152 -133 154 -51 99 -51 Z',blue);
  path('M18 -38 L-46 60 H-5 L-22 135 L54 19 H13 Z',white,1,true);
  for(let i=0;i<3;i++)oval(0,139,65+38*((t*3+i/3)%1),13+i*5,gold,2);break;
 case 'abundance':
  for(let k=-1;k<=1;k++)local(0,125,k*.42+.06*sin(a),k?.83:1,()=>{
   path('M0 0 V-231',white,3);
   for(let i=0;i<6;i++)for(const s of [-1,1])local(0,-51-i*29,s*.72,.82-i*.043,()=>path(leaf,gold,1,true));
  });break;
 case 'bless':
  radial(12,a*.25,()=>local(0,-35-9*sin(a),0,1.42,()=>path(leaf,blue,4)));
  radial(8,-a*.23,()=>local(0,-21,0,.92,()=>path(leaf,gold,2,true)));spark(0,0,37);break;
 case 'fertility':
  path('M0 120 Q-32 61 0 0 T0 -117 M0 120 Q42 109 81 129 M0 120 Q-75 102 -99 148',gold,6);
  for(let i=0;i<6;i++)local(-11,96-i*32,(i%2?1:-1)*(1.12+.14*sin(a+i)),1.6-i*.12,()=>path(leaf,i%2?blue:gold,1,true));
  spark(0,-121,21);break;
 case 'richCatch':
  for(let i=0;i<3;i++)local(0,94+22*i,0,1-i*.1,()=>path(wave,blue,4));
  for(let i=0;i<3;i++)local((i-1)*98,10-87*sin(a+i*2),-.47*cos(a+i*2),.68,()=>{
   path('M-44 0 Q11 -69 73 0 Q11 69 -44 0 L-90 -30 V30 Z M23 -25 Q-2 0 23 25',gold,6);oval(44,-5,6,6,white);
  });break;
 case 'inspiration':
  for(let i=0;i<3;i++)local(0,113,.08*sin(a*2+i),1-i*.28,()=>path('M0 0 C-138 -50 -42 -139 -60 -165 Q-28 -151 -27 -112 Q23 -167 1 -259 C157 -101 98 -24 0 0',i===2?white:i?blue:gold,5));
  spark(0,49,26);break;
 case 'haste':
  for(let i=0;i<5;i++)local(23*sin(a+i),-85+i*46,0,.76+.18*sin(a+i),()=>path('M-181 6 Q-85 -22 74 7 C189 24 173 -89 116 -55 Q94 -38 122 -27',i%2?blue:white,6));break;
 case 'revelation':
  path('M-141 0 Q0 -144 141 0 Q0 144 -141 0Z',white,5);
  oval(0,0,49,49,blue,6);spark(sin(a)*19,0,35);
  radial(20,0,i=>{if(Math.abs(cos(i*turn/20))>.45)path('M0 -98 V-139',gold,3);});break;
 case 'peace':
  for(let i=0;i<3;i++)local((i-1)*96,i===1?-64:29+14*sin(a+i),.19*sin(a+i),i===1?1.26:.78,()=>path(bird,white,1,true));
  path('M-94 72 Q0 168 94 72',blue);
  for(const s of [-1,1])for(let i=1;i<=4;i++)local(s*i*19,119-i*i*1.9,s*.6,.48,()=>path(leaf,gold,1,true));break;
 case 'sunlight':
  radial(24,a*.18,i=>path(i%2?'M0 -77 V-122':'M-6 -76 L0 -165 L6 -76Z',i%2?white:blue,4));
  oval(0,0,62,62,gold,7);oval(0,0,49,49,white);break;
 case 'healing':
  path(arch);local(0,14,0,.81,()=>path(arch,blue));
  for(let i=-1;i<=1;i++)local(35*i,70+6*sin(2*a+i),0,i?.61:.91,()=>{
   oval(0,-63,12,12,white);path('M-19 0 L-12 -45 H12 L19 0Z',gold,1,true);
  });
  for(let i=0;i<4;i++)oval(0,92+i*18,67+i*16,3,white);break;
 case 'stars':{
  const points=[[-139,-5],[-76,-71],[-31,-36],[19,-105],[113,-55],[87,22],[37,93],[-61,62]];
  path('M'+points.join(' L'),blue,3);
  points.forEach(([x,y],i)=>spark(x,y,17+9*sin(a*2+i)));break;
 }
 case 'shaping':
  for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)local((j-(3-i)/2)*70,94-50*i-44*Math.max(0,cos(a+i+j)),0,1,()=>{
   path('M-31 -16 L9 -30 L32 -16 V16 L-7 30 L-31 16Z M-31 -16 L-7 -3 L32 -16 M-7 -3 V30',i%2?blue:gold,3);
  });break;
 }
 c.restore();
}

// A single active cast owns its texture, material and geometry, including on reload.
export function showSign(renderer,id,point){
 if(!Object.hasOwn(inks,id)||!renderer.scene)return;
 renderer.sign?.dispose();
 const {B,scene,camera}=renderer,at=Number.isFinite(point?.x)&&Number.isFinite(point?.y)?point:{x:camera.target.x/6,y:camera.target.z/6};
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const texture=new B.DynamicTexture('sign-'+id,512,scene,false,B.Texture.BILINEAR_SAMPLINGMODE);
 texture.hasAlpha=true;
 const material=new B.StandardMaterial('sign-'+id,scene);
 material.disableLighting=true;material.emissiveColor=B.Color3.White();material.diffuseTexture=texture;
 material.useAlphaFromDiffuseTexture=true;material.backFaceCulling=false;material.fogEnabled=false;
 const mesh=B.MeshBuilder.CreatePlane('sign-'+id,{size:1},scene);
 mesh.material=material;mesh.billboardMode=B.Mesh.BILLBOARDMODE_ALL;mesh.isPickable=false;
 const rays=reduced?null:createTrails(B,scene,id,mesh);
 const duration=reduced?1800:5200;
 let frame=-1,last=performance.now(),elapsed=0;
 const sign={id,mesh,dispose(){
  scene.onBeforeRenderObservable.remove(observer);
  rays?.dispose();mesh.dispose();material.dispose();texture.dispose();
  if(renderer.sign===sign)renderer.sign=null;
 }};
 function update(){
  // A slow frame or background tab should not swallow the whole sign.
  const now=performance.now();
  elapsed+=Math.min(120,now-last);last=now;
  const t=elapsed/duration;
  if(t>=1){sign.dispose();return;}
  const index=reduced?0:Math.floor(elapsed*.024);
  if(index!==frame){paintSign(texture.getContext(),id,reduced?.35:t);texture.update();frame=index;}
  const size=Math.max(4,Math.min(26,camera.radius*.36));
  const open=reduced?1:1-(1-Math.min(1,t*6))**3;
  mesh.scaling.setAll(size*(.55+.45*open));
  mesh.position.set(at.x*6,1.65+size*(.30+.09*open+(reduced?0:.025*sin(turn*t))),at.y*6);
  material.alpha=open*Math.min(1,(1-t)*5);
  rays?.update(t,size,material.alpha);
 }
 const observer=scene.onBeforeRenderObservable.add(update);
 renderer.sign=sign;update();
}

// World-space streamlines. Each sample follows a moving tip back in time.
// The second coordinate is height above the selected tile.
export function trail(id,i,u){
 const a=turn*i/32,b=a+turn*u,r=1-u,p=sin(PI*u),h=noise(i)*.78+.22;
 const polar=(theta,radius,y)=>[cos(theta)*radius,y,sin(theta)*radius];
 switch(id){
 case 'inannaProtection':return polar(a,.74*cos(u*PI/2),.74*sin(u*PI/2));
 case 'relicAwakening':return polar(b,.63*r+.04,u*.66);
 case 'earthMemory':return polar(a,.8*u,.09+h*.15+.04*sin(b*3));
 case 'cat':return polar(a+u,.34+.06*sin(b*2),.13+h*u*.6);
 case 'rain':return [cos(a)*h*.72+.16*r,r*.96,sin(a)*h*.72];
 case 'abundance':return polar(a,.58*r*r,.12+.5*u+.2*p);
 case 'bless':return polar(a,.66*p,.69*r+.08);
 case 'fertility':return polar(a+.17*sin(5*u),h*.6*u,h*.57*u);
 case 'richCatch':return polar(a,.13+.68*u,.11+.46*h*p);
 case 'inspiration':return polar(a+sin(b*3)*.2,h*.33*r,.82*u);
 case 'haste':return [u*1.6-.8,h*.54+.06*cos(b),sin(a)*.64+.1*sin(b)];
 case 'revelation':return polar(a,.7*r,.13+.5*u*u);
 case 'peace':return polar(a+.55*u,.74*u,.15+.42*u+.05*sin(3*b));
 case 'sunlight':return polar(a,.88*u,.71*r);
 case 'healing':return polar(Math.round(i/4)*PI/4,.8*r,.09+.18*u+h*.09);
 case 'stars':return polar(a+.23*u,.82*r,.26+h*.67*r);
 case 'shaping':return [Math.round(cos(a)*3)*.16,.65*r*r+.1,Math.round(sin(a)*3)*.16];
 }
}

function createTrails(B,scene,id,mesh){
 const lines=[],colors=[];
 for(let i=0;i<32;i++){
  const color=B.Color3.FromHexString(inks[id][i%2]);
  lines.push(Array.from({length:10},()=>new B.Vector3()));
  colors.push(lines[i].map((_,j)=>new B.Color4(color.r,color.g,color.b,(1-j/10)**2)));
 }
 const rays=B.MeshBuilder.CreateLineSystem('sign-rays',{lines,colors,updatable:true},scene);
 rays.isPickable=false;rays.alwaysSelectAsActiveMesh=true;
 return {
  update(t,size,alpha){
   for(let i=0;i<32;i++){
    const u=(noise(i+1)+t*(id==='rain'?7:3))%1;
    for(let j=0;j<10;j++)lines[i][j].set(...trail(id,i,Math.max(0,u-j*.022)));
   }
   B.MeshBuilder.CreateLineSystem(null,{lines,instance:rays},scene);
   rays.scaling.setAll(size);rays.alpha=alpha;
   rays.position.set(mesh.position.x,.26,mesh.position.z);
  },
  dispose(){rays.dispose();}
 };
}
