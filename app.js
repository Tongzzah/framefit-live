import {FaceLandmarker,FilesetResolver} from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';

const T=THREE,{F,makeLive,makeEnv}=window.FF;
const $=id=>document.getElementById(id);
const view=$('view'),video=$('video'),photo=$('photo'),gl=$('gl'),panes=$('panes');
const paneEls=[...panes.children].map(p=>({box:p,vid:p.querySelector('video'),img:p.querySelector('img')}));
const FACES=['face1','face2','face3'];
const PD_CM=6.3;           // assumed pupillary distance used for true-to-scale sizing
const st={mode:null,view:'try',sel:0,selB:2,face:0,fit:1,favs:new Set(),tracked:false,last:null,here:null};
let lm=null,stream=null,W=0,H=0,CH=0,lastT=-1,first=true;

/* ---------- sample store data (prototype) ---------- */
const OUTLETS=[
 {n:'Mid Valley Megamall',a:'Kuala Lumpur',lat:3.1176,lng:101.6774},
 {n:'Sunway Pyramid',a:'Petaling Jaya',lat:3.0726,lng:101.6067},
 {n:'Pavilion Kuala Lumpur',a:'Bukit Bintang',lat:3.1490,lng:101.7133},
 {n:'Paradigm Mall PJ',a:'Petaling Jaya',lat:3.1049,lng:101.5960},
 {n:'IOI City Mall',a:'Putrajaya',lat:2.9700,lng:101.7130}];
/* 2 = in stock, 1 = low stock, 0 = out of stock; rows follow F (frames), columns follow OUTLETS */
const STOCK=[[2,1,2,0,2],[2,2,0,1,2],[1,0,2,2,1],[0,2,1,2,0],[2,2,2,1,2]];
const SLAB=['Out of stock','Low stock','In stock'];

/* ---------- renderer ---------- */
const R=new T.WebGLRenderer({canvas:gl,antialias:true,alpha:true});
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const sc=new T.Scene();sc.environment=makeEnv(R);
sc.add(new T.HemisphereLight('#ffffff','#3a3a3a',.5));{const d=new T.DirectionalLight('#fff',1.1);d.position.set(-3,5,8);sc.add(d)}
const cam=new T.OrthographicCamera(0,1,0,-1,-6000,6000);
const rigA=new T.Group(),rigB=new T.Group();sc.add(rigA,rigB);rigA.visible=rigB.visible=false;
const cache={a:{},b:{}};
function setRig(g,slot,i){if(g.userData.i===i)return;g.clear();g.add(cache[slot][i]||(cache[slot][i]=makeLive(F[i])));g.userData.i=i}

function resize(){W=innerWidth;H=innerHeight;fitPanes();R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(W,H,false);
 cam.right=W;cam.bottom=-H;cam.updateProjectionMatrix();panes.style.height=CH+'px';if(st.mode=='photo')placePhoto();if(st.view=='cmp')placePanes()}
function fitPanes(){const pn=$('cmpPanel'),t=st.view=='cmp'&&pn.offsetHeight?pn.getBoundingClientRect().top+22:H*.6;CH=Math.round(Math.min(H,t));panes.style.height=CH+"px"}
addEventListener('resize',resize);resize();

/* ---------- source → screen boxes (cover) ---------- */
const srcW=()=>st.mode=='cam'?video.videoWidth:photo.naturalWidth,srcH=()=>st.mode=='cam'?video.videoHeight:photo.naturalHeight;
function srcBox(){const sw=srcW(),sh=srcH(),s=Math.max(W/sw,H/sh);return {s,ox:(W-sw*s)/2,oy:(H-sh*s)*(st.mode=='photo'?.35:.5),sw,sh}}
/* one compare panel: k = 0 left, 1 right (in the view's own, possibly mirrored, coordinates) */
function paneBox(k){const sw=srcW(),sh=srcH(),w=W/2,x0=k*w,s=Math.max(w/sw,CH/sh);
 let fx=sw/2,fy=sh*.45;if(st.mode=='photo'&&st.last){const l=st.last;fx=(l[468].x+l[473].x)/2*sw;fy=(l[468].y+l[473].y)/2*sh}
 const ox=Math.min(x0,Math.max(x0+w-sw*s,x0+w/2-fx*s)),oy=st.mode=='photo'?Math.min(0,Math.max(CH-sh*s,CH*.42-fy*s)):(CH-sh*s)/2;
 return {s,ox,oy,sw,sh,x0}}
function placePhoto(){const b=srcBox();Object.assign(photo.style,{left:b.ox+'px',top:b.oy+'px',width:b.sw*b.s+'px',height:b.sh*b.s+'px'})}
function placePanes(){paneEls.forEach((p,k)=>{const b=paneBox(k),el=st.mode=='cam'?p.vid:p.img;
 Object.assign(el.style,{left:(b.ox-b.x0)+'px',top:b.oy+'px',width:b.sw*b.s+'px',height:b.sh*b.s+'px'})})}

