/* FrameFit frame models — shared with the pitch deck. Units: 1 = 10 mm. */
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),C=h=>new T.Color(h).convertSRGBToLinear();
const F=[
 {name:'Aurel',code:'LS-1101',img:'frame1',box:[52,339,682,642],style:'brow',shape:'browR',lw:51,br:19,tp:145,h:.84,brow:'#121212',rim:'#c9a65a',rivet:'#d9b26a',mat:'Acetate brow, gold metal rim',kind:'Browline',price:239,stock:'In stock · Mid Valley Megamall'},
 {name:'Noir',code:'LS-1204',img:'frame2',box:[38,314,670,645],style:'full',shape:'sq',lw:53,br:17,tp:145,h:.9,col:'#0e0e0e',t:.34,rivet:'#d9b26a',mat:'Glossy acetate, gold temples',kind:'Square',price:199,stock:'In stock · 3 outlets nearby'},
 {name:'Clubline',code:'LS-1307',img:'frame3',box:[44,397,705,679],style:'brow',shape:'club',lw:52,br:20,tp:145,h:.76,brow:'#121212',rim:'#b9bec3',rivet:'#d4d8dc',mat:'Acetate brow, silver metal rim',kind:'Browline',price:259,stock:'Low stock · Sunway Pyramid'},
 {name:'Hexa',code:'LS-1412',img:'frame4',box:[173,786,894,1050],style:'full',shape:'hexa',lw:54,br:16,tp:140,h:.98,col:'tort',t:.3,mat:'Tortoise acetate, metal temples',kind:'Geometric',price:289,stock:'In stock · Paradigm Mall PJ'},
 {name:'Wayfarer',code:'LS-1515',img:'frame5',box:[4,447,732,818],style:'full',shape:'way',lw:52,br:18,tp:145,h:.8,col:'#141414',t:.55,matte:1,rivet:'#cfd3d6',mat:'Matte acetate',kind:'Wayfarer',price:159,stock:'In stock · Mid Valley Megamall'}
];
function makeEnv(r){const s=new T.Scene();s.background=new T.Color('#121212');
 [[0,10,5,20,1.4,1,4],[-11,3,4,1.2,9,1,2.6],[11,-1,6,1,7,1,1.4],[0,-9,4,16,1,1,.8]].forEach(([x,y,z,w,h,dd,k])=>{const m=new T.Mesh(new T.BoxGeometry(w,h,dd),new T.MeshBasicMaterial({color:new T.Color(k,k,k)}));m.position.set(x,y,z);s.add(m)});
 const p=new T.PMREMGenerator(r),tx=p.fromScene(s,.03).texture;p.dispose();return tx}

const SHE={browR:3,sq:3.8,club:3.6,hexa:5,way:4};
function lensPts(sh,a,b,sg){const p=[];
 for(let i=0;i<96;i++){const t=i/96*Math.PI*2,c=Math.cos(t),s=Math.sin(t);
  let n=SHE[sh];if(sh=='club'&&s>0)n=6;if(sh=='browR'&&s>0)n=3.8;
  let x=a*Math.sign(c)*Math.abs(c)**(2/n),y=b*Math.sign(s)*Math.abs(s)**(2/n);
  if(sh=='sq')x*=1+.06*(y/b);
  if(sh=='hexa'){x*=1+.08*(y/b);if(x<0&&y<0){const k=(-y/b)*(-x/a);x+=.32*a*k*k;y+=.2*b*k*k}if(x>0&&y<0){const k=(-y/b)*(x/a);x-=.12*a*k*k}}
  if(sh=='way'){x*=1+.13*(y/b);if(y>0&&x>0)y+=.16*b*(x/a)**2*(y/b)}
  p.push(new T.Vector2(x*sg,y))}
 return p}
let TT,GL;
function tort(){if(TT)return TT;const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#2a1307';x.fillRect(0,0,512,512);
 x.filter='blur(5px)';const cols=['#6e3410','#9a531b','#c3843a','#3a1a08','#80421a'];
 for(let i=0;i<260;i++){x.fillStyle=cols[i%5];x.globalAlpha=.25+Math.random()*.45;x.beginPath();x.ellipse(Math.random()*512,Math.random()*512,8+Math.random()*34,5+Math.random()*16,Math.random()*3,0,7);x.fill()}
 x.filter='none';x.globalAlpha=.6;x.fillStyle='#1a0a03';for(let i=0;i<90;i++){x.beginPath();x.arc(Math.random()*512,Math.random()*512,1+Math.random()*4,0,7);x.fill()}
 TT=new T.CanvasTexture(c);TT.wrapS=TT.wrapT=T.RepeatWrapping;TT.repeat.set(.22,.22);TT.encoding=T.sRGBEncoding;return TT}
