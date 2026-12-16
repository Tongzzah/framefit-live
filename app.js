import {FaceLandmarker,FilesetResolver} from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';

const T=THREE,{F,makeLive,makeEnv}=window.FF;
const $=id=>document.getElementById(id);
const view=$('view'),video=$('video'),photo=$('photo'),gl=$('gl');
const FACES=['face1','face2','face3'];
const PD_CM=6.3;           // assumed pupillary distance used for true-to-scale sizing
const st={mode:null,sel:0,face:0,fit:1,favs:new Set(),tracked:false};
let lm=null,stream=null,W=0,H=0,lastT=-1,first=true;

/* ---------- renderer ---------- */
const R=new T.WebGLRenderer({canvas:gl,antialias:true,alpha:true});
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const sc=new T.Scene();sc.environment=makeEnv(R);
sc.add(new T.HemisphereLight('#ffffff','#3a3a3a',.5));{const d=new T.DirectionalLight('#fff',1.1);d.position.set(-3,5,8);sc.add(d)}
const cam=new T.OrthographicCamera(0,1,0,-1,-6000,6000);
const rig=new T.Group();sc.add(rig);rig.visible=false;
const models={};
function setModel(i){rig.clear();rig.add(models[i]||(models[i]=makeLive(F[i])))}

function resize(){W=innerWidth;H=innerHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(W,H,false);
 cam.right=W;cam.bottom=-H;cam.updateProjectionMatrix();if(st.mode=='photo')placePhoto()}
addEventListener('resize',resize);resize();

/* ---------- source → screen mapping (object-fit: cover) ---------- */
function srcBox(){const sw=st.mode=='cam'?video.videoWidth:photo.naturalWidth,sh=st.mode=='cam'?video.videoHeight:photo.naturalHeight;
 const s=Math.max(W/sw,H/sh);return {sw,sh,s,ox:(W-sw*s)/2,oy:(H-sh*s)*(st.mode=='photo'?.35:.5)}}
function placePhoto(){const b=srcBox();Object.assign(photo.style,{left:b.ox+'px',top:b.oy+'px',width:b.sw*b.s+'px',height:b.sh*b.s+'px'})}

/* ---------- pose from landmarks ---------- */
const tmpQ=new T.Quaternion(),tmpM=new T.Matrix4(),tgt={p:new T.Vector3(),q:new T.Quaternion(),s:1};
function update(l,mat){
 if(!l){st.tracked=false;setStatus();return}
 const b=srcBox(),P=i=>new T.Vector3(b.ox+l[i].x*b.sw*b.s,-(b.oy+l[i].y*b.sh*b.s),-l[i].z*b.sw*b.s);
 const iL=P(468),iR=P(473),mid=iL.clone().add(iR).multiplyScalar(.5);
 const X=P(263).sub(P(33)).normalize(),Yt=P(10).sub(P(152)),Z=new T.Vector3().crossVectors(X,Yt).normalize(),Y=new T.Vector3().crossVectors(Z,X);
 if(mat){tmpM.fromArray(mat.data);tmpM.extractRotation(tmpM);tmpQ.setFromRotationMatrix(tmpM);X.set(1,0,0).applyQuaternion(tmpQ);Y.set(0,1,0).applyQuaternion(tmpQ);Z.set(0,0,1).applyQuaternion(tmpQ)}
 else{tmpM.makeBasis(X,Y,Z);tmpQ.setFromRotationMatrix(tmpM)}
 const s=iL.distanceTo(iR)/PD_CM;                       // screen px per cm
 const nb=P(168);
 tgt.p.set(mid.x,mid.y,nb.z).addScaledVector(Y,-.2*s).addScaledVector(Z,.9*s);
 tgt.q.copy(tmpQ);tgt.s=s*st.fit;
 const k=(st.mode=='photo'||first)?1:.55;first=false;
 rig.position.lerp(tgt.p,k);rig.quaternion.slerp(tgt.q,k);rig.scale.setScalar(rig.scale.x+(tgt.s-rig.scale.x)*k);
 st.tracked=true;setStatus()}
function setStatus(){rig.visible=st.tracked;$('status').classList.toggle('ok',st.tracked);
 $('status').lastElementChild.textContent=st.tracked?'Face tracked':'Looking for your face…'}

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
function stopCam(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}video.srcObject=null}

async function startPhoto(){$('msg').textContent='';
 try{await initTracker();st.mode='photo';enter()}catch(e){$('load').classList.remove('on');$('msg').textContent='Could not load face tracking. Check your internet connection.'}}
let faceJob=0;
async function showFace(i){const job=++faceJob;st.face=i;const src=`assets/${FACES[i]}.jpg`;
 if(!photo.src.endsWith(src))photo.src=src;try{await photo.decode()}catch(e){}if(job!==faceJob||!photo.naturalWidth)return;placePhoto();
 await lm.setOptions({runningMode:'IMAGE'});if(job!==faceJob)return;const r=lm.detect(photo);update(r.faceLandmarks[0],r.facialTransformationMatrixes?.[0]);renderFaces()}