/* ---------- head pose (kept in source-image pixels, then placed into each view) ---------- */
const tmpQ=new T.Quaternion(),tmpM=new T.Matrix4(),pose={p:new T.Vector3(),q:new T.Quaternion(),s:1},tp=new T.Vector3();
function update(l,mat){
 if(!l){st.tracked=false;setStatus();return}
 st.last=l;const sw=srcW(),sh=srcH(),P=i=>new T.Vector3(l[i].x*sw,-l[i].y*sh,-l[i].z*sw);
 const iL=P(468),iR=P(473),mid=iL.clone().add(iR).multiplyScalar(.5);
 const X=P(263).sub(P(33)).normalize(),Yt=P(10).sub(P(152)),Z=new T.Vector3().crossVectors(X,Yt).normalize(),Y=new T.Vector3().crossVectors(Z,X);
 if(mat){tmpM.fromArray(mat.data);tmpM.extractRotation(tmpM);tmpQ.setFromRotationMatrix(tmpM);X.set(1,0,0).applyQuaternion(tmpQ);Y.set(0,1,0).applyQuaternion(tmpQ);Z.set(0,0,1).applyQuaternion(tmpQ)}
 else{tmpM.makeBasis(X,Y,Z);tmpQ.setFromRotationMatrix(tmpM)}
 const s=iL.distanceTo(iR)/PD_CM;                       // source px per cm
 tp.set(mid.x,mid.y,P(168).z).addScaledVector(Y,-.2*s).addScaledVector(Z,.9*s);
 const k=(st.mode=='photo'||first)?1:.55;first=false;
 pose.p.lerp(tp,k);pose.q.slerp(tmpQ,k);pose.s+=(s-pose.s)*k;
 st.tracked=true;setStatus();if(st.view=='cmp'&&st.mode=='photo')placePanes()}
function place(g,b){g.position.set(b.ox+pose.p.x*b.s,-b.oy+pose.p.y*b.s,pose.p.z*b.s);g.quaternion.copy(pose.q);g.scale.setScalar(pose.s*b.s*st.fit)}
function setStatus(){$('status').classList.toggle('ok',st.tracked);$('status').lastElementChild.textContent=st.tracked?'Face tracked':'Looking for your face…'}

/* ---------- face tracking ---------- */
async function initTracker(){if(lm)return;$('load').classList.add('on');
 const fs=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
 const opts=d=>({baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate:d},runningMode:'VIDEO',numFaces:1,outputFacialTransformationMatrixes:true});
 try{lm=await FaceLandmarker.createFromOptions(fs,opts('GPU'))}catch(e){lm=await FaceLandmarker.createFromOptions(fs,opts('CPU'))}
 $('load').classList.remove('on')}

async function startCam(){$('msg').textContent='';
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('This browser has no camera access here. Open the link in Chrome or Safari over https.');
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720}},audio:false});
  video.srcObject=stream;await video.play();
  await initTracker();await lm.setOptions({runningMode:'VIDEO'});
  st.mode='cam';first=true;lastT=-1;enter();
 }catch(e){$('load').classList.remove('on');stopCam();
  $('msg').textContent=e.name=='NotAllowedError'?'Camera permission was blocked. Allow it in your browser settings, or try a sample photo.':(e.message||'Could not start the camera.')}}
function stopCam(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}video.srcObject=null;paneEls.forEach(p=>p.vid.srcObject=null)}

async function startPhoto(){$('msg').textContent='';
 try{await initTracker();st.mode='photo';enter();showFace(st.face)}catch(e){$('load').classList.remove('on');$('msg').textContent='Could not load face tracking. Check your internet connection.'}}
let faceJob=0;
async function showFace(i){const job=++faceJob;st.face=i;const src=`assets/${FACES[i]}.jpg`;
 if(!photo.src.endsWith(src))photo.src=src;try{await photo.decode()}catch(e){}if(job!==faceJob||!photo.naturalWidth)return;placePhoto();
 paneEls.forEach(p=>p.img.src=photo.src);
 await lm.setOptions({runningMode:'IMAGE'});if(job!==faceJob)return;const r=lm.detect(photo);update(r.faceLandmarks[0],r.facialTransformationMatrixes?.[0]);renderFaces();if(st.view=='cmp')placePanes()}

function enter(){$('start').hidden=true;st.view='try';showView();view.classList.toggle('mirror',st.mode=='cam');
 video.hidden=st.mode!='cam';photo.hidden=st.mode!='photo';$('faces').classList.toggle('on',st.mode=='photo');
 paneEls.forEach(p=>{p.vid.hidden=st.mode!='cam';p.img.hidden=st.mode!='photo'});
 st.tracked=false;setStatus();renderUI();const h=$('hint');h.classList.add('on');setTimeout(()=>h.classList.remove('on'),2600)}