function gloss(){if(GL)return GL;const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);
 g.addColorStop(0,'#7a7a7a');g.addColorStop(.35,'#ffffff');g.addColorStop(.5,'#cfcfcf');g.addColorStop(.62,'#a9a9a9');g.addColorStop(1,'#dcdcdc');x.fillStyle=g;x.fillRect(0,0,4,256);
 GL=new T.CanvasTexture(c);GL.repeat.set(.1,.15);GL.offset.set(.5,.5);GL.encoding=T.sRGBEncoding;return GL}
function acetate(col,matte){return new T.MeshPhysicalMaterial(col=='tort'?{color:C('#ffffff'),map:tort(),roughness:.1,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:.35}:
 {color:C(col),roughness:matte?.55:.07,clearcoat:matte?0:1,clearcoatRoughness:.04,envMapIntensity:matte?.12:.22})}
let LT;
function lensTex(){if(LT)return LT;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
 let g=x.createLinearGradient(0,0,256,256);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(.3,'rgba(255,255,255,.05)');g.addColorStop(.42,'rgba(255,255,255,0)');g.addColorStop(.62,'rgba(255,255,255,0)');g.addColorStop(.7,'rgba(255,255,255,.1)');g.addColorStop(.76,'rgba(255,255,255,0)');
 x.fillStyle=g;x.fillRect(0,0,256,256);LT=new T.CanvasTexture(c);return LT}
function lensMesh(pts,a){const geo=new T.ShapeGeometry(new T.Shape(pts)),uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/(2*a)+.5,uv.getY(i)/(2*a)+.5);
 return new T.Mesh(geo,new T.MeshBasicMaterial({map:lensTex(),transparent:true,depthWrite:false,toneMapped:false}))}
let SH;
function sheenTex(){if(SH)return SH;const c=document.createElement('canvas');c.width=8;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);
 g.addColorStop(0,'rgba(255,255,255,.05)');g.addColorStop(.1,'rgba(255,255,255,.34)');g.addColorStop(.2,'rgba(255,255,255,.1)');g.addColorStop(.42,'rgba(255,255,255,0)');g.addColorStop(.85,'rgba(255,255,255,0)');g.addColorStop(.95,'rgba(255,255,255,.1)');g.addColorStop(1,'rgba(255,255,255,0)');
 x.fillStyle=g;x.fillRect(0,0,8,256);SH=new T.CanvasTexture(c);return SH}
function sheen(shape,y0,y1,z,k){const geo=new T.ShapeGeometry(shape,24),uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.5,(uv.getY(i)-y0)/(y1-y0));
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:sheenTex(),transparent:true,opacity:k,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));m.position.z=z;return m}
function makeFront(f){
 const g=new T.Group(),u=.1,a=f.lw*u/2,b=a*f.h,br=f.br*u/2,cx=br+a,wr=.07;
 const lensM=new T.MeshPhysicalMaterial({color:C('#ffffff'),transparent:true,opacity:.1,roughness:0,metalness:0,envMapIntensity:1.6,depthWrite:false});
 const ext=(shape,d,m,z)=>{const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelThickness:.09,bevelSize:.065,bevelSegments:4,steps:1,curveSegments:24});const me=new T.Mesh(geo,m);me.position.z=z-d/2;return me};
 const metal=f.rim?new T.MeshStandardMaterial({color:C(f.rim),metalness:1,roughness:.18,envMapIntensity:1.2}):null;
 const am=acetate(f.style=='brow'?f.brow:f.col,f.matte);
 for(const sg of[1,-1]){
  const L=new T.Group();
  if(f.style=='full'){
   const t=f.t,o=lensPts(f.shape,a,b,sg),i=lensPts(f.shape,a-t,b-t,sg),sp=new T.Shape(o);sp.holes.push(new T.Path(i));
   L.add(ext(sp,.34,am,0));L.add(lensMesh(i,a));L.add(sheen(sp,-b,b,.27,f.matte?.35:f.col=='tort'?.7:1));
   const ep=new T.Shape([new T.Vector2(sg*(a-.25),b*.12),new T.Vector2(sg*(a+.3),b*.2),new T.Vector2(sg*(a+.3),b*.72),new T.Vector2(sg*(a-.25),b*.8)]);L.add(ext(ep,.34,am,-.05));
  }else{
   const ring=lensPts(f.shape,a-.06,b-.06,sg).map(v=>V(v.x,v.y,0));
   L.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ring,true),160,.055,8,true),metal));
   L.add(lensMesh(lensPts(f.shape,a-.08,b-.08,sg),a));
   const cut=b*.02,o=lensPts(f.shape,a+.04,b+.04,sg).filter(v=>v.y>cut),inn=lensPts(f.shape,a-.26,b-.58,sg).filter(v=>v.y>cut).reverse();
   const sort=arr=>arr.sort((p,q)=>Math.atan2(p.y,p.x*sg)-Math.atan2(q.y,q.x*sg));
   sort(o);sort(inn);inn.reverse();
   {const bs=new T.Shape([...o,...inn]);L.add(ext(bs,.32,am,.1));L.add(sheen(bs,cut,b+.04,.36,1))}
   const pm=new T.MeshPhysicalMaterial({color:C('#f2f5f5'),transparent:true,opacity:.18,roughness:.1,depthWrite:false});
   const pad=new T.Mesh(new T.SphereGeometry(.2,16,12),pm);pad.scale.set(.6,1.1,.3);pad.position.set(-sg*(a-.55),-b*.28,-.4);L.add(pad);
  }
  if(f.rivet){const rv=new T.Mesh(new T.CylinderGeometry(.085,.085,.05,20),new T.MeshStandardMaterial({color:C(f.rivet),metalness:1,roughness:.2}));rv.rotation.x=Math.PI/2;rv.position.set(sg*(a-.22),b*.6,.32);L.add(rv)}
  L.position.x=sg*cx;L.rotation.y=sg*wr;g.add(L);
 }
 if(f.style=='full'){
  const yb=f.shape=='hexa'?b*.7:b*.62,bt=f.shape=='way'?b*.95:b*.9,bb=f.shape=='way'?b*.3:b*.25;
  const bs=new T.Shape([new T.Vector2(-br-.25,bt),new T.Vector2(br+.25,bt),new T.Vector2(br+.25,bb),new T.Vector2(br*.5,yb-.1),new T.Vector2(0,yb),new T.Vector2(-br*.5,yb-.1),new T.Vector2(-br-.25,bb)]);
  g.add(ext(bs,.3,am,.02));g.add(sheen(bs,bb,bt,.27,f.matte?.35:f.col=='tort'?.7:1));
 }else{
  g.add(new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(V(br,b*.55,.05),V(0,b*.72,.12),V(-br,b*.55,.05)),24,.065,8),metal));
  g.add(new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(V(br,b*.2,.0),V(0,b*.32,.08),V(-br,b*.2,0)),24,.05,8),metal));
 }
 g.userData={a,b,br,cx};return g}