function enter(){$('start').hidden=true;$('ui').hidden=false;view.classList.toggle('mirror',st.mode=='cam');
 video.hidden=st.mode!='cam';photo.hidden=st.mode!='photo';$('faces').classList.toggle('on',st.mode=='photo');
 st.tracked=false;setStatus();renderUI();const h=$('hint');h.classList.add('on');setTimeout(()=>h.classList.remove('on'),2600)}
function leave(){stopCam();st.mode=null;rig.visible=false;$('ui').hidden=true;$('start').hidden=false}

/* ---------- ui ---------- */
const TH=[];
function thumbs(){return Promise.all(F.map((f,i)=>new Promise(res=>{const im=new Image();im.onload=()=>{const [x0,y0,x1,y1]=f.box,p=(x1-x0)*.1,c=document.createElement('canvas');c.width=240;c.height=140;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,240,140);
 const sw=x1-x0+2*p,sh=y1-y0+2*p,k=Math.min(240/sw,140/sh);x.drawImage(im,x0-p,y0-p,sw,sh,(240-sw*k)/2,(140-sh*k)/2,sw*k,sh*k);TH[i]=c.toDataURL('image/jpeg',.9);res()};im.onerror=res;im.src=`assets/${f.img}.jpg`})))}
const FITS=[['Narrow',.96],['Medium',1],['Wide',1.04]];
function renderUI(){const f=F[st.sel];setModel(st.sel);
 $('name').textContent=f.name;$('sub').textContent=`RM ${f.price} · ${f.kind} · ${f.lw}□${f.br}–${f.tp}`;
 $('car').innerHTML=F.map((g,i)=>`<button class="th${i==st.sel?' on':''}" data-i="${i}" aria-label="${g.name}"><img src="${TH[i]||''}" alt=""></button>`).join('');
 $('fav').classList.toggle('on',st.favs.has(st.sel));
 $('fit').firstElementChild.innerHTML=FITS.map(([l,v])=>`<button class="${v==st.fit?'on':''}" data-v="${v}">${l}</button>`).join('');
 if(st.mode=='photo'&&lm)showFace(st.face)}
function renderFaces(){$('faces').innerHTML=FACES.map((n,i)=>`<button class="${i==st.face?'on':''}" data-f="${i}" aria-label="Sample face ${i+1}"><img src="assets/${n}.jpg" alt=""></button>`).join('')}
$('car').onclick=e=>{const b=e.target.closest('[data-i]');if(b){st.sel=+b.dataset.i;renderUI()}};
$('faces').onclick=e=>{const b=e.target.closest('[data-f]');if(b)showFace(+b.dataset.f)};
$('fit').onclick=e=>{const b=e.target.closest('[data-v]');if(b){st.fit=+b.dataset.v;renderUI()}};
$('fitBtn').onclick=()=>{$('fit').hidden=!$('fit').hidden};
$('fav').onclick=()=>{st.favs.has(st.sel)?st.favs.delete(st.sel):st.favs.add(st.sel);renderUI()};
$('go').onclick=startCam;$('demo').onclick=startPhoto;$('back').onclick=leave;
let sx=null;
view.parentElement.addEventListener('pointerdown',e=>{if(!e.target.closest('button,a'))sx=e.clientX});
addEventListener('pointerup',e=>{if(sx==null||!st.mode)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)<50)return;st.sel=(st.sel+(dx<0?1:F.length-1))%F.length;renderUI()});

/* ---------- photo capture ---------- */
let shotUrl='';
$('shot').onclick=()=>{const dpr=Math.min(devicePixelRatio||1,2),c=document.createElement('canvas');c.width=W*dpr;c.height=H*dpr;const x=c.getContext('2d'),b=srcBox();
 x.save();if(st.mode=='cam'){x.translate(c.width,0);x.scale(-1,1)}x.scale(dpr,dpr);
 x.drawImage(st.mode=='cam'?video:photo,b.ox,b.oy,b.sw*b.s,b.sh*b.s);R.render(sc,cam);
 x.setTransform(1,0,0,1,0,0);if(st.mode=='cam'){x.translate(c.width,0);x.scale(-1,1)}x.filter='drop-shadow(0 4px 4px rgba(0,0,0,.3))';x.drawImage(gl,0,0,c.width,c.height);x.restore();
 shotUrl=c.toDataURL('image/jpeg',.92);$('snapImg').src=shotUrl;$('save').href=shotUrl;$('share').hidden=!navigator.canShare;$('snap').classList.add('on')};
$('snapClose').onclick=()=>$('snap').classList.remove('on');
$('share').onclick=async()=>{try{const blob=await (await fetch(shotUrl)).blob(),file=new File([blob],'framefit.jpg',{type:'image/jpeg'});
 if(navigator.canShare({files:[file]}))await navigator.share({files:[file],title:'My FrameFit try-on'})}catch(e){}};

/* ---------- loop ---------- */
function loop(){requestAnimationFrame(loop);
 if(st.mode=='cam'&&lm&&video.readyState>=2&&video.currentTime!==lastT){lastT=video.currentTime;const r=lm.detectForVideo(video,performance.now());update(r.faceLandmarks[0],r.facialTransformationMatrixes?.[0])}
 if(st.mode)R.render(sc,cam)}
thumbs().then(()=>{renderUI()});
loop();