function leave(){closeStores();stopCam();st.mode=null;st.view='try';rigA.visible=rigB.visible=false;$('ui').hidden=true;$('cmp').hidden=true;panes.hidden=true;$('start').hidden=false}
function showView(){const c=st.view=='cmp';$('ui').hidden=c;$('cmp').hidden=!c;panes.hidden=!c;view.classList.toggle('cmp',c);fitPanes()}

/* ---------- try-on ui ---------- */
const TH=[];
function thumbs(){return Promise.all(F.map((f,i)=>new Promise(res=>{const im=new Image();im.onload=()=>{const [x0,y0,x1,y1]=f.box,p=(x1-x0)*.1,c=document.createElement('canvas');c.width=240;c.height=140;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,240,140);
 const sw=x1-x0+2*p,sh=y1-y0+2*p,k=Math.min(240/sw,140/sh);x.drawImage(im,x0-p,y0-p,sw,sh,(240-sw*k)/2,(140-sh*k)/2,sw*k,sh*k);TH[i]=c.toDataURL('image/jpeg',.9);res()};im.onerror=res;im.src=`assets/${f.img}.jpg`})))}
const FITS=[['Narrow',.96],['Medium',1],['Wide',1.04]];
const nIn=i=>STOCK[i].filter(v=>v>0).length;
function renderUI(){const f=F[st.sel];setRig(rigA,'a',st.sel);
 $('name').textContent=f.name;$('sub').textContent=`RM ${f.price} · ${f.kind} · ${f.lw}□${f.br}–${f.tp}`;
 $('availTxt').textContent=`Available at ${nIn(st.sel)} outlets`;
 $('car').innerHTML=F.map((g,i)=>`<button class="th${i==st.sel?' on':''}" data-i="${i}" aria-label="${g.name}"><img src="${TH[i]||''}" alt=""></button>`).join('');
 $('fav').classList.toggle('on',st.favs.has(st.sel));
 $('fit').firstElementChild.innerHTML=FITS.map(([l,v])=>`<button class="${v==st.fit?'on':''}" data-v="${v}">${l}</button>`).join('');
 if(!$('stores').hidden)renderStores()}
function renderFaces(){$('faces').innerHTML=FACES.map((n,i)=>`<button class="${i==st.face?'on':''}" data-f="${i}" aria-label="Sample face ${i+1}"><img src="assets/${n}.jpg" alt=""></button>`).join('')}
$('car').onclick=e=>{const b=e.target.closest('[data-i]');if(b){st.sel=+b.dataset.i;renderUI()}};
$('faces').onclick=e=>{const b=e.target.closest('[data-f]');if(b)showFace(+b.dataset.f)};
$('fit').onclick=e=>{const b=e.target.closest('[data-v]');if(b){st.fit=+b.dataset.v;renderUI()}};
$('fitBtn').onclick=()=>{$('fit').hidden=!$('fit').hidden};
$('fav').onclick=()=>{st.favs.has(st.sel)?st.favs.delete(st.sel):st.favs.add(st.sel);renderUI()};
$('go').onclick=startCam;$('demo').onclick=startPhoto;$('back').onclick=leave;
let sx=null;
view.parentElement.addEventListener('pointerdown',e=>{sx=(st.view=='try'&&$('stores').hidden&&!e.target.closest('button,a,#stores'))?e.clientX:null});
addEventListener('pointerup',e=>{if(sx==null||!st.mode)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)<50)return;st.sel=(st.sel+(dx<0?1:F.length-1))%F.length;renderUI()});

/* ---------- compare ---------- */
function openCmp(){closeStores();if(st.selB==st.sel)st.selB=(st.sel+1)%F.length;st.view='cmp';showView();
 if(st.mode=='cam')paneEls.forEach(p=>{p.vid.srcObject=stream;p.vid.play().catch(()=>{})});else paneEls.forEach(p=>p.img.src=photo.src);
 renderCmp();requestAnimationFrame(()=>{placePanes();requestAnimationFrame(placePanes)})}
function closeCmp(){st.view='try';showView();paneEls.forEach(p=>p.vid.srcObject=null);rigB.visible=false;renderUI()}
const card=f=>`<b>${f.name}</b><span>RM ${f.price} · ${f.kind}<br>${f.lw}□${f.br}–${f.tp}</span>`;
function renderCmp(){setRig(rigA,'a',st.sel);setRig(rigB,'b',st.selB);$('cA').innerHTML=card(F[st.sel]);$('cB').innerHTML=card(F[st.selB]);
 $('cmpChips').innerHTML=F.map((f,i)=>i==st.sel?'':`<button class="${i==st.selB?'on':''}" data-b="${i}">${f.name}</button>`).join('')}