/* temple arms, matched to each product photo */
const TEMPLES={Aurel:{m:'metal',c:'#c9a65a',tip:'#121212',r:.07},Noir:{m:'metal',c:'#d0ab62',tip:'#0e0e0e',r:.08},Clubline:{m:'ace',c:'#121212',r:.13},Hexa:{m:'metal',c:'#c6b48a',tip:'#3a1a08',r:.06},Wayfarer:{m:'ace',c:'#141414',r:.17,matte:1}};
function makeLive(f){
 const g=makeFront(f),{a,b,cx}=g.userData,tl=f.tp/10,sp=TEMPLES[f.name];
 const mm=sp.m=='metal'?new T.MeshStandardMaterial({color:C(sp.c),metalness:1,roughness:.2,envMapIntensity:1.1}):acetate(sp.c,sp.matte);
 const tipM=sp.tip?acetate(sp.tip):mm,ey=b*.45;
 for(const sg of[1,-1]){
  const hx=sg*(cx+a*Math.cos(.07)+.12),hz=-a*Math.sin(.07)-.25;
  const hb=new T.Mesh(new T.BoxGeometry(.35,.4,.7),sp.m=='metal'?mm:acetate(sp.c,sp.matte));hb.position.set(hx-sg*.05,ey,hz-.2);g.add(hb);
  const main=new T.CatmullRomCurve3([V(hx,ey,hz-.4),V(sg*(Math.abs(hx)+.25),ey-.35,-4),V(sg*7.35,ey-1.4,-tl*.72)]);
  const t=new T.Mesh(new T.TubeGeometry(main,40,sp.r,10),mm);if(sp.m=='ace')t.scale.y=1.6;g.add(t);
  const tip=new T.CatmullRomCurve3([V(sg*7.35,ey-1.4,-tl*.72),V(sg*7.35,ey-1.85,-tl*.84),V(sg*7.2,ey-3,-tl*.97)]);
  g.add(new T.Mesh(new T.TubeGeometry(tip,20,sp.r*1.25,10),tipM));
 }
 /* invisible head that hides the arms behind the face and ears */
 const occ=new T.Mesh(new T.SphereGeometry(1,40,28),new T.MeshBasicMaterial({colorWrite:false}));
 occ.scale.set(7.15,9.6,10.2);occ.position.set(0,-1.6,-11.6);occ.renderOrder=-1;g.add(occ);
 return g}
window.FF={F,makeLive,makeEnv,C};