$('cmpBtn').onclick=openCmp;$('cmpBack').onclick=closeCmp;
$('cmpChips').onclick=e=>{const b=e.target.closest('[data-b]');if(b){st.selB=+b.dataset.b;renderCmp()}};
$('keepA').onclick=closeCmp;
$('keepB').onclick=()=>{st.sel=st.selB;closeCmp()};

/* ---------- where to buy ---------- */
const km=(a,b)=>{const r=Math.PI/180,dl=(b.lat-a.lat)*r,dg=(b.lng-a.lng)*r,h=Math.sin(dl/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dg/2)**2;return 12742*Math.asin(Math.sqrt(h))};
function renderStores(){const f=F[st.sel];$('stTitle').textContent=`Where to find ${f.name}`;
 let rows=OUTLETS.map((o,j)=>({...o,s:STOCK[st.sel][j],d:st.here?km(st.here,o):null}));
 rows.sort((a,b)=>st.here?a.d-b.d:b.s-a.s);
 $('stList').innerHTML=rows.map(o=>`<div class="srow"><div><b>${o.n}</b><span>${o.a}${o.d!=null?` · ${o.d<10?o.d.toFixed(1):Math.round(o.d)} km away`:''}</span></div><em class="s${o.s}">${SLAB[o.s]}</em><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.n)}" target="_blank" rel="noopener">Directions</a></div>`).join('')}
function openStores(){renderStores();$('stores').hidden=false}
function closeStores(){$('stores').hidden=true}
$('storeBtn').onclick=openStores;$('avail').onclick=openStores;$('stClose').onclick=closeStores;
$('geo').onclick=()=>{const m=$('geoMsg');if(!navigator.geolocation){m.textContent='Location is not available in this browser.';return}
 m.textContent='Finding you…';navigator.geolocation.getCurrentPosition(p=>{st.here={lat:p.coords.latitude,lng:p.coords.longitude};m.textContent='';renderStores()},
 ()=>{m.textContent='Location was not allowed, so outlets are sorted by stock instead.'},{timeout:10000,maximumAge:600000})};

/* ---------- photo capture ---------- */
let shotUrl='';
$('shot').onclick=()=>{const dpr=Math.min(devicePixelRatio||1,2),c=document.createElement('canvas');c.width=W*dpr;c.height=H*dpr;const x=c.getContext('2d'),b=srcBox();
 x.save();if(st.mode=='cam'){x.translate(c.width,0);x.scale(-1,1)}x.scale(dpr,dpr);
 x.drawImage(st.mode=='cam'?video:photo,b.ox,b.oy,b.sw*b.s,b.sh*b.s);draw();
 x.setTransform(1,0,0,1,0,0);if(st.mode=='cam'){x.translate(c.width,0);x.scale(-1,1)}x.filter='drop-shadow(0 4px 4px rgba(0,0,0,.3))';x.drawImage(gl,0,0,c.width,c.height);x.restore();
 shotUrl=c.toDataURL('image/jpeg',.92);$('snapImg').src=shotUrl;$('save').href=shotUrl;$('share').hidden=!navigator.canShare;$('snap').classList.add('on')};
$('snapClose').onclick=()=>$('snap').classList.remove('on');
$('share').onclick=async()=>{try{const blob=await (await fetch(shotUrl)).blob(),file=new File([blob],'framefit.jpg',{type:'image/jpeg'});
 if(navigator.canShare({files:[file]}))await navigator.share({files:[file],title:'My FrameFit try-on'})}catch(e){}};

/* ---------- render ---------- */
function draw(){R.setScissorTest(false);R.clear();
 if(st.view!='cmp'){rigB.visible=false;rigA.visible=st.tracked;if(st.tracked)place(rigA,srcBox());R.render(sc,cam);return}
 const a=st.mode=='cam'?1:0;   // in the mirrored camera view, the left pane on screen is pane 1
 R.autoClear=false;R.setScissorTest(true);
 for(const [g,o,k] of [[rigA,rigB,a],[rigB,rigA,1-a]]){o.visible=false;g.visible=st.tracked;if(st.tracked)place(g,paneBox(k));R.setScissor(k*W/2,H-CH,W/2,CH);R.render(sc,cam)}
 R.setScissorTest(false);R.autoClear=true}
function loop(){requestAnimationFrame(loop);
 if(st.mode=='cam'&&lm&&video.readyState>=2&&video.currentTime!==lastT){lastT=video.currentTime;const r=lm.detectForVideo(video,performance.now());update(r.faceLandmarks[0],r.facialTransformationMatrixes?.[0])}
 if(st.mode)draw()}
thumbs().then(()=>{renderUI()});
loop();
