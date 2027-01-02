try{
/* ===== Muskelkroppen och övningsfiguren i 3D: scen (window.SPKROPP). Kontrakt: docs/KROPP.md =====
   K.scen(el,{niva,rm,namn}) -> scen som bara ritar när något rör sig: begar() ritar en bild, lev(true) håller den i gång, rorelse(dt,t) körs före varje bild.
   Vridning med drag och piltangenter, zoom med två fingrar eller Ctrl+hjul. */
(()=>{
const K=window.SPKROPP=Object.assign(window.SPKROPP||{},{bas:'kropp/',filer:null,byte:null});
K.farg={amber:0xffc233,cyan:0x52d6ff};
K.scen=async(el,o={})=>{const T=window.SP3,hog=o.niva==='hog',rm=!!o.rm;
  const renderer=new T.WebGLRenderer({antialias:!hog,powerPreference:'high-performance'}); // kastar om WebGL saknas
  const duk=renderer.domElement,scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.1,60),avbrott=new AbortController(),stang=[];
  renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1;renderer.info.autoReset=false;scene.background=new T.Color(0x04060b);
  Object.assign(duk.style,{display:'block',width:'100%',height:'100%',touchAction:'pan-y',outlineOffset:'-3px',cursor:'grab'});
  duk.tabIndex=0;duk.setAttribute('role','img');duk.setAttribute('aria-label',(o.namn||'3D-modell')+'. Vrid med piltangenterna.');el.appendChild(duk);
  const s={T,el,scene,camera,renderer,hog,rm,duk,signal:avbrott.signal,u:{uTid:{value:0}},last:0,stangd:false,
    // kamera: az/el i radianer, avst i meter, mål; önskade värden i m, visade i v
    m:{az:0,el:.05,av:4,x:0,y:.86,z:0,zoom:1},v:{},grans:{el:[-.25,.9],zoom:[1,2.6]}};
  s.v={...s.m};
  /* ---- Filer ---- */
  s.hamta=async n=>{const r=await fetch((o.bas??K.bas)+(((o.filer||K.filer)||{})[n]||n),{signal:s.signal});if(!r.ok)throw Error(n+' '+r.status);const b=await r.arrayBuffer(),u=new Uint8Array(b);s.last+=u.length;
    if(!n.endsWith('.glb')||u[0]!==123)return b; // build.py packar .glb som gzip i base64 i json
    const t=JSON.parse(new TextDecoder().decode(u)).data,g=Uint8Array.fromBase64?.(t)||Uint8Array.from(atob(t),c=>c.charCodeAt(0));return new Response(new Blob([g]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
  s.json=async n=>JSON.parse(new TextDecoder().decode(await s.hamta(n)));
  s.glb=async n=>new T.GLTFLoader().parseAsync(await s.hamta(n),'');
  s.textur=async n=>{const i=await createImageBitmap(new Blob([await s.hamta(n)]),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),t=new T.Texture(i);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=hog?8:4;t.needsUpdate=true;return t};
  /* ---- Miljö: reflexer från ljuspaneler, golv, sken och stadsljus i oskärpa ---- */
  let env=null;const miljo=()=>{env?.dispose();const R=new T.Scene(),p=(w,h,x,y,z,c,k)=>{const q=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));q.position.set(x,y,z);q.lookAt(0,1,0);R.add(q)};
    R.background=new T.Color(0x070c15);p(5,1.2,0,6,1,0xdfeaff,5);p(.7,4,-6,2,2,0x6fc4e8,3.2);p(.6,4,6,2,-1,0xe8b070,2.2);p(3,.5,3,1,6,0xdfe8f5,1.6);p(.7,4,-3,2,-6,0x6fc4e8,2);
    const g=new T.PMREMGenerator(renderer);env=g.fromScene(R,.03);g.dispose();R.traverse(q=>{q.geometry?.dispose();q.material?.dispose()});scene.environment=env.texture};miljo();
  // lyser bara på redskapen: musklerna har eget ljus i sin skuggare
  for(const[c,k,p]of[[0xdce9ff,2.4,[-3,5,4]],[0xffb866,1.5,[4,2,-3]],[0x59c8ff,1.6,[-4,2,-4]]]){const l=new T.DirectionalLight(c,k);l.position.set(...p);scene.add(l)}
  const golv=new T.Mesh(new T.CircleGeometry(7,64),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uR:{value:o.golv||.62},uTid:s.u.uTid,uGa:s.u.uGa={value:0}},vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vP;uniform float uR,uTid,uGa;
float ring(float r,float R,float w){float a=fwidth(r)*.8+w;return 1.-smoothstep(a*.4,a,abs(r-R));}
void main(){float r=length(vP),a=atan(vP.y,vP.x)/6.2831853;vec3 c=vec3(.006,.010,.018),cy=vec3(.08,.62,1.),am=vec3(1.,.55,.08);
 float ut=exp(-r*r*.16);vec2 g=abs(fract((vP+vec2(0.,uGa))*4.)-.5),w=fwidth(vP*4.);float nat=max(1.-smoothstep(0.,w.x*1.3,.5-g.x),1.-smoothstep(0.,w.y*1.3,.5-g.y))*(1.-smoothstep(.1,.9,max(w.x,w.y)));
 c+=cy*nat*.05*ut+cy*.05*exp(-pow(r/uR,2.)*1.2);
 c+=cy*ring(r,uR,.003)*.9+am*ring(r,uR*1.07,.0015)*.45+cy*ring(r,uR*1.45,.001)*.22;
 float t=step(.5,fract(a*120.));c+=cy*t*step(uR*1.09,r)*step(r,uR*1.12)*.35;t=step(.82,fract(a*12.));c+=am*t*step(uR*1.15,r)*step(r,uR*1.165)*.8;
 gl_FragColor=vec4(c,exp(-r*r*.10)*(1.-smoothstep(5.,7.,r)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));golv.rotation.x=-Math.PI/2;golv.renderOrder=-1;scene.add(golv);
  { // natthimlen och husen utanför: en tub med hus i två djup och tända fönster, suddig som genom ett glasparti
    const m=new T.Mesh(new T.CylinderGeometry(24,24,16,48,1,true),new T.ShaderMaterial({side:1,depthWrite:false,vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 vP;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec3 rad(float a,float y,float n,float fro,float top,float ljus){float k=floor(a*n),x=fract(a*n),H=top*(.25+.75*pow(h(vec2(k,fro)),1.6)),mj=.12;float hus=smoothstep(.02,.10,x)*smoothstep(.98,.90,x)*(1.-smoothstep(H-mj,H+mj,y));
 vec2 g=vec2(x*6.,y*4.6),c=floor(g),f=fract(g)-.5;float r=h(c+k*7.3+fro),pa=step(.70,r)*(1.-smoothstep(.12,.52,length(f*vec2(1.,.9))));
 vec3 kul=mix(vec3(1.,.58,.18),vec3(.25,.70,1.),step(.45,h(vec2(k+3.,fro+1.))));return vec3(.004,.009,.017)*hus*ljus+kul*pa*hus*ljus*(.35+.65*fract(r*17.))*.16;}
void main(){float a=atan(vP.z,vP.x)/6.2831853+.5,y=vP.y+1.2;vec3 c=vec3(.0012,.0018,.0035)+vec3(.003,.009,.016)*exp(-max(y,0.)*.42)+vec3(.012,.006,.002)*exp(-max(y,0.)*1.1);
 c+=rad(a,y,92.,3.,5.4,.26);c+=rad(a+.004,y,58.,9.,3.4,.5);c*=smoothstep(-1.6,.6,y);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));m.renderOrder=-2;m.position.y=.4;scene.add(m)}
  { // staden utanför fönstret: oskarpa ljus. Ligger på en egen ring som följer kameran en aning, så att rummet får djup.
    const n=hog?420:260,p=new Float32Array(n*3),c=new Float32Array(n*3),z=new Float32Array(n),r=(a=>()=>(a=a*16807%2147483647)/2147483647)(77),C=[0xffb14a,0xffc233,0x52d6ff,0x2f86d8,0xff7a3d].map(x=>new T.Color(x));
    for(let i=0;i<n;i++){const a=r()*6.283,R=11+r()*9,h=-.5+Math.pow(r(),3)*6.5;p.set([Math.sin(a)*R,h,Math.cos(a)*R],i*3);const k=C[r()*C.length|0],b=.02+.10*r()*r();c.set([k.r*b,k.g*b,k.b*b],i*3);z[i]=.10+r()*r()*.42}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('aZ',new T.BufferAttribute(z,1));
    s.bokeh=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uH:{value:600}},vertexShader:'attribute float aZ;attribute vec3 color;varying vec3 vC;uniform float uH;void main(){vC=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=aZ*uH*projectionMatrix[1][1]/-p.z*.5;}',
      fragmentShader:'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.72,1.,r))*(.6+.4*r*r);gl_FragColor=vec4(vC*a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));s.bokeh.frustumCulled=false;scene.add(s.bokeh)}
  /* ---- Bild ---- */
  let komp=null,bloom=null;
  if(hog){const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});komp=new T.EffectComposer(renderer,rt);komp.addPass(new T.RenderPass(scene,camera));bloom=new T.UnrealBloomPass(new T.Vector2(4,4),.34,.5,.55);komp.addPass(bloom);s.bloom=bloom;komp.addPass(new T.OutputPass())}
  s.storlek=()=>{const w=el.clientWidth||1,h=el.clientHeight||1,pr=Math.min(devicePixelRatio||1,hog?2:1.75);renderer.setPixelRatio(pr);renderer.setSize(w,h,false);komp?.setPixelRatio(pr);komp?.setSize(w,h);bloom?.setSize(w*pr/2,h*pr/2);camera.aspect=w/h;s.bokeh.material.uniforms.uH.value=h*pr;camera.updateProjectionMatrix();s.vidStorlek?.();s.begar()};
  s.stallKamera=()=>{const v=s.v,f=v.av/v.zoom*Math.max(1,(s.minAsp||.62)/camera.aspect),c=Math.cos(v.el);camera.position.set(v.x+Math.sin(v.az)*c*f,v.y+Math.sin(v.el)*f,v.z+Math.cos(v.az)*c*f);if(camera.position.y<.06)camera.position.y=.06;camera.lookAt(v.x,v.y,v.z);camera.updateMatrixWorld()};
  let id=0,forra=0,syns=true,lever=false,behov=1,fart=0;
  const kan=()=>!s.stangd&&syns&&!document.hidden&&!renderer.getContext().isContextLost();
  const bild=t=>{id=0;if(!kan())return;let dt=Math.min(.05,(t-forra)/1000||.016);if(t-forra>400)dt=.016;forra=t;s.u.uTid.value+=dt;
    if(fart&&!drag){s.m.az+=fart*dt;fart*=Math.exp(-dt*3.2);if(Math.abs(fart)<.02)fart=0}
    let kvar=0;const k=rm?1:1-Math.exp(-dt*(drag?26:6.5));for(const n in s.m){const d=s.m[n]-s.v[n];if(Math.abs(d)>1e-4){s.v[n]+=d*k;kvar=1}else s.v[n]=s.m[n]}
    s.stallKamera();const ror=s.rorelse?.(dt,s.u.uTid.value);renderer.info.reset();komp?komp.render(dt):renderer.render(scene,camera);s.matt={anrop:renderer.info.render.calls,tri:renderer.info.render.triangles};s.efter?.();
    behov--;if(kvar||fart||ror||lever||behov>0)s.begar(0)};
  s.begar=(n=1)=>{behov=Math.max(behov,n);if(!id&&kan())id=requestAnimationFrame(bild)};
  s.lev=v=>{lever=v;if(v)s.begar()};s.igang=()=>!!id;
  /* ---- Fingrar, mus, tangenter ---- */
  const P=new Map();let drag=false,flytt=0,av0=0,ned=0;const sig={signal:s.signal};
  const slapp=e=>{if(!P.delete(e.pointerId))return;if(!P.size){drag=false;duk.style.cursor='grab';if(rm)fart=0;if(e.type==='pointerup'&&flytt<8&&performance.now()-ned<600)s.tryck?.(e)}s.begar()};
  duk.addEventListener('pointerdown',e=>{if(e.button)return;P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1){flytt=0;ned=performance.now();fart=0}else av0=0;drag=true;duk.style.cursor='grabbing';try{duk.setPointerCapture(e.pointerId)}catch{}},sig);
  duk.addEventListener('pointermove',e=>{const q=P.get(e.pointerId);if(!q)return;const dx=e.clientX-q[0],dy=e.clientY-q[1];q[0]=e.clientX;q[1]=e.clientY;flytt+=Math.abs(dx)+Math.abs(dy);
    if(P.size>1){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(av0)s.zooma(d/av0);av0=d}else{const k=5.2/(el.clientWidth||400);s.m.az-=dx*k;fart=fart*.6-dx*k*60*.4;fart=Math.max(-5,Math.min(5,fart));if(e.pointerType==='mouse')s.luta(dy*.006);s.vriden?.()}s.begar()},sig);
  for(const n of['pointerup','pointercancel'])duk.addEventListener(n,slapp,sig);
  s.luta=d=>{s.m.el=Math.max(s.grans.el[0],Math.min(s.grans.el[1],s.m.el+d))};s.zooma=k=>{s.m.zoom=Math.max(s.grans.zoom[0],Math.min(s.grans.zoom[1],s.m.zoom*k));s.begar()};
  duk.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();s.zooma(Math.exp(-e.deltaY*.01))},{passive:false,...sig});
  duk.addEventListener('keydown',e=>{const k={ArrowLeft:[-.3,0],ArrowRight:[.3,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]}[e.key];if(k){s.m.az+=k[0];s.luta(k[1]);s.vriden?.()}else if(e.key==='+')s.zooma(1.2);else if(e.key==='-')s.zooma(1/1.2);else return;e.preventDefault();s.begar()},sig);
  // närmaste väg runt: vinklar som ligger flera varv bort räknas om
  s.vand=a=>{s.m.az=a+Math.PI*2*Math.round((s.v.az-a)/(Math.PI*2));fart=0;s.begar(2)};
  /* ---- Livscykel ---- */
  duk.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(id);id=0},sig);
  duk.addEventListener('webglcontextrestored',()=>{if(s.stangd)return;miljo();s.storlek();s.begar(3)},sig);
  const ro=new ResizeObserver(()=>{if(!s.stangd)s.storlek()});ro.observe(el);
  const io=new IntersectionObserver(l=>{syns=l[l.length-1].isIntersecting;if(syns)s.begar()});io.observe(el);
  document.addEventListener('visibilitychange',()=>s.begar(),sig);
  s.stang=()=>{if(s.stangd)return;s.stangd=true;cancelAnimationFrame(id);avbrott.abort();ro.disconnect();io.disconnect();const tx=new Set([env.texture]);
    scene.traverse(q=>{q.geometry?.dispose();q.skeleton?.dispose();for(const m of[q.material].flat())if(m){for(const v of[...Object.values(m),...Object.values(m.uniforms||{}).map(u=>u?.value)])if(v?.isTexture)tx.add(v);m.dispose()}});
    tx.forEach(t=>{t.dispose();t.image?.close?.()});env.dispose();stang.forEach(f=>f());if(komp){komp.passes.forEach(p=>p.dispose?.());komp.dispose()}renderer.dispose();if(!renderer.getContext().isContextLost())renderer.forceContextLoss();duk.remove()};
  s.storlek();return s};
})();

}catch(e){console.warn("kropp3d: 10-kropp.js",e)}
try{
/* ===== Muskelkroppen: SPKROPP.kropp(el,{niva,rm,onVal,onKlar}) -> {farga,valj,vy,ankare,stang}. Modell: tools/kropp/muskler.py =====
   Halva kroppen ligger i filen, den andra ritas speglad. Attributet _d: grupp, skugga, sena, slump. uv: runt muskeln, längs fibern. */
(()=>{
const K=window.SPKROPP,DEL={'Bröst':[1],'Rygg':[2],'Axlar':[3,4,5],'Biceps':[6],'Triceps':[7],'Framsida lår':[8],'Baksida lår':[9],'Säte':[10],'Vader':[11],'Mage':[12]},AV=[];
for(const g in DEL)for(const i of DEL[g])AV[i]=g;K.grupper=Object.keys(DEL);
// ska synas i appen (licensen kräver det), hela listan: src/assets/kropp/kallor.json
K.kalla='Muskelmodell: Z-Anatomy, CC BY-SA 4.0, bearbetad. Bygger på BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 JP';
/* Muskler utan grupp i filen får en egen grupp efter var de sitter: 14 insida lår, 15 underarmar, 16 nacke, 17 skenben. Bara övningsfiguren använder dem.
   Hela sammanhängande bitar flyttas, annars blandas färgerna i trianglarna. */
K.extra={'Insida lår':[14],Underarmar:[15],Nacke:[16],Skenben:[17]};
K.extraGrupper=geo=>{const g=geo.geometry,P=g.attributes.position,D=g.attributes._d,I=g.index,n=P.count,F=new Uint32Array(n),hitta=x=>{while(F[x]!==x)x=F[x]=F[F[x]];return x};for(let i=0;i<n;i++)F[i]=i;
  for(let i=0;i<I.count;i+=3){const a=hitta(I.getX(i));F[hitta(I.getX(i+1))]=a;F[hitta(I.getX(i+2))]=a}
  const M=new Map();for(let i=0;i<n;i++){if(D.getX(i)>.001)continue;const r=hitta(i);let m=M.get(r);if(!m)M.set(r,m=[0,0,0,0]);m[0]++;m[1]+=P.getX(i);m[2]+=P.getY(i);m[3]+=P.getZ(i)}
  const S=geo.scale,o=geo.position;for(const m of M.values()){const x=m[1]/m[0]*S.x+o.x,y=m[2]/m[0]*S.y+o.y,z=m[3]/m[0]*S.z+o.z;m.g=x>.19&&y>.80&&y<1.12?15:x<.092&&y>.55&&y<.83?14:x<.075&&y>1.44&&y<1.56?16:y>.09&&y<.30&&z>-.02?17:0}
  for(let i=0;i<n;i++)if(D.getX(i)<=.001){const q=M.get(hitta(i)).g;if(q)D.setX(i,q/255)}};
const BAK=new Set(['Rygg','Triceps','Baksida lår','Säte','Vader']);
// skalor: [läge 0..1, färg, styrka]. Mörk -> cyan -> isvitt -> bärnsten så att det aldrig blir grönt
const SKALA={volym:[[0,0x0e4a78,.10],[.3,0x0f9ae0,.58],[.56,0x32c8ff,1.15],[.66,0xb4ecff,1.35],[.72,0xffe8c4,1.35],[.80,0xffc04a,1.25],[1,0xffb01c,1.35]],vila:[[0,0xffb91c,1.3],[.45,0xffcc70,1.1],[.68,0xb8e6f5,.8],[1,0x3cc8f5,.9]],styrka:[[0,0x35506e,.18],[.5,0x86a9d6,.6],[1,0xe6f0ff,1.15]]};
K.ton=(v,skala='volym')=>{const S=SKALA[skala]||SKALA.volym,T=window.SP3;v=Math.max(0,Math.min(1,v));let i=1;while(i<S.length-1&&S[i][0]<v)i++;const a=S[i-1],b=S[i],k=(v-a[0])/(b[0]-a[0]);return{farg:new T.Color(a[1]).lerp(new T.Color(b[1]),k),styrka:a[2]+(b[2]-a[2])*k}};
/* Hologrammuskler: mörk yta med fiberfåror, ljus från sidorna (cyan/bärnsten), gruppens färg som sken inifrån. Används även av övningsfiguren. */
K.muskelstoff=(s,tex,extra={})=>{const T=s.T;return new T.ShaderMaterial({side:2,uniforms:{uTex:{value:tex},uTid:s.u.uTid,uF:{value:Array.from({length:18},()=>new T.Vector4())},uV:{value:new Array(18).fill(0)},uNed:{value:0},uPuls:{value:0},...extra},
vertexShader:`attribute vec4 _d;varying vec4 vD;varying vec2 vU;varying vec3 vP,vN,vW;
#include <common>
#include <skinning_pars_vertex>
void main(){vD=vec4(floor(_d.x*255.+.5),_d.yzw);vU=uv*64.;
#include <beginnormal_vertex>
#include <begin_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.),p=viewMatrix*w;vW=w.xyz;vP=p.xyz;vN=normalMatrix*objectNormal;gl_Position=projectionMatrix*p;}`,
fragmentShader:`uniform sampler2D uTex;uniform float uTid,uV[18],uNed,uPuls;uniform vec4 uF[18];varying vec4 vD;varying vec2 vU;varying vec3 vP,vN,vW;
void main(){int g=int(vD.x+.5);float sena=vD.z,ao=vD.y,ben=step(abs(vD.x-13.),.5),val=uV[g];vec4 F=uF[g];
 vec3 N=normalize(vN),V=normalize(-vP),x=dFdx(vP),y=dFdy(vP);if(!gl_FrontFacing)N=-N;
 vec2 ux=dFdx(vU),uy=dFdy(vU);vec3 t=texture2D(uTex,vU).rgb,t2=texture2D(uTex,vU*vec2(.31,.4)+.37).rgb;
 vec3 Tv=x*uy.y-y*ux.y;Tv*=sign(ux.x*uy.y-ux.y*uy.x);float l=length(Tv);Tv=l>1e-12?Tv/l:vec3(0.);
 float kraft=(1.-ben)*(1.-.45*sena);N=normalize(N-Tv*((t.r-.5)*1.15+(t2.r-.5)*.7)*kraft);
 float h=mix(.5,t.g*.6+t2.g*.4,kraft),nv=max(dot(N,V),0.),kant=pow(1.-nv,3.2);
 vec3 bas=mix(vec3(.016,.024,.037)*(.75+.6*vD.w),vec3(.058,.066,.076),sena);bas=mix(bas,vec3(.026,.036,.050),ben);bas*=.45+1.1*h;
 vec3 L1=normalize(vec3(-.55,.80,.42)),L2=normalize(vec3(.75,.1,.35)),H=normalize(L1+V);
 float d1=max(dot(N,L1)*.85+.15,0.),d2=max(dot(N,L2),0.),sk=ao*ao;
 float gl=pow(max(dot(N,H),0.),34.),gl2=pow(max(dot(N,normalize(L2+V)),0.),22.);
 vec3 c=bas*(vec3(.92,.97,1.05)*d1*2.5+vec3(.30,.55,.75)*d2*1.2+vec3(.10,.15,.22))*mix(.18,1.,ao);
 c+=(vec3(.85,.95,1.)*gl*.20+vec3(.3,.7,1.)*gl2*.08)*(.25+.9*h)*(1.-.6*ben)*ao;
 float va=smoothstep(-.15,.75,-N.x),ho=smoothstep(-.15,.75,N.x);
 c+=kant*sk*(1.-.9*min(F.a,1.))*(vec3(.10,.62,1.)*va*1.5+vec3(1.,.52,.12)*ho*1.15+vec3(.12,.22,.34)*.5);
 // gruppens sken: fårorna djupa och mättade, fibrernas ryggar ljusa. Formen bärs av skugga, ljusriktning och kant.
 float djup=smoothstep(.10,.98,ao),fib=smoothstep(.22,.86,h),form=(.20+.95*d1)*(.40+.60*pow(nv,1.4))*(.80+.32*vD.w);
 float e=F.a*(1.-.82*sena)*mix(.12,1.,djup)*form*mix(1.,.45+1.05*fib,val);
 c+=pow(F.rgb,vec3(1.22-.22*fib))*e*(.30+1.0*fib)+F.rgb*e*e*pow(fib,3.)*.22;
 c+=F.rgb*F.a*kant*sk*.75;
 // vald: signal som går längs fibrerna
 float v=fract(vU.y*.55-uTid*.55+vD.w*.3+t2.b*.12);c+=mix(F.rgb,vec3(1.,.9,.7),.35)*val*uPuls*djup*(1.-sena)*smoothstep(.72,.97,v)*(1.-smoothstep(.97,1.,v))*(.35+1.2*h)*.9;
 c+=vec3(1.,.72,.3)*val*kant*1.1;
 c*=mix(1.,.34,uNed*(1.-val));
 // utan data (-1): bara hologramlinjer. Benen har dem svagt.
 float rad=mix(.5+.5*sin(vW.y*1900.),.5,smoothstep(.0012,.0028,fwidth(vW.y))),tom=step(F.a,.001)*step(.5,vD.x)*(1.-ben);c+=vec3(.05,.16,.26)*(tom*.62+ben*.20)*rad*rad*ao*(.4+.6*nv);
 c*=.55+.45*smoothstep(-.05,.5,vW.y);
 // mjukt tak som behåller färgen: annars blir ljusa muskler vita
 float mx=max(c.r,max(c.g,c.b));c*=mx>.7?(.7+(mx-.7)/(1.+(mx-.7)*1.5))/mx:1.;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`})};
K.kropp=async(el,o={})=>{const s=await K.scen(el,{niva:o.niva,rm:o.rm,namn:'Kroppens muskler',golv:.5});try{
  const T=s.T,[G,tex,inf]=await Promise.all([s.glb(`kropp_${s.hog?'hog':'lag'}.glb`),s.textur('fiber.webp'),s.json('kropp.json')]);if(s.stangd)throw Error('stängd');
  const m=K.muskelstoff(s,tex),geo=G.scene.getObjectByName('kropp'),tr=G.scene.getObjectByName('traff'),kropp=new T.Group(),traff=[];
  { // skallen ryms i hjälmen: hörnen krymps efter hur mycket de följer huvudets ben, så att halsens muskler sitter kvar
    const{position:P,skinIndex:I,skinWeight:W}=geo.geometry.attributes,i0=inf.ben.indexOf('huvud'),{k,y,z}=K.SKALLE,o=v=>v.sub(geo.position).divide(geo.scale),c=o(new T.Vector3(0,y,z));for(let i=0;i<P.count;i++){let w=0;for(let j=0;j<4;j++)if(I.getComponent(i,j)===i0)w+=W.getComponent(i,j);if(w){const q=1-w*(1-k);P.setXYZ(i,c.x+(P.getX(i)-c.x)*q,c.y+(P.getY(i)-c.y)*q,c.z+(P.getZ(i)-c.z)*q)}}
    kropp.add(K.hjalm(s))}
  for(const sp of[1,-1]){const h=new T.Group();h.scale.x=sp;for(const q of[geo,tr]){const n=new T.Mesh(q.geometry,q===geo?m:new T.MeshBasicMaterial({side:2}));n.position.copy(q.position);n.scale.copy(q.scale);if(q===tr){n.visible=false;traff.push(n)}h.add(n)}kropp.add(h)}
  kropp.position.z=.0;s.scene.add(kropp);kropp.updateMatrixWorld(true);
  s.minAsp=.5;Object.assign(s.m,{av:4.15,y:.875,el:.03});Object.assign(s.v,s.m);s.v.az=s.rm?0:-.7;
  // nu -> mot: färg (rgb), styrka och valt per grupp glider mjukt
  const F=m.uniforms.uF.value,V=m.uniforms.uV.value,mot=F.map(()=>new T.Vector4()),puls=new Set();let vald=null,skala='volym';
  F[0].set(0,0,0,.001);F[13].set(0,0,0,.001);
  const farga=(d={},{skala:sk='volym'}={})=>{skala=sk;puls.clear();for(const g in DEL){const v=d[g],t=v==null||!Number.isFinite(+v)?null:K.ton(+v,sk);for(const i of DEL[g]){if(t){mot[i].set(t.farg.r,t.farg.g,t.farg.b,t.styrka*(i===5?.86:i===3?1:.94));if(sk==='vila'&&v<.5)puls.add(i)}else mot[i].set(mot[i].x,mot[i].y,mot[i].z,0)}}liv();s.begar(3)};
  const liv=()=>s.lev(!s.rm&&(puls.size>0||!!vald));
  const valj=(g,flytta=true)=>{vald=DEL[g]?g:null;liv();const a=vald&&inf.ank[vald];if(a&&flytta){const y=a.reduce((q,b)=>q+b[1],0)/a.length;s.m.y=.875+(y-.875)*.72;s.m.zoom=1.5;const vill=a.map(b=>Math.atan2(b[3],b[5]));const nu=s.m.az,sk=(q,w)=>Math.abs(Math.atan2(Math.sin(q-w),Math.cos(q-w)));
      if(!vill.some(w=>sk(nu,w)<.85||sk(nu,-w)<.85))s.vand(BAK.has(vald)?Math.PI-.35:-.3)}
    else if(!vald){s.m.y=.875;s.m.zoom=1}s.begar(3)};
  const vy=n=>{s.m.y=.875;s.m.zoom=1;s.m.el=.03;s.vand(n==='bak'?Math.PI:0)};
  const st=new T.Raycaster(),p=new T.Vector3(),n=new T.Vector3();
  s.tryck=e=>{const r=s.duk.getBoundingClientRect();let g=null,d=1e9;
    // Mitten gäller. En liten ring runt om hjälper breda fingrar och strålar som smiter in mellan två muskler och träffar baksidan.
    for(const[dx,dy]of[[0,0],[0,-9],[9,0],[0,9],[-9,0]]){st.setFromCamera(new T.Vector2((e.clientX+dx-r.left)/r.width*2-1,1-(e.clientY+dy-r.top)/r.height*2),s.camera);const h=st.intersectObjects(traff.map(q=>(q.visible=true,q)),false)[0];traff.forEach(q=>q.visible=false);if(h){const a=h.object.geometry.attributes._d,n=AV[Math.round(a.getX(h.face.a)*(a.normalized?1:1/255)*255)];if(n&&(!g||h.distance<d-.05)){g=n;d=h.distance}}}
    if(g===vald)g=null;valj(g||null);o.onVal?.(g||null)};
  // läget på skärmen för gruppens namnskylt: den bäst synliga av gruppens punkter, x,y i CSS-pixlar inom el
  const ankare=g=>{const a=inf.ank[g];if(!a)return null;let b=null;for(const q of a)for(const sp of[1,-1]){n.set(q[3]*sp,q[4],q[5]);p.set(q[0]*sp,q[1],q[2]);const f=n.dot(_c.copy(s.camera.position).sub(p).normalize());if(!b||f>b.f+.02)b={f,p:p.clone()}}
    b.p.project(s.camera);const x=(b.p.x+1)/2*el.clientWidth,y=(1-b.p.y)/2*el.clientHeight;return{x,y,syns:b.f>.2&&x>0&&y>0&&x<el.clientWidth&&y<el.clientHeight}},_c=new T.Vector3();
  s.rorelse=(dt,t)=>{const k=s.rm?1:1-Math.exp(-dt*5);let kvar=false;for(let i=1;i<13;i++){const v=vald&&DEL[vald].includes(i)?1:0;const M=mot[i],d=M.w-F[i].w+(puls.has(i)&&!s.rm?M.w*.34*Math.sin(t*2.6+i*.4):0);if(Math.abs(d)>.002||Math.abs(v-V[i])>.002||Math.abs(M.x-F[i].x)+Math.abs(M.y-F[i].y)>.004)kvar=true;
      if(F[i].w<.02&&M.w>0){F[i].x=M.x;F[i].y=M.y;F[i].z=M.z}F[i].x+=(M.x-F[i].x)*k;F[i].y+=(M.y-F[i].y)*k;F[i].z+=(M.z-F[i].z)*k;F[i].w+=d*k;V[i]+=(v-V[i])*k}
    m.uniforms.uNed.value+=((vald?1:0)-m.uniforms.uNed.value)*k;m.uniforms.uPuls.value=s.rm?0:1;return kvar};
  s.efter=()=>o.onRita?.();
  s.begar(4);await new Promise(r=>{const f=s.efter;s.efter=()=>{s.efter=f;f?.();r()};setTimeout(r,1500)});o.onKlar?.();
  return{farga,valj,vy,ankare,stang:s.stang,scen:s}}catch(e){s.stang();throw e}};
})();

}catch(e){console.warn("kropp3d: 20-muskler.js",e)}
try{
/* ===== Övningsfiguren: muskelkroppen med skelett. K.figur(s,G,tex,inf) -> {grupp, stall(pose), F,V, fel()} =====
   Skelettet räknas i en halva i taget (vänster, x>0). Högra halvan ligger i samma fil och ritas speglad, därför löses den i speglade koordinater
   med speglad bål. Alla vridningar är relativa viloställningen i filen. Leder och vikter: tools/kropp/rigg.py. */
(()=>{
const K=window.SPKROPP,R=Math.PI/180;
K.FINGRAR={ // böjning i grader per led: pek..lill [knoge, mellan, ytter], tumme [in mot handflatan, tvärs, böj i knogen, böj ytterst, lyft från basen]. stang och hantel är uträknade med tools/kropp/grepp.py
  stang:[[78,26,62],[82,50,62],[86,44,55],[81,60,13],[0,-22,59,52,25]],hantel:[[78,26,62],[82,50,62],[86,44,55],[81,60,13],[0,-22,59,52,25]],platt:[[-6,6,4],[-4,6,4],[-4,6,4],[-2,8,4],[-6,0,4,3,0]],kupa:[[14,22,12],[14,22,12],[14,22,12],[16,24,14],[4,-12,9,8,0]],
  krok:[[8,12,8],[8,12,8],[8,12,8],[-8,10,8],[0,-10,0,0,-20]],under:[[-8,12,18],[0,18,26],[0,18,26],[0,18,26],[0,22,0,0,-20]],skal:[[22,12,6],[14,8,4],[6,6,2],[8,4,0],[0,0,10,10,0]],hang:[[35,8,5],[30,6,0],[30,6,0],[35,8,5],[0,10,0,0,0]],samman:[[18,10,5],[18,10,5],[18,10,5],[18,10,5],[0,22,0,0,-20]], // krok: stången i fingrarna (frontböj). under/skal/hang/samman: båda händerna om ett hantelhuvud eller en stångände
  los:[[18,26,14],[22,28,16],[26,30,16],[30,32,18],[14,2,11,10,0]]};
// Hjälm med visir i stället för ansikte, i kroppens viloläge. Samma på muskelkroppen och övningsfiguren, skallen krymps (K.SKALLE) så att den ryms.
K.SKALLE={k:.84,y:1.6,z:-.004};
K.hjalm=s=>{const T=s.T,hjalm=new T.Group();
  const yta=(geo,k)=>{const P=geo.attributes.position;for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const l=(Math.abs(x)**2.35+Math.abs(y)**2.35+Math.abs(z)**2.35)**(1/2.35);x/=l;y/=l;z/=l;const t=Math.max(0,-y);x*=1-.34*t*t;z*=z<0?1-.72*t**1.6:1-.10*t*t;P.setXYZ(i,x*.0865*k,1.604+y*(y<0?.126:.109)*k,-.004+z*.108*k)}geo.computeVertexNormals();return geo},
    lager=(geo,m)=>{const q=new T.Mesh(geo,m);q.frustumCulled=false;hjalm.add(q)},fram=Math.PI/2; // SphereGeometry: phi 90 grader = +z
    lager(yta(new T.SphereGeometry(1,s.hog?56:36,s.hog?40:26),1),new T.MeshStandardMaterial({color:0x2b3644,metalness:.5,roughness:.36,envMapIntensity:1.6}));
    lager(yta(new T.SphereGeometry(1,40,8,fram-1.12,2.24,1.20,.52),1.018),new T.MeshStandardMaterial({color:0x05080d,metalness:.3,roughness:.12,envMapIntensity:1.6,emissive:0x06364f,emissiveIntensity:.5}));
    for(const[a,b]of[[1.185,.016],[1.715,.016]])lager(yta(new T.SphereGeometry(1,40,1,fram-1.12,2.24,a,b),1.02),new T.MeshBasicMaterial({color:new T.Color(0x3fc8ff).multiplyScalar(1.1),side:2}));
  return hjalm};
K.figur=(s,G,tex,inf)=>{const T=s.T,V3=T.Vector3,v=(a,b,c)=>new V3(a,b,c),n=inf.ben.length,IX=Object.fromEntries(inf.ben.map((b,i)=>[b,i])),L={};for(const k in inf.led)L[k]=v(...inf.led[k]);
  const m=K.muskelstoff(s,tex),geo=G.scene.getObjectByName('kropp'),grupp=new T.Group(),D=new T.Matrix4().compose(geo.position,new T.Quaternion(),geo.scale),sidor=[];
  for(const sp of[1,-1]){const h=new T.Group(),q=new T.SkinnedMesh(geo.geometry,m),ben=inf.ben.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;return b});h.scale.x=sp;q.position.copy(geo.position);q.scale.copy(geo.scale);q.bindMode='detached';q.frustumCulled=false;
    q.bind(new T.Skeleton(ben,ben.map(()=>new T.Matrix4())),D);h.add(q);grupp.add(h);sidor.push({sp,ben,led:{},fel:{}})}
  const hjalm=K.hjalm(s);hjalm.matrixAutoUpdate=false;grupp.add(hjalm);
  s.scene.add(grupp);
  const X=v(1,0,0),Y=v(0,1,0),Z=v(0,0,1),qx=a=>new T.Quaternion().setFromAxisAngle(X,a*R),qa=(ax,a)=>new T.Quaternion().setFromAxisAngle(ax,a*R),mat=new T.Matrix4();
  // ram: y längs benet, z = böjsidan (fram på arm och lår i vila)
  const ram=(dir,fram)=>{const y=dir.clone().normalize(),z=fram.clone().addScaledVector(y,-fram.dot(y)).normalize(),x=y.clone().cross(z);return new T.Quaternion().setFromRotationMatrix(mat.makeBasis(x,y,z))};
  const vila={over:ram(L.armbage.clone().sub(L.axel),Z),under:ram(L.handled.clone().sub(L.armbage),Z),hand:null,lar:ram(L.kna.clone().sub(L.hoft),Z),smal:ram(L.vrist.clone().sub(L.kna),Z)};
  const knogar=L.f31.clone().add(L.f41).multiplyScalar(.5);vila.hand=ram(knogar.clone().sub(L.handled),Z);for(const k in vila)vila[k]=vila[k].clone().invert();
  const LH=knogar.distanceTo(L.handled),L1=L.axel.distanceTo(L.armbage),L2=L.armbage.distanceTo(L.handled),B1=L.hoft.distanceTo(L.kna),B2=L.kna.distanceTo(L.vrist);
  // greppets mitt i handens ram: strax innanför knogarna, en stångradie ut från handflatan
  const LUT={stang:16,hantel:16}; // röret ligger snett över handflatan, närmare handleden vid lillfingret
  const GREPP={stang:[-.028,.027],hantel:[-.028,.027],platt:[-.03,.012],kupa:[-.02,.02],los:[-.02,.03],krok:[.005,.027],under:[-.03,.0125],skal:[-.03,.0125],hang:[-.03,.0125],samman:[-.03,.0125]};
  // två ben mot ett mål. pol = åt vilket håll leden pekar
  const ik=(a,mal,l1,l2,pol)=>{const d=mal.clone().sub(a),q=Math.min(d.length(),(l1+l2)*.9995),r=d.normalize(),c=Math.max(-1,Math.min(1,(l1*l1+q*q-l2*l2)/(2*l1*q))),p=pol.clone().addScaledVector(r,-pol.dot(r)).normalize();return{led:a.clone().addScaledVector(r,l1*c).addScaledVector(p,l1*Math.sqrt(1-c*c)),slut:a.clone().addScaledVector(r,q),pol:p}};
  const vrid=(fran,till)=>new T.Quaternion().setFromUnitVectors(fran.clone().normalize(),till.clone().normalize());
  const satt=(S,ben,Q,led,pos)=>{const M=S.ben[IX[ben]].matrixWorld;M.makeRotationFromQuaternion(Q);const p=led.clone().applyMatrix4(M);M.setPosition(pos.x-p.x,pos.y-p.y,pos.z-p.z)};
  const halv=(S,ben,Qa,Qb,led,pos)=>satt(S,ben,Qa.clone().slerp(Qb,.5),led,pos);
  const spegla=(a,sp)=>v(a[0]*sp,a[1],a[2]);
  /* Allt om händer och fötter anges för vänster sida, x>0 = utåt. HR/FR = egen höger hand/fot, också med x>0 utåt.
     Pose (vinklar i grader, meter): h höftens mitt [x,y,z], p bålens lutning framåt, gir, roll, b ryggens böjning, br böjning i bröstryggen, vr bröstkorgens vridning (+ åt vänster), n nackens böjning, sk [upp,fram] skulderblad,
     H/HR vänster/höger hand {m mål, ax greppets axel, ar armbågens riktning, u handledens vinkel, g grepp, fri: handens riktning, vand: 1/-1 åt vilket håll handflatan vetter runt axeln}, F/FR fötter {m punkt, a 'hal'|'ta'|'vrist', v fotspets nedåt, gir utåt, k knäets riktning, sm:1 foten följer smalbenet (kräver a:'vrist')} */
  const sida=(S,P)=>{const sp=S.sp,J=S.led;let Q=qa(Y,(P.gir||0)*sp).multiply(qa(Z,(P.roll||0)*sp)).multiply(qx(P.p||0)),pos=spegla(P.h,sp);
    const hm=v(0,L.hoft.y,L.hoft.z);satt(S,'backen',Q,hm,pos);J.hoft=L.hoft.clone().applyMatrix4(S.ben[0].matrixWorld);let fore=0;
    const kedja=[['rygg1',(P.b||0)*.34,.15],['rygg2',(P.b||0)*.36,.40],['rygg3',(P.b||0)*.30+(P.br||0),.45],['hals',(P.n||0)*.55],['huvud',(P.n||0)*.45]];
    for(const[b,a,vr]of kedja){const o=L[b].clone().applyMatrix4(S.ben[fore].matrixWorld);Q=Q.clone();if(vr&&P.vr)Q.multiply(qa(Y,P.vr*vr*sp));Q.multiply(qx(a));satt(S,b,Q,L[b],o);fore=IX[b];J[b]=o}
    const B3=S.ben[IX.rygg3].matrixWorld,Q3=new T.Quaternion().setFromRotationMatrix(B3),so=L.skuldra.clone().applyMatrix4(B3);
    // ---- arm: skulderbladet följer överarmen uppåt (ungefär en tredjedel), handleden räknas ur greppet
    const H=sp>0?P.H:P.HR||P.H;{const mal=v(...H.m),g=H.g||'stang',ax=H.ax?v(...H.ax).normalize():X.clone();const ar=v(...H.ar).normalize(),ge=GREPP[g];let upp=0,fr=0,A,axel,Qs,langs,flat,hl;
      hl=mal.clone();for(let i=0;i<7;i++){Qs=Q3.clone().multiply(qa(Z,upp+(P.sk?.[0]||0))).multiply(qa(Y,-(fr+(P.sk?.[1]||0))));satt(S,'skuldra',Qs,L.skuldra,so);axel=L.axel.clone().applyMatrix4(S.ben[IX.skuldra].matrixWorld);
        A=ik(axel,hl,L1,L2,ar);const o=A.led.clone().sub(axel).normalize().applyQuaternion(Q3.clone().invert()),hojd=Math.acos(Math.max(-1,Math.min(1,-o.y)))/R;upp+=(Math.max(0,hojd-30)*.36-upp)*.6;fr+=(Math.max(-14,Math.min(20,o.z*22))-fr)*.6;
        const f=A.slut.clone().sub(A.led).normalize();langs=H.fri?v(...H.fri).normalize():f.clone();langs.addScaledVector(ax,-langs.dot(ax)).normalize();flat=ax.clone().cross(langs).multiplyScalar((H.vand||1)).normalize();
        if(H.u){langs.applyAxisAngle(ax,H.u*R*(H.vand||1)*-1);flat.applyAxisAngle(ax,H.u*R*(H.vand||1)*-1)}
        if(LUT[g])langs.applyAxisAngle(flat,LUT[g]*R);
        hl=mal.clone().addScaledVector(langs,-(LH+ge[0])).addScaledVector(flat,-ge[1])}
      J.axel=axel;J.armbage=A.led;J.handled=A.slut;S.fel.hand=A.slut.distanceTo(hl);
      const od=A.led.clone().sub(axel),ud=A.slut.clone().sub(A.led),fram=A.pol.clone().negate(),Fo=ram(od,fram),Qo=Fo.clone().multiply(vila.over),hx=X.clone().applyQuaternion(Fo),Qu=ram(ud,hx.clone().cross(ud)).multiply(vila.under);
      const sving=vrid(L.armbage.clone().sub(L.axel).applyQuaternion(Qs),od).multiply(Qs);const Q1=sving.slerp(Qo,.45);satt(S,'over1',Q1,L.axel,axel);halv(S,'axh',Qs,Q1,L.axel,axel);satt(S,'over2',Qo,L.axel,axel);
      const Fh=ram(langs,flat),Qh=Fh.clone().multiply(vila.hand),z0=Z.clone().applyQuaternion(ram(ud,hx.clone().cross(ud))),ux=ud.clone().normalize(),z1=flat.clone().addScaledVector(ux,-flat.dot(ux)).normalize();let tw=Math.atan2(z0.clone().cross(z1).dot(ux),z0.dot(z1))/R;
      // underarmen vrids inåt (pronation): välj det hållet när vinkeln är nära ett halvt varv. Vänster arm: tumsidan går framåt och in.
      if(tw<-100)tw+=360;S.fel.tw=tw;const U1=qa(ux,tw*.12).multiply(Qu);satt(S,'under1',U1,L.armbage,A.led);halv(S,'armh',Qo,U1,L.armbage,A.led);satt(S,'under2',qa(ux,tw*.72).multiply(Qu),L.armbage,A.led);
      satt(S,'hand',Qh,L.handled,A.slut);const Hm=S.ben[IX.hand].matrixWorld,hy=langs,hxx=hy.clone().cross(flat),b=K.FINGRAR[g];
      for(let a=1;a<=5;a++){let Qf=Qh.clone(),o=L[`f${a}1`].clone().applyMatrix4(Hm);const w=b[a===1?4:a-2];for(let k=1;k<4;k++){if(a>1)Qf=qa(hxx,w[k-1]).multiply(Qf);else Qf=(k===1?qa(hy,-w[0]).multiply(qa(flat,-w[1])).multiply(qa(hxx,w[4])):qa(flat.clone().applyAxisAngle(hy,-w[0]*R*1.2),-w[k])).multiply(Qf);const nn=`f${a}${k}`;satt(S,nn,Qf,L[nn],o);o=L[`f${a}${k+1}`].clone().applyMatrix4(S.ben[IX[nn]].matrixWorld)}}
      J.grepp=A.slut.clone().addScaledVector(langs,LH+ge[0]).addScaledVector(flat,ge[1]);J.langs=langs;J.flat=flat;J.ax=ax;S.fel.hand=J.grepp.distanceTo(mal)}
    // ---- ben
    const F=sp>0?P.F:P.FR||P.F;{const an=F.a||'hal',Qg=qa(Y,F.gir||0).multiply(F.bas?qx(F.bas):new T.Quaternion()),Qf=Qg.clone().multiply(qx(F.v||0)),mal=v(...F.m),ankel=mal.clone().add(L.vrist.clone().sub(L[an]).applyQuaternion(Qf));
      const k=F.k?v(...F.k):v(0,0,1).applyQuaternion(qa(Y,F.gir||0)),A=ik(J.hoft,ankel,B1,B2,k),ld=A.led.clone().sub(J.hoft),sd=A.slut.clone().sub(A.led),Fl=ram(ld,A.pol),Ql=Fl.clone().multiply(vila.lar),hx=X.clone().applyQuaternion(Fl),Qs=ram(sd,hx.clone().cross(sd)).multiply(vila.smal);
      J.kna=A.led;J.vrist=A.slut;const Qb=new T.Quaternion().setFromRotationMatrix(S.ben[0].matrixWorld),sv=vrid(L.kna.clone().sub(L.hoft).applyQuaternion(Qb),ld).multiply(Qb);const Q1=sv.slerp(Ql,.5);satt(S,'lar1',Q1,L.hoft,J.hoft);halv(S,'hofth',Qb,Q1,L.hoft,J.hoft);halv(S,'knah',Ql,Qs,L.kna,A.led);satt(S,'lar2',Ql,L.hoft,J.hoft);satt(S,'smal',Qs,L.kna,A.led);
      if(F.sm)Qf.copy(Qs).multiply(qx(F.v||0));satt(S,'fot',Qf,L.vrist,A.slut);const Mf=S.ben[IX.fot].matrixWorld,to=L.ta.clone().applyMatrix4(Mf);satt(S,'ta',an==='ta'?Qg:Qf.clone().multiply(qx(F.t||0)),L.ta,to);J.fot=L[an].clone().applyMatrix4(Mf);J.ta=to;J.hal=L.hal.clone().applyMatrix4(Mf);S.fel.fot=J.fot.distanceTo(mal)}
    J.huvudtopp=L.hjassa.clone().applyMatrix4(S.ben[IX.huvud].matrixWorld);J.rygg=S.ben[IX.rygg3].matrixWorld};
  const _=v(),{k:kr,y:ky,z:kz}=K.SKALLE,krymp=new T.Matrix4().makeTranslation(0,ky*(1-kr),kz*(1-kr)).scale(v(kr,kr,kr));
  return{grupp,m,L,sidor,stall:P=>{for(const S of sidor)sida(S,P);hjalm.matrix.copy(sidor[0].ben[IX.huvud].matrixWorld);hjalm.matrixWorldNeedsUpdate=true;for(const S of sidor){const M=S.ben[IX.huvud].matrixWorld;M.multiply(krymp)}return sidor},
    // led i världen: namn, sida 1 vänster / -1 höger
    led:(n,sp=1)=>{const p=sidor[sp>0?0:1].led[n];return v(p.x*sp,p.y,p.z)},
    // punkt fast i ett ben (vilokoordinater) -> världen
    punkt:(ben,a,sp=1)=>{const p=_.set(...a).applyMatrix4(sidor[sp>0?0:1].ben[IX[ben]].matrixWorld);return v(p.x*sp,p.y,p.z)},
    fel:()=>({hand:Math.max(...sidor.map(q=>q.fel.hand)),fot:Math.max(...sidor.map(q=>q.fel.fot))})}};
})();

}catch(e){console.warn("kropp3d: 30-figur.js",e)}
try{
/* ===== Redskapen i träningslabbet: byggs i koden, inga filer. K.redskap(s,lista) -> {grupp, ror:{stang,hantlar,...}, stall(figur,P)} ===== */
(()=>{
const K=window.SPKROPP;
K.redskap=(s,lista,o={})=>{const T=s.T,grupp=new T.Group(),v=(a)=>new T.Vector3(...a),M=s.redMat=s.redMat||{
    stal:new T.MeshStandardMaterial({color:0x5a6676,metalness:.9,roughness:.38,envMapIntensity:1.5}),krom:new T.MeshStandardMaterial({color:0xc6d0dc,metalness:1,roughness:.22,envMapIntensity:2.1}),
    dyna:new T.MeshStandardMaterial({color:0x10151d,metalness:.05,roughness:.55,envMapIntensity:1.3}),gummi:new T.MeshStandardMaterial({color:0x151a22,metalness:.25,roughness:.45,envMapIntensity:1.4}),
    holo:new T.MeshStandardMaterial({color:0x1b2836,metalness:.3,roughness:.45,transparent:true,opacity:.42,envMapIntensity:.8,depthWrite:false}),
    amber:new T.MeshBasicMaterial({color:new T.Color(0xffa51e).multiplyScalar(1.15)}),cyan:new T.MeshBasicMaterial({color:new T.Color(0x3fc8ff).multiplyScalar(1.05)})};
  const bygg=()=>{const D={},former=[],sist=new T.Matrix4(),lagg=(g,m,p=[0,0,0],r=[0,0,0])=>{g=g.index?g.toNonIndexed():g;for(const k in g.attributes)if(k!=='position'&&k!=='normal')g.deleteAttribute(k);g.applyMatrix4(sist.compose(v(p),new T.Quaternion().setFromEuler(new T.Euler(...r.map(x=>x*Math.PI/180))),v([1,1,1])));(D[m]=D[m]||[]).push(g);return B};
    const B={former,lada:(w,h,d,p,m='stal',r,f=.012)=>{f=Math.min(f,w/2.2,h/2.2,d/2.2);const S=new T.Shape(),a=w/2-f,b=h/2-f,R=Math.min(f*1.6,a,b);S.moveTo(-a+R,-b);S.lineTo(a-R,-b);S.absarc(a-R,-b+R,R,-Math.PI/2,0);S.lineTo(a,b-R);S.absarc(a-R,b-R,R,0,Math.PI/2);S.lineTo(-a+R,b);S.absarc(-a+R,b-R,R,Math.PI/2,Math.PI);S.lineTo(-a,-b+R);S.absarc(-a+R,-b+R,R,Math.PI,Math.PI*1.5);
        const g=new T.ExtrudeGeometry(S,{depth:d-2*f,bevelEnabled:true,bevelThickness:f,bevelSize:f,bevelSegments:2,curveSegments:3});g.translate(0,0,-d/2+f);lagg(g,m,p,r);former.push({s:[w,h,d],p,m,M:sist.clone()});return B},
      ror:(a,b,r,m='stal',n=14)=>{former.push({a,b,r});const A=v(a),C=v(b),d=C.clone().sub(A),g=new T.CylinderGeometry(r,r,d.length(),n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));g.translate(...A.add(C).multiplyScalar(.5).toArray());return lagg(g,m)},
      svarv:(pts,m,p,r=[0,0,90],n=40)=>{const R=Math.max(...pts.map(q=>q[0]));lagg(new T.LatheGeometry(pts.map(q=>new T.Vector2(...q)),n),m,p,r);if(R<.1)former.push({a:v([0,pts[0][1],0]).applyMatrix4(sist).toArray(),b:v([0,pts.at(-1)[1],0]).applyMatrix4(sist).toArray(),r:R});return B},ring:(R,r,m,p,rot=[0,90,0])=>lagg(new T.TorusGeometry(R,r,8,48),m,p,rot),klot:(r,m,p)=>lagg(new T.SphereGeometry(r,16,12),m,p),
      klar:()=>{const G=new T.Group();G.userData.former=former; // mått för krocktestet
        for(const m in D){const g=T.mergeGeometries(D[m]);D[m].forEach(q=>q.dispose());const q=new T.Mesh(g,M[m]);q.frustumCulled=false;G.add(q)}return G}};return B};
  // skivorna är genomskinliga så att de inte skymmer kroppen från sidan
  // skiva sedd längs x: tjock kant, sänkt mitt, lysande ring
  const skiva=(B,x,R,t,m)=>{const k=R*.86;B.svarv([[.026,-t/2],[R*.34,-t/2],[R*.38,-t*.28],[R*.74,-t*.28],[k,-t/2],[R-.006,-t/2],[R,-t*.3],[R,t*.3],[R-.006,t/2],[k,t/2],[R*.74,t*.28],[R*.38,t*.28],[R*.34,t/2],[.026,t/2]],'holo',[x,0,0]);for(const q of[-1,1])B.ring(R*.80,.0032,m,[x+q*t*.40,0,0]);B.former.push({s:[t,R*1.6,R*1.6],p:[x,0,0],m:'holo',M:new T.Matrix4().setPosition(x,0,0)})};
  const ror={},stat=bygg();let harStat=false;const S=new Proxy(stat,{get:(q,n)=>{if(n!=='klar')harStat=true;return q[n]}});
  const bank=(vinkel,h=.43,z0=0,lyft=0)=>{ // sits/bänk längs z, huvudändan mot -z. vinkel = ryggstödets lutning
    if(!vinkel){S.lada(.29,.075,1.24,[0,h-.0375,z0-.42],'dyna',undefined,.02).lada(.12,.05,1.1,[0,h-.10,z0-.42]).lada(.42,.045,.06,[0,.03,z0-.95]).lada(.42,.045,.06,[0,.03,z0+.08]).lada(.06,h-.10,.06,[0,h/2-.03,z0-.95]).lada(.06,h-.10,.06,[0,h/2-.03,z0+.08]).lada(.05,.004,1.0,[0,h-.128,z0-.42],'amber')}
    else{const a=vinkel*Math.PI/180,L=.86;S.lada(.30,.07,.36,[0,h-.035,z0+.04],'dyna',undefined,.02).lada(.29,.07,L,[0,h+.0+Math.sin(a)*L/2+.0-Math.cos(a)*.035,z0-.17-Math.cos(a)*L/2-Math.sin(a)*.035],'dyna',[vinkel,0,0],.02)
      .lada(.10,.05,.9,[0,h-.11,z0-.22]).lada(.44,.045,.06,[0,.03,z0+.14]).lada(.44,.045,.06,[0,.03,z0-.62]).lada(.06,h-.1,.06,[0,h/2-.03,z0+.14]).lada(.06,h-.1,.06,[0,h/2-.03,z0-.62]).ror([0,h-.1,z0-.6],[0,h+Math.sin(a)*L*.55,z0-.2-Math.cos(a)*L*.55-Math.sin(a)*.07],.02).lada(.05,.004,.6,[0,h-.137,z0-.2],'amber')}};
  const stall=(z,h=1.5,krok=0,bred=.56)=>{for(const x of[-bred,bred]){S.lada(.065,h,.065,[x,h/2,z]).lada(.075,.05,.62,[x,.025,z]).lada(.012,h*.86,.004,[x,h*.5,z+.034],'cyan');if(krok)S.lada(.075,.10,.025,[x,krok-.03,z+.045]).lada(.075,.022,.075,[x,krok-.024,z+.07]).lada(.075,.05,.015,[x,krok-.002,z+.105])}S.lada(bred*2,.05,.05,[0,h-.05,z])};
  const torn=(z,h=2.2,x=0,w=.34)=>{ // kabeltorn med viktmagasin
    for(const q of[-1,1])S.lada(.06,h,.07,[x+q*w/2,h/2,z]).lada(.008,h*.9,.004,[x+q*w/2,h/2,z+.037],'cyan');S.lada(w+.10,.07,.12,[x,h-.02,z]).lada(w+.10,.06,.5,[x,.03,z]);for(let i=0;i<14;i++)S.lada(w-.09,.036,.11,[x,.12+i*.042,z],i===8?'amber':'gummi',undefined,.004);for(const q of[-1,1])S.ror([x+q*.07,.06,z],[x+q*.07,h-.05,z],.008,'krom')};
  const axelok=B=>{for(const x of[-1,1])B.lada(.11,.055,.20,[x*.155,.612,-.03],'dyna',undefined,.018).lada(.05,.05,.12,[x*.20,.59,-.16]).ror([x*.21,.60,.05],[x*.27,.52,.155],.013).ror([x*.27,.35,.155],[x*.27,.52,.155],.015,'gummi',16)};
  const BYGG={
    bank:(a,h,z)=>bank(+a||0,h?+h:.43,z?+z:0),stall:(z,h,k)=>stall(+z,+h||1.5,+k||0),torn:(z,h,x)=>torn(+z,+h||2.2,+x||0),
    trissa:(z,y,x=0)=>{x=+x;S.lada(.05,.05,Math.abs(+z-(o.tornZ??+z))+.12,[x,+y+.075,(+z+(o.tornZ??+z))/2]).lada(.03,.12,.05,[x,+y+.03,+z]).ring(.045,.012,'krom',[x,+y,+z],[0,90,0])},
    stang:(kg,R)=>{const B=bygg();B.ror([-.655,0,0],[.655,0,0],.014,'krom',18).ror([-1.02,0,0],[-.665,0,0],.025,'krom',20).ror([.665,0,0],[1.02,0,0],.025,'krom',20);if(kg!=='0')for(const q of[-1,1]){B.ror([q*.655,0,0],[q*.672,0,0],.038,'stal',20);skiva(B,q*.70,.225,.05,'amber');if(kg!=='1')skiva(B,q*.752,.225,.05,'amber');B.ror([q*(kg!=='1'?.785:.73),0,0],[q*(kg!=='1'?.815:.76),0,0],.034,'stal',20)}ror.stang=B.klar();grupp.add(ror.stang)},
    ezstang:()=>{const B=bygg();B.ror([-.42,0,0],[.42,0,0],.014,'krom',18).ror([-.62,0,0],[-.42,0,0],.025,'krom',20).ror([.42,0,0],[.62,0,0],.025,'krom',20);for(const q of[-1,1]){B.ror([q*.42,0,0],[q*.435,0,0],.036,'stal',20);skiva(B,q*.462,.135,.045,'amber');B.ror([q*.49,0,0],[q*.515,0,0],.032,'stal',20)}ror.stang=B.klar();grupp.add(ror.stang)},
    hantlar:(n)=>{ror.hantlar=[];for(let i=0;i<(+n||2);i++){const B=bygg();B.ror([-.085,0,0],[.085,0,0],.015,'krom',16);for(const q of[-1,1]){B.svarv([[0,-.045],[.045,-.045],[.058,-.034],[.060,-.02],[.060,.02],[.058,.034],[.045,.045],[0,.045]],'gummi',[q*.125,0,0],[0,0,90],6).ring(.040,.003,'amber',[q*.1725,0,0])}const g=B.klar();ror.hantlar.push(g);grupp.add(g)}},
    dipsracke:(y)=>{for(const x of[-.27,.27])S.ror([x,+y,-.42],[x,+y,.42],.017,'krom',18).ror([x*1.5,0,-.32],[x*1.5,+y-.12,-.32],.028).ror([x*1.5,+y-.12,-.32],[x,+y-.012,-.32],.022).ror([x*1.5,0,.32],[x*1.5,+y-.12,.32],.028).ror([x*1.5,+y-.12,.32],[x,+y-.012,.32],.022).lada(.07,.05,1.0,[x*1.5,.025,0]).lada(.03,.004,.9,[x*1.5,.052,0],'cyan');S.lada(.85,.05,.07,[0,.025,-.5])},
    racke:(y)=>{const h=+y;for(const x of[-.72,.72])S.lada(.075,h+.12,.075,[x,h/2+.06,-.10]).lada(.09,.05,1.0,[x,.025,-.10]).lada(.012,h*.9,.004,[x,h/2,-.061],'cyan').lada(.06,.06,.16,[x,h,-.03]);S.lada(1.5,.06,.06,[0,h+.10,-.10]).ror([-.72,h,0],[.72,h,0],.016,'krom',18)},
    kloss:(h,z,d=.30)=>{S.lada(.62,+h,+d,[0,h/2,+z],'stal',undefined,.012).lada(.6,.008,d-.18,[0,+h+.001,z-.07*d/.3],'gummi').lada(.6,.004,.006,[0,h*.6,z-d/2-.002],'amber')},
    golvdyna:(z,L,B=.75)=>{S.lada(+B,.02,+L,[0,.004,+z],'dyna',undefined,.006)},
    benpress:()=>{ // släde i 45 grader
      const a=Math.SQRT1_2;S.lada(.42,.08,.86,[0,.60,-.385],'dyna',[-(-50+90),0,0].map((x,i)=>i?0:40),.02).lada(.42,.08,.36,[0,.265,.07],'dyna',[-14,0,0],.02);
      for(const x of[-.34,.34])S.ror([x,.12,-.02],[x,.12+1.05,1.03],.024,'krom',18).lada(.07,.06,1.7,[x,.03,.42]).lada(.06,1.12,.06,[x,.58,1.05]).ror([x,.05,-.42],[x,.62,-.62],.024).ror([x*.95,.325,-.10],[x*.95,.325,.10],.015,'krom').ror([x*.95,.05,.10],[x*.95,.325,.10],.018);S.lada(.72,.06,.06,[0,1.12,1.05]).lada(.72,.05,.06,[0,.03,-.42]).lada(.5,.004,.05,[0,.062,1.0],'cyan');
      const B=bygg();B.lada(.62,.05,.52,[0,.025,0],'stal',undefined,.012).lada(.58,.006,.48,[0,-.002,0],'gummi').lada(.72,.07,.09,[0,.08,-.10]);for(const q of[-1,1]){B.ror([q*.33,.08,-.10],[q*.62,.08,-.10],.022,'krom');for(let i=0;i<3;i++)B.svarv([[.02,-.022],[.20,-.022],[.207,-.012],[.207,.012],[.20,.022],[.02,.022]],'holo',[q*(.42+i*.05),.08,-.10]);B.ring(.165,.0035,'amber',[q*.545,.08,-.10])}ror.slade=B.klar();grupp.add(ror.slade)},
    benspark:(bak)=>{const pz=bak?-.082:.075;if(bak)S.lada(.44,.09,.16,[0,.715,.30],'dyna',undefined,.02).ror([-.25,.45,.30],[-.25,.72,.30],.016).ror([.25,.45,.30],[.25,.72,.30],.016);S.lada(.42,.08,.46,[0,.455,.13],'dyna',undefined,.02).lada(.40,.62,.08,[0,.83,-.17],'dyna',[-10,0,0],.02).lada(.10,.40,.10,[0,.22,0]).lada(.6,.05,.08,[0,.025,-.32]).lada(.6,.05,.08,[0,.025,.30]).lada(.08,.05,.7,[0,.03,0]).lada(.05,.004,.6,[0,.057,0],'cyan').ror([0,.45,-.2],[0,.95,-.26],.022);for(const x of[-.27,.27])S.ror([x,.555,-.03],[x,.555,.13],.015,'krom').ror([x,.40,.13],[x,.555,.13],.014);
      for(const x of[-.29,.29])S.lada(.03,.10,.10,[x,.56,.40]).ror([x,.43,.12],[x,.55,.38],.018);
      const B=bygg();for(const x of[-.27,.27])B.lada(.028,.36,.05,[x,-.17,0]);B.ror([-.27,-.315,pz],[.27,-.315,pz],.012,'krom').ror([-.235,-.315,pz],[.235,-.315,pz],.045,'dyna',22).ring(.045,.003,'amber',[.237,-.315,pz]).ring(.045,.003,'amber',[-.237,-.315,pz]);ror.arm=B.klar();ror.arm.position.set(0,.60,.41);grupp.add(ror.arm)},
    larcurl:()=>{S.lada(.40,.08,.72,[0,.51,.42],'dyna',undefined,.02).lada(.40,.08,.46,[0,.505,-.17],'dyna',[-4,0,0],.02).lada(.10,.42,.10,[0,.23,.5]).lada(.10,.42,.10,[0,.23,-.12]).lada(.10,.06,1.2,[0,.44,.2]).lada(.6,.05,.08,[0,.025,.62]).lada(.6,.05,.08,[0,.025,-.3]).lada(.08,.05,.95,[0,.03,.16]).lada(.05,.004,.8,[0,.057,.16],'cyan');for(const x of[-.22,.22])S.ror([x,.38,.66],[x,.38,.82],.015,'krom').ror([0,.41,.66],[x,.38,.66],.014);
      for(const x of[-.29,.29])S.lada(.03,.10,.10,[x,.655,-.41]).ror([x*.6,.45,-.30],[x,.62,-.40],.018);const B=bygg();for(const x of[-.27,.27])B.lada(.028,.36,.05,[x,-.17,0]);B.ror([-.27,-.30,-.082],[.27,-.30,-.082],.012,'krom').ror([-.235,-.30,-.082],[.235,-.30,-.082],.045,'dyna',22).ring(.045,.003,'amber',[.237,-.30,-.082]).ring(.045,.003,'amber',[-.237,-.30,-.082]);ror.arm=B.klar();ror.arm.position.set(0,.655,-.41);grupp.add(ror.arm)},
    // ---- redskap som följer figuren: fästpunkt och riktning räknas i 50-ovningar.js (vingar, spak, vagn, tbar, hjul, handtag, rem)
    handtag:(n,fri)=>{ror.handtag=[];for(let i=0;i<(+n||2);i++){const B=bygg();B.ror([-.07,0,0],[.07,0,0],.014,'gummi',16).ror([-.07,0,0],[-.05,.125,0],.005,'krom').ror([.07,0,0],[.05,.125,0],.005,'krom').ror([-.05,.125,0],[.05,.125,0],.005,'krom').klot(.012,'amber',[0,.13,0]);const g=B.klar();if(fri)g.userData.former=[];ror.handtag.push(g);grupp.add(g)}},
    staende:()=>{const B=bygg();B.ror([0,-.10,0],[0,.10,0],.014,'gummi',16).klot(.018,'krom',[0,.10,0]).klot(.018,'krom',[0,-.10,0]);ror.staende=B.klar();grupp.add(ror.staende)},
    rem:()=>{const B=bygg();B.svarv([[.040,-.03],[.050,-.03],[.050,.03],[.040,.03]],'gummi',[0,0,0],[0,0,0],24).ring(.050,.003,'amber',[0,.02,0],[90,0,0]).ring(.050,.003,'amber',[0,-.02,0],[90,0,0]);ror.rem=B.klar();ror.rem.userData.former=[];grupp.add(ror.rem)},
    hjul:()=>{const B=bygg();B.ror([-.16,0,0],[.16,0,0],.014,'gummi',18).svarv([[.02,-.03],[.075,-.03],[.09,-.018],[.09,.018],[.075,.03],[.02,.03]],'gummi',[0,0,0]).ring(.062,.004,'amber',[.031,0,0]).ring(.062,.004,'amber',[-.031,0,0]);for(let i=0;i<3;i++)B.lada(.064,.11,.012,[0,0,0],'stal',[i*60,0,0],.004);ror.hjul=B.klar();ror.hjul.userData.former=[];grupp.add(ror.hjul)},
    tbar:(z=-1.15)=>{z=+z;const B=bygg(),L=1.44;B.ror([0,0,0],[L+.12,0,0],.014,'krom',18).ror([L+.12,0,0],[L+.46,0,0],.025,'krom',20).ror([L+.10,0,0],[L+.12,0,0],.038,'stal',20).klot(.04,'stal',[0,0,0]);skiva(B,L+.20,.16,.045,'amber');skiva(B,L+.25,.16,.045,'amber');skiva(B,L+.30,.16,.045,'amber');for(const q of[-1,1])B.ror([L-.11,.0,q*.06],[L+.075,.0,q*.06],.014,'gummi',16);B.ror([L-.105,0,-.06],[L-.105,0,.06],.01).ror([L+.07,0,-.06],[L+.07,0,.06],.01);ror.tbar=B.klar();grupp.add(ror.tbar);S.lada(.22,.04,.22,[0,.02,z]).lada(.10,.004,.10,[0,.042,z],'amber')},
    // rygglyftsbänk: höftdyna i 45 grader, fotplatta och rullar bakom vristerna
    ryggbank:()=>{S.lada(.34,.28,.08,[0,.722,.035],'dyna',[45,0,0],.02).ror([-.19,.500,-.560],[.19,.500,-.560],.036,'dyna',20).lada(.40,.03,.30,[0,.268,-.592],'stal',[45,0,0]).lada(.07,.07,.86,[0,.40,-.235],'stal',[-45,0,0]).lada(.07,.62,.07,[0,.33,.10]).lada(.07,.20,.07,[0,.14,-.56]).lada(.07,.05,.95,[0,.03,-.22]).lada(.56,.05,.07,[0,.025,.20]).lada(.56,.05,.07,[0,.025,-.66]).lada(.05,.004,.8,[0,.057,-.22],'cyan').ror([-.21,.27,-.59],[-.19,.500,-.560],.012).ror([.21,.27,-.59],[.19,.500,-.560],.012)},
    // hacklift: ryggen på en vagn som glider på skenor i 35 graders lutning
    hack:()=>{const c=Math.cos(35*Math.PI/180),q=Math.sin(35*Math.PI/180),mitt=[.70,-.27],ut=(d,n)=>[mitt[0]+d*c+n*q,mitt[1]-d*q+n*c];for(const x of[-.27,.27]){const a=ut(-.62,-.24),b=ut(1.12,-.24);S.ror([x,...a],[x,...b],.024,'krom',18).lada(.06,b[0],.06,[x,b[0]/2,b[1]]).lada(.07,.05,1.55,[x,.025,-.32]).lada(.012,b[0]*.85,.004,[x,b[0]/2,b[1]+.032],'cyan')}S.lada(.6,.05,.06,[0,ut(1.10,0)[0]-.12,ut(1.12,-.24)[1]]).lada(.62,.05,.44,[0,.262,.215],'stal',[-20,0,0],.012).lada(.58,.006,.40,[0,.289,.205],'gummi',[-20,0,0]).lada(.5,.25,.06,[0,.125,.30]).lada(.62,.05,.06,[0,.025,.44]).lada(.62,.05,.06,[0,.025,-1.08]);
      const B=bygg();B.lada(.34,.72,.07,[0,.27,-.155],'dyna',undefined,.02).lada(.24,.16,.06,[0,.72,-.12],'dyna',undefined,.02).lada(.50,.06,.05,[0,.10,-.215]).lada(.50,.06,.05,[0,.50,-.215]);axelok(B);ror.vagn=B.klar();grupp.add(ror.vagn)},
    // stående vadpress: oket på axlarna glider på två stolpar
    vadstall:()=>{for(const x of[-.40,.40])S.ror([x,.05,-.24],[x,1.86,-.24],.022,'krom',18).lada(.08,.05,.86,[x,.025,-.02]).lada(.09,.06,.09,[x,1.88,-.24]).lada(.03,.004,.7,[x,.052,-.02],'cyan');S.lada(.86,.06,.07,[0,1.88,-.24]).lada(.86,.05,.07,[0,.025,-.42]);const B=bygg();axelok(B);B.ror([-.44,.60,-.236],[.44,.60,-.236],.024).lada(.09,.12,.09,[-.40,.60,-.236]).lada(.09,.12,.09,[.40,.60,-.236]);for(const x of[-.2,.2])B.lada(.05,.05,.10,[x,.59,-.20]);ror.vagn=B.klar();grupp.add(ror.vagn)},
    // sits med ryggstöd för maskinerna: sitshöjd, ryggstödets lutning
    maskinsits:(h,l,bak)=>{const y=+h,a=(+l||0)*Math.PI/180;S.lada(.36,.08,.38,[0,y-.04,.05],'dyna',undefined,.02).lada(.32,.70,.07,[0,y+.02+.35*Math.cos(a),-.152-.35*Math.sin(a)],'dyna',[-(+l||0),0,0],.02).lada(.09,y-.08,.09,[0,(y-.08)/2,.03]).lada(.09,.05,.72,[0,.03,-.10]).lada(.6,.05,.07,[0,.025,.20]).lada(.6,.05,.07,[0,.025,-.46]).lada(.06,+bak||y+.55,.06,[0,(+bak||y+.55)/2,-.33]).lada(.05,.004,.6,[0,.057,-.12],'cyan').ror([0,y+.42,-.20-.42*Math.sin(a)],[0,y+.42,-.33],.018)},
    // höftabduktion: en arm per ben, svänger runt höften med dyna mot knäets utsida
    abduktor:(inat)=>{const ps=inat?-1:1;for(const x of[-.27,.27])S.ror([x,.50,-.03],[x,.50,.125],.015,'gummi',16).ror([x,.36,.03],[x,.36,.125],.012).ror([x,.36,.125],[x,.50,.125],.012);S.lada(.56,.03,.05,[0,.36,.03]).lada(.05,.05,.30,[0,.20,.08]);ror.vingar=[1,-1].map(q=>{const B=bygg();B.lada(.05,.15,.20,[q*.085*ps,-.01,.35],'dyna',undefined,.018).lada(.012,.10,.004,[q*.114*ps,-.01,.35],'amber').ror([q*(inat?-.10:.12),-.02,inat?.27:.35],[q*(inat?-.10:.12),-.34,inat?.27:.35],.018).ror([q*(inat?-.10:.12),-.34,inat?.27:.35],[q*.12,-.34,.35],.018).ror([q*.12,-.34,.35],[q*-.04,-.34,-.0],.018).ror([q*.12,-.30,.35],[q*.02,-.46,.42],.014).lada(.12,.016,.24,[q*.0,-.471,.43],'gummi');const g=B.klar();grupp.add(g);return g})},
    // pec deck: armarna hänger i en ram ovanför axlarna
    pecdeck:()=>{S.lada(.46,.07,.12,[0,1.62,-.12]).lada(.07,.07,.26,[0,1.62,-.24]);ror.vingar=[1,-1].map(q=>{const B=bygg();B.ror([0,.50,0],[0,.57,0],.035,'stal',20).lada(.05,.045,.60,[0,.485,.285]).ror([0,.48,.57],[0,.12,.57],.016).ror([0,-.10,.57],[0,.12,.57],.016,'gummi',16).lada(.006,.004,.42,[0,.509,.26],'amber');const g=B.klar();grupp.add(g);return g})},
    // bröstpress: spaken hänger i en axel ovanför, handtagen i brösthöjd
    pressarm:()=>{S.ror([-.36,1.72,.10],[.36,1.72,.10],.024,'krom',18).lada(.07,.07,.46,[0,1.72,-.12]);const B=bygg();for(const x of[-1,1])B.lada(.045,.045,.60,[x*.42,0,.32]).ror([x*.42,0,.60],[x*.42,0,.655],.014).ror([x*.42,0,.655],[x*.24,0,.655],.016,'gummi',16).ror([x*.36,0,.01],[x*.42,0,.05],.02).klot(.017,'amber',[x*.24,0,.655]);ror.spak=B.klar();grupp.add(ror.spak)},
    vadmaskin:()=>{S.lada(.36,.08,.40,[0,.405,-.06],'dyna',undefined,.02).lada(.09,.34,.09,[0,.18,-.06]).lada(.09,.05,.98,[0,.03,.28]).lada(.55,.05,.07,[0,.025,-.20]).lada(.46,.115,.16,[0,.0575,.50]).lada(.46,.006,.12,[0,.118,.49],'gummi').lada(.46,.004,.004,[0,.08,.418],'amber').lada(.06,.62,.06,[0,.31,.80]).lada(.05,.004,.7,[0,.057,.25],'cyan').lada(.5,.05,.07,[0,.025,.80]);
      const B=bygg();B.ror([-.05,0,0],[.05,0,0],.035,'stal',20).lada(.05,.05,.52,[0,.045,.26]).lada(.42,.07,.12,[0,0,.50],'dyna',undefined,.02).ror([0,.05,.40],[0,.165,.40],.012);for(const x of[-1,1])B.ror([0,.165,.40],[x*.13,.165,.44],.012).ror([x*.13,.165,.44],[x*.13,.295,.44],.015,'gummi',16);B.svarv([[.02,-.022],[.13,-.022],[.137,0],[.13,.022],[.02,.022]],'holo',[.075,.06,.22]).svarv([[.02,-.022],[.13,-.022],[.137,0],[.13,.022],[.02,.022]],'holo',[-.075,.06,.22]).ring(.11,.0032,'amber',[.10,.06,.22]).ring(.11,.0032,'amber',[-.10,.06,.22]);ror.spak=B.klar();grupp.add(ror.spak)},
    scottbank:()=>{S.lada(.34,.075,.32,[0,.3625,-.26],'dyna',undefined,.02).lada(.09,.32,.09,[0,.17,-.26]).lada(.46,.07,.40,[0,.768,.062],'dyna',[48,0,0],.02).lada(.08,.70,.07,[0,.37,.06]).lada(.09,.05,.85,[0,.03,-.05]).lada(.55,.05,.07,[0,.025,-.42]).lada(.55,.05,.07,[0,.025,.36]).lada(.05,.004,.7,[0,.057,-.05],'cyan')},
    stod:(y,z)=>{S.ror([-.24,+y,+z],[.24,+y,+z],.015,'krom',18);for(const q of[-1,1])S.ror([q*.235,+y,+z],[q*.235,+y,(o.tornZ??+z)],.012)},
    latsits:()=>{S.lada(.36,.08,.38,[0,.44,.02],'dyna',undefined,.02).lada(.10,.40,.10,[0,.2,.02]).lada(.10,.05,.9,[0,.03,.32]).lada(.5,.05,.08,[0,.025,-.14]).ror([-.24,.612,.27],[.24,.612,.27],.05,'dyna',22).lada(.05,.58,.05,[0,.31,.40]).ror([0,.59,.40],[0,.612,.27],.018)},
    roddsits:()=>{S.lada(.34,.08,.62,[0,.28,-.02],'dyna',undefined,.02).lada(.10,.06,1.35,[0,.20,.42]).lada(.08,.22,.08,[0,.11,-.22]).lada(.5,.05,.08,[0,.025,-.22]).lada(.05,.004,1.1,[0,.168,.4],'cyan');for(const x of[-.15,.15])S.lada(.16,.32,.03,[x,.34,.779],'gummi',[12,0,0]);S.lada(.4,.05,.05,[0,.24,.80])},
    latstang:()=>{const B=bygg();B.ror([-.47,0,0],[.47,0,0],.014,'krom',18);for(const q of[-1,1])B.ror([q*.47,0,0],[q*.60,-.06,0],.014,'krom',18).klot(.014,'krom',[q*.47,0,0]).klot(.017,'amber',[q*.60,-.06,0]);B.ror([0,0,0],[0,.06,0],.012,'krom');ror.stang=B.klar();grupp.add(ror.stang)},
    kortstang:()=>{const B=bygg();B.ror([-.25,0,0],[.25,0,0],.014,'krom',18).ror([0,0,0],[0,.06,0],.012,'krom').klot(.018,'amber',[.25,0,0]).klot(.018,'amber',[-.25,0,0]);ror.stang=B.klar();grupp.add(ror.stang)},
    // ---- fler redskap (dec 2026): följer handen, bollen eller en egen axel, se 50-ovningar.js
    kb:(n,h)=>{const w=+h||.066;ror.kb=[];for(let i=0;i<(+n||2);i++){const B=bygg();B.ror([-w,0,0],[w,0,0],.016,'krom',16).ror([-w,0,0],[-.066,-.095,0],.015,'krom',12).ror([w,0,0],[.066,-.095,0],.015,'krom',12).klot(.016,'krom',[-w,0,0]).klot(.016,'krom',[w,0,0])
      .svarv([[0,-.235],[.05,-.235],[.074,-.21],[.09,-.165],[.086,-.12],[.066,-.085],[.035,-.068],[0,-.064]],'gummi',[0,0,0],[0,0,0],36).ring(.0895,.003,'amber',[0,-.158,0],[90,0,0]);const g=B.klar();ror.kb.push(g);grupp.add(g)}},
    boll:(r,m)=>{const B=bygg(),R=+r;B.klot(R,m||'gummi',[0,0,0]).ring(R*1.002,.003,'amber',[0,0,0],[90,0,0]).ring(R*1.002,.003,'cyan',[0,0,0],[0,90,0]);ror.boll=B.klar();grupp.add(ror.boll)},
    platta:()=>{const B=bygg();skiva(B,0,.16,.035,'amber');ror.boll=B.klar();grupp.add(ror.boll)}, // viktskiva mellan händerna
    trapbar:()=>{const B=bygg(),H=[[-.36,.20],[-.36,-.20],[-.18,-.42],[.18,-.42],[.36,-.20],[.36,.20],[.18,.42],[-.18,.42]];H.forEach((p,i)=>{const q=H[(i+1)%8];B.ror([p[0],0,p[1]],[q[0],0,q[1]],.016,'krom',14)});for(const q of[-1,1]){B.ror([q*.36,0,0],[q*.62,0,0],.024,'krom',20).ror([q*.60,0,0],[q*.90,0,0],.025,'krom',20).ror([q*.30,.0,-.07],[q*.30,.0,.07],.015,'gummi',16).ror([q*.36,0,-.08],[q*.30,0,-.07],.010).ror([q*.36,0,.08],[q*.30,0,.07],.010);skiva(B,q*.68,.225,.05,'amber');skiva(B,q*.735,.225,.05,'amber')}ror.stang=B.klar();grupp.add(ror.stang)},
    smith:(z,fram)=>{z=+z;const h=fram?-1:1;for(const x of[-.60,.60]){S.ror([x,.04,z],[x,2.18,z],.018,'krom',18).lada(.07,2.2,.07,[x*1.10,1.1,z-h*.30]).lada(.08,.05,1.1,[x*1.10,.025,z]).lada(.012,1.9,.004,[x*1.10,1.1,z-h*.263],'cyan').lada(.05,.05,.34,[x*1.05,2.17,z-h*.15]);for(let y=.35;y<2;y+=.22)S.ror([x*1.10,y,z-h*.27],[x*1.10,y,z-h*.22],.009)}S.lada(1.42,.06,.07,[0,2.19,z-h*.30]).lada(1.42,.05,.06,[0,.03,z-h*.52])},
    vagg:(z,h)=>{const H=+h||2.2;S.lada(1.5,H,.05,[0,H/2,+z],'gummi',undefined,.01).lada(1.5,.012,.056,[0,H-.02,+z],'cyan').lada(1.5,.012,.056,[0,.05,+z],'amber')},
    arm:(y,z,L,b)=>{y=+y;z=+z;L=+L;b=+b||.42;S.ror([-b,y,z],[b,y,z],.024,'krom',18).lada(.07,y,.07,[0,y/2,z-(z<0?.10:-.10)]).lada(.07,.07,.14,[0,y,z-(z<0?.05:-.05)]).lada(.5,.05,.07,[0,.025,z]);const B=bygg();for(const x of[-1,1])B.lada(.045,.045,L-.055,[x*b,0,L/2-.01]).ror([x*b,0,L-.055],[x*b,0,L],.014).ror([x*b,0,L],[x*(b-.18),0,L],.016,'gummi',16).klot(.017,'amber',[x*(b-.18),0,L]);ror.spak=B.klar();grupp.add(ror.spak)},
    brostdyna:(y,z)=>{S.lada(.26,.34,.07,[0,+y,+z],'dyna',undefined,.02).lada(.06,.06,.34,[0,+y-.08,+z+.19]).lada(.06,+y-.05,.06,[0,(+y-.05)/2,+z+.36]).lada(.05,.05,.9,[0,.03,+z+.1])},
    // ryggstöd på sidan mot tornet (Keenan flap): x = dynans mitt, y = dynans mitt i höjd, H = höjd
    siddyna:(x,y,z,H)=>{x=+x;y=+y;z=+z;H=+H;S.lada(.07,H,.26,[x,y,z],'dyna',undefined,.02).lada(.05,.06,.12,[x+.055,y-.02,z]).lada(.06,y+.01,.06,[x+.10,(y+.01)/2,z]).lada(.62,.05,.06,[x-.12,.03,z]).lada(.06,.05,.42,[x+.10,.025,z])},
    framdyna:(p,y,z)=>{const a=+p*Math.PI/180;S.lada(.28,.74,.07,[0,+y,+z],'dyna',[+p,0,0],.02).lada(.08,.62,.05,[0,+y-.06*Math.sin(a),+z+.06*Math.cos(a)],'stal',[+p,0,0]).ror([0,+y-.03,+z+.05],[0,.05,+z+.30],.024).lada(.46,.045,.06,[0,.03,+z+.30]).lada(.06,.045,.7,[0,.03,+z])},
    pall:(y,z,b,d)=>{S.lada(+b||.42,.07,+d||.30,[0,+y-.035,+z],'dyna',undefined,.02).lada(.08,+y-.07,.08,[0,(+y-.07)/2,+z]).lada(.40,.04,.30,[0,.02,+z])},
    rulle:(y,z)=>{S.ror([-.26,+y,+z],[.26,+y,+z],.05,'dyna',22);for(const q of[-1,1])S.ror([q*.28,.02,+z],[q*.28,+y,+z],.018).lada(.06,.04,.36,[q*.28,.02,+z]);S.ror([-.28,+y,+z],[.28,+y,+z],.014)},
    vgrepp:()=>{const B=bygg();for(const q of[-1,1])B.ror([q*.055,0,-.083],[q*.055,0,.083],.013,'gummi',16).ror([q*.055,0,.083],[0,.075,0],.006,'krom').ror([q*.055,0,-.083],[0,.075,0],.006,'krom');B.klot(.014,'amber',[0,.075,0]);ror.staende=B.klar();grupp.add(ror.staende)},
    rem2:()=>{BYGG.rem();ror.manschett=ror.rem;delete ror.rem},
    // ---- jan 2027: redskap till övningarna sist i 45-fler.js
    // negativ bänk: huvudet lågt (-z), rullar under knäna och framför vristerna
    nedbank:(h)=>{const y=+h,a=-15;S.lada(.29,.075,1.16,[0,y-.27,-.40],'dyna',[a,0,0],.02).lada(.10,.05,1.0,[0,y-.335,-.40],'stal',[a,0,0]).ror([-.22,y-.05,.37],[.22,y-.05,.37],.045,'dyna',22).ror([-.22,y-.30,.60],[.22,y-.30,.60],.04,'dyna',22).ror([0,y-.20,.14],[0,y-.05,.37],.02).ror([0,y-.05,.37],[0,y-.34,.52],.02).ror([0,y-.34,.52],[0,y-.30,.60],.018)
      .lada(.06,y-.28,.06,[0,(y-.28)/2,.10]).lada(.06,y-.52,.06,[0,(y-.52)/2,-.80]).lada(.46,.045,.06,[0,.03,.10]).lada(.46,.045,.06,[0,.03,-.80]).lada(.06,.045,.9,[0,.03,-.35]).lada(.05,.004,.8,[0,.055,-.35],'cyan')},
    // assistansplatta: dynan under knäna följer med upp och ner på en stolpe bakom
    kudde:(z)=>{z=+z;S.lada(.09,1.7,.09,[0,.85,z]).lada(.012,1.5,.004,[0,.85,z+.047],'cyan').lada(.5,.05,.4,[0,.025,z]);const B=bygg();B.lada(.42,.08,.30,[0,-.080,-.05],'dyna',undefined,.02).lada(.07,.05,-z-.10,[0,-.145,(z-.10)/2+.03]).lada(.15,.16,.15,[0,-.145,z]);ror.kudde=B.klar();grupp.add(ror.kudde)},
    // sidolyft i maskin: en arm per sida, axeln i höjd med axelleden, dynan mot överarmens utsida
    lyftarm:(y,z)=>{y=+y;z=+z;S.lada(.62,.07,.07,[0,y,z-.27]).lada(.07,y,.07,[0,y/2,z-.27]);for(const q of[-1,1])S.ror([q*.19,y,z-.30],[q*.19,y,z-.17],.03,'krom',18);ror.lyft=[1,-1].map(q=>{const B=bygg();B.ror([0,0,-.20],[0,0,-.15],.045,'stal',20).lada(.05,.30,.045,[q*.0,-.14,-.17]).lada(.045,.05,.20,[q*.03,-.265,-.09]).lada(.05,.16,.12,[q*.075,-.215,.0],'dyna',undefined,.018).lada(.03,.03,.10,[q*.05,-.265,.0]).lada(.006,.10,.05,[q*.102,-.215,0],'amber');const g=B.klar();g.position.set(q*.19,y,z);grupp.add(g);return g})},
    // crunch i maskin: bygeln svänger runt en axel i midjehöjd, handtag vid axlarna
    crunchspak:(y,z)=>{y=+y;z=+z;for(const q of[-1,1])S.lada(.05,y,.07,[q*.45,y/2,z]).ror([q*.38,y,z],[q*.48,y,z],.035,'krom',18);S.lada(.96,.05,.07,[0,.025,z]);const B=bygg();for(const q of[-1,1])B.lada(.04,.05,.64,[q*.39,0,.32]).ror([q*.39,0,.64],[q*.14,0,.64],.016,'gummi',16).lada(.02,.004,.4,[q*.39,.027,.25],'amber').ror([q*.39,0,.10],[q*.39,-.10,-.10],.018);ror.spak=B.klar();grupp.add(ror.spak)},
    // curlmaskin: handtaget svänger runt armbågarna
    curlspak:(y,z,L)=>{y=+y;z=+z;L=+L;for(const q of[-1,1])S.ror([q*.28,y,z],[q*.34,y,z],.03,'krom',18).lada(.05,y,.06,[q*.34,y/2,z]);for(const q of[-1,1])S.lada(.06,.05,.5,[q*.34,.025,z]);const B=bygg();for(const q of[-1,1])B.lada(.03,.045,L,[q*.265,0,L/2]).lada(.006,.03,L*.7,[q*.282,0,L/2],'amber');B.ror([-.265,0,L],[.265,0,L],.014,'krom',18);ror.spak=B.klar();grupp.add(ror.spak)},
    // ställning för knälyft: ryggdyna, armstöd och handtag
    knastall:(y)=>{y=+y;S.lada(.34,.62,.07,[0,y+.02,-.165],'dyna',undefined,.02).lada(.07,y+.38,.07,[0,(y+.38)/2,-.27]).lada(.66,.06,.06,[0,y-.02,-.27]);for(const q of[-1,1])S.lada(.10,.06,.40,[q*.265,y-.055,.0],'dyna',undefined,.02).lada(.045,.045,.54,[q*.265,y-.11,-.02]).ror([q*.265,y-.11,.245],[q*.265,y+.10,.245],.014,'gummi',16).lada(.06,.05,1.0,[q*.33,.025,-.05]).lada(.06,y-.1,.06,[q*.33,(y-.1)/2,-.27]);S.lada(.72,.05,.06,[0,.025,-.50]).lada(.72,.004,.02,[0,.052,-.5],'cyan')},
    klossar:(h)=>{for(const q of[-1,1])S.lada(.34,+h,.42,[q*.73,h/2,.065],'gummi',undefined,.012).lada(.3,.004,.38,[q*.73,+h+.001,.065],'amber')}, // plattor under viktskivorna
    // bältesböj: två plattor att stå på, vajern går ner mellan dem. Räcke att hålla i
    balteplatta:(h)=>{for(const q of[-1,1])S.lada(.40,+h,.66,[q*.26,h/2,-.02],'stal',undefined,.012).lada(.36,.006,.60,[q*.26,+h+.001,-.02],'gummi').lada(.05,1.12,.05,[q*.40,.56+ +h,.52]);S.lada(.92,.05,.06,[0,.03,.52]).ror([-.42,1.12+ +h,.52],[.42,1.12+ +h,.52],.016,'gummi',16).ring(.05,.012,'krom',[0,.10,.05],[0,90,0]);const B=bygg();B.svarv([[.150,-.05],[.158,-.05],[.158,.05],[.150,.05]],'gummi',[0,0,0],[0,0,0],44).ring(.158,.003,'amber',[0,.03,0],[90,0,0]);ror.balte=B.klar();ror.balte.userData.former=[];grupp.add(ror.balte)},
    // pendelknäböj: ryggdynan hänger i en arm från en axel ovanför, fötterna på en lutande platta
    pendel:(y,z,ly,lz)=>{y=+y;z=+z;ly=+ly;lz=+lz;for(const q of[-1,1])S.lada(.07,y+.05,.07,[q*.46,(y+.05)/2,z]).lada(.07,.05,1.5,[q*.46,.025,z+.35]).lada(.012,y*.85,.004,[q*.46,y/2,z+.037],'cyan');S.ror([-.46,y,z],[.46,y,z],.028,'krom',18).lada(.99,.05,.06,[0,.03,z-.38]).lada(.62,.05,.46,[0,.132,.14],'stal',[-18,0,0],.012).lada(.58,.006,.42,[0,.159,.132],'gummi',[-18,0,0]).lada(.5,.14,.06,[0,.07,.26]);
      const B=bygg();B.lada(.34,.72,.07,[0,.27,-.155],'dyna',undefined,.02).lada(.24,.16,.06,[0,.72,-.12],'dyna',undefined,.02).lada(.66,.06,.05,[0,.42,-.215]);axelok(B);for(const q of[-1,1])B.ror([q*.33,.42,-.215],[q*.36,ly,lz],.022).ror([q*.33,ly,lz],[q*.39,ly,lz],.04,'stal',20);B.ror([0,.10,-.20],[0,.42,-.215],.02);for(const q of[-1,1])B.svarv([[.02,-.022],[.16,-.022],[.167,0],[.16,.022],[.02,.022]],'holo',[q*.42,.42,-.215]).ring(.13,.0035,'amber',[q*.445,.42,-.215]);ror.vagn=B.klar();grupp.add(ror.vagn)},
    knaplatta:(x,y)=>{S.lada(.34,.07,.30,[+x,+y-.035,0],'dyna',undefined,.02).lada(.08,+y-.07,.08,[+x,(+y-.07)/2,0]).lada(.34,.04,.40,[+x,.02,0])}, // pall bredvid kroppen (Copenhagen-planka)
    lina:()=>{const g=new T.CylinderGeometry(.005,.005,1,8);g.translate(0,.5,0);ror.linor=(o.linor||[]).map(l=>{const q=new T.Mesh(g,M[l.m||'krom']);q.frustumCulled=false;grupp.add(q);return[q,l]})}};
  for(const r of lista){const[n,...a]=r.split(':');BYGG[n](...a)}
  if(harStat){const g=stat.klar();g.traverse(q=>{q.updateMatrix();q.matrixAutoUpdate=false});grupp.add(g)}s.scene.add(grupp);
  const ett=new T.Vector3(1,0,0),upp=new T.Vector3(0,1,0),q=new T.Quaternion();
  return{grupp,ror,
    lina:(i,a,b)=>{const m=ror.linor[i][0],d=b.clone().sub(a);tj=ror.linor[i][1].tj||1;m.position.copy(a);m.scale.set(tj,d.length(),tj);m.quaternion.setFromUnitVectors(upp,d.normalize())},
    langs:(g,p,ax)=>{g.position.copy(p);g.quaternion.setFromUnitVectors(ett,q&&ax.clone().normalize())},
    stang:()=>{s.scene.remove(grupp);grupp.traverse(q=>q.geometry?.dispose())}}};
})();

}catch(e){console.warn("kropp3d: 40-redskap.js",e)}
try{
/* ===== Fler övningar (dec 2026). Källor och urval: reports/Styrkeövningar för 3D i Studiepilot.md =====
   Samma format som OV i 50-ovningar.js. av(bas,ändringar) utgår från en övning som redan finns. m = 'primär|indirekt' med koderna i GYF (gym.js).
   Vinklarna är uppskattade och kontrollerade med tools/kropp/ark.js, ingen källa ger fullständiga ledvinklar. */
SPKROPP.fler=OV=>{
const KOD={Br:'Bröst',Ry:'Rygg',Ax:'Axlar',Bi:'Biceps',Tr:'Triceps',Fl:'Framsida lår',Bl:'Baksida lår','Sä':'Säte',Va:'Vader',Ma:'Mage',In:'Insida lår',Un:'Underarmar',Na:'Nacke',Sk:'Skenben'},b=(...t)=>t,N=[0,0,1],UPP=[0,1,0];
const slag=(a,c)=>{if(!a||typeof a!=='object'||Array.isArray(a)||!c||typeof c!=='object'||Array.isArray(c))return c;const r={...a};for(const k in c)r[k]=slag(a[k],c[k]);return r},UT={};
const av=(bas,o)=>({bas,o}),fot=(x,z,gir=10,o={})=>({m:[x,0.0181,z],gir,...o}),hall=(x,y,z,ar,o={})=>({m:[x,y,z],ar,...o});
const HOFT=hall(.215,.965,.045,[1,.1,-.7],{g:'platt',ax:[0,.2,1],fri:[-.45,-.75,.45]}); // fri hand i sidan
// gång på stället: vänster fot fram, stöd, höger fot fram, stöd. Golvet rullar (gang = meter per sekund).
const steg=(z,y,v)=>({m:[.085,y,z],a:'vrist',v,k:[.03,0,1]}),GB={p:3,b:0,n:0,H:hall(.27,.70,.0,[.15,0,-1],{ax:N,vand:-1,g:'hantel'})},GA=[{...GB,h:[0,.838,0],F:steg(.22,.09,-14),FR:steg(-.29,.155,42)},{...GB,h:[0,.856,0],F:steg(-.03,.0742,0),FR:steg(-.05,.20,24)},{...GB,h:[0,.838,0],F:steg(-.29,.155,42),FR:steg(.22,.09,-14)},{...GB,h:[0,.856,0],F:steg(-.05,.20,24),FR:steg(-.03,.0742,0)}];
// bergsklättrare: foten inne under bröstet, foten bak, och på väg
const sax=(y,z,v)=>({m:[.06,y,z],a:'vrist',v,k:[0,1,.2]}),SL=sax(.24,.765,-45),SM=sax(.35,.738,-54),SH=sax(.46,.695,-62); // saxsparkar: raka ben lågt, mitt, högt
// gummibandet runt smalbenen: fram, bak och ett kort varv om varje ben
const bn=(sp,x,z)=>({ben:'smal',a:[x,.25,z],sp}),BAND=[[1,.05,.048,-1,.05,.048],[1,.05,-.150,-1,.05,-.150],[1,.115,0,1,.115,-.100],[-1,.115,0,-1,.115,-.100],[1,.05,.048,1,.115,0],[-1,.05,.048,-1,.115,0],[1,.05,-.150,1,.115,-.100],[-1,.05,-.150,-1,.115,-.100]].map(q=>({fr:bn(...q.slice(0,3)),till:bn(...q.slice(3)),m:'amber',tj:2.2}));
const BI={m:[.10,.168,-.17],a:'vrist',v:58,k:[0,.2,1]},BS={m:[.09,.18,-.76],a:'vrist',v:72,k:[0,-.4,1]},BM={m:[.09,.22,-.46],a:'vrist',v:75,k:[0,-.1,1]};
const ny={
// ---- bröst
'Hantelflyes':av('Hantelpress plan',{m:'Br|Ax',t:b(1.8,.25,1.4,.3),k:28,el:.35,bag:[.585,.575],A:{H:{m:[.07,1.2,-.5],ax:N,ar:[.5,-1,.1],u:0}},M:{H:{m:[.42,1.05,-.46]}},B:{H:{m:[.66,.66,-.42],ar:[.4,-1,.1]}}}),
'Lutande hantelflyes':av('Hantelpress lutande',{m:'Br|Ax',t:b(1.8,.25,1.4,.3),k:32,el:.25,bag:[.585,.575],A:{H:{m:[.07,1.5,-.6],ax:[0,.5,.86],ar:[.5,-1,.1],u:0}},M:{H:{m:[.42,1.33,-.52]}},B:{H:{m:[.68,.98,-.42],ar:[.4,-1,.1]}}}),
'Lutande bänkpress i Smith':av('Lutande bänkpress',{r:['bank:30:.45','smith:-.53','stang:2'],m:'Br|Ax,Tr',k:52,A:{st:[1.40,-.53,.39]},B:{st:[.945,-.53,.39]}}),
'Golvpress med hantlar':av('Hantelpress plan',{r:['golvdyna:-.25:1.9','hantlar'],m:'Tr,Br|Ax',k:52,A:{h:[0,.112,0],p:-91,b:2,n:3,sk:[-4,-4],H:{m:[.19,.72,-.50],u:6},F:fot(.13,.315,8,{k:[.05,1,.2]})},M:{H:{m:[.29,.53,-.46]}},B:{H:{m:[.36,.355,-.40],ar:[.7,-.6,.35]}}}),
'Bröstpress med kabel':av('Kabelflyes',{r:['torn:-.62:2.1:1.05','torn:-.62:2.1:-1.05','handtag:2:1','lina'],lin:[{fr:[1.0,.92,-.6],till:'v'},{fr:[-1.0,.92,-.6],till:'h'}],m:'Br|Tr,Ax',t:b(1.2,.3,1.6,.25),k:38,bag:null,syns:[[1,1.9,-.6],[-1,1.9,-.6]],A:{p:8,sk:[0,-6],H:{m:[.36,1.27,.16],ax:[1,0,.15],ar:[1,-.35,-.5],vand:1}},M:{H:{m:[.27,1.28,.42]}},B:{sk:[0,10],H:{m:[.13,1.29,.64],ax:[1,0,0],ar:[1,-.5,-.2]}}}),
'Kabelflyes nedifrån':av('Kabelflyes',{r:['torn:.15:2.1:1.12','torn:.15:2.1:-1.12','handtag:2:1','lina'],lin:[{fr:[.95,.22,.15],till:'v'},{fr:[-.95,.22,.15],till:'h'}],m:'Br|Ax',A:{p:4,H:{m:[.54,.90,-.0],ax:[.3,1,0],ar:[.4,0,-1]}},M:{H:{m:[.42,1.08,.42]}},B:{H:{m:[.09,1.42,.56],ax:[0,1,-.4],ar:[.9,-.6,-.1]}}}),
'Sittande kabelflyes':av('Kabelflyes',{drag:[0,0,-1],r:['torn:.02:2.1:1.12','torn:.02:2.1:-1.12','bank:78:.45','handtag','lina'],lin:[{fr:[.95,1.12,.02],till:'v'},{fr:[-.95,1.12,.02],till:'h'}],m:'Br|',k:30,A:{h:[0,.575,-.085],p:-12,b:-3,n:4,H:{m:[.70,1.06,-.02]},F:fot(.20,.38,14),FR:fot(.20,.38,14)},M:{H:{m:[.55,1.06,.28]}},B:{H:{m:[.07,1.08,.42]}}}),
'Plattpress':av('Pallof press',{r:['platta'],lin:null,syns:null,m:'Br|Ax,Tr',t:b(1.5,.6,1.5,.3),k:36,A:{H:hall(.045,1.23,.33,[1,-.9,-.2],{g:'platt',ax:[0,-1,0],fri:[0,.25,1]}),HR:null},B:{H:{m:[.045,1.27,.60]},HR:null}}),
'Pullover med hantel':av('Hantelpress plan',{r:['bank:0:.43','hantlar:1'],mitt:[0,-.08,0],m:'Br,Ry|Tr',t:b(2,.3,1.6,.3),k:68,bag:[.59,.585],A:{H:hall(.0615,1.2,-.56,[1,.1,.5],{ax:[1,0,-.5],vand:1,g:'under',u:0,fri:[-.5,0,-1]})},M:{H:{m:[.0615,1.1,-.95]}},B:{b:-12,H:{m:[.0615,.76,-1.05],ar:[1,.8,0]}}}),
'Armhävningar på knä':av('Armhävningar',{rak:null,m:'Br|Tr,Ax',A:{h:[0,.288,.01],p:59,n:-8,H:{m:[.26,.012,.45]},F:{m:[.09,.085,-.70],a:'vrist',v:152,k:[0,-1,.35]}},B:{h:[0,.182,.056],p:78.5,F:{v:152}}}),
'Armhävningar mot bänk':av('Armhävningar',{r:['pall:.42:.30:1.1:.34'],m:'Br|Tr,Ax',A:{h:[0,.62,-.22],p:49.5,H:{m:[.27,.432,.30]},F:{v:38}},B:{h:[0,.44,-.1],p:64,F:{v:52}}}),
'Armhävningar med fötterna högt':av('Armhävningar',{r:['pall:.42:-.86:.6:.34'],m:'Br,Ax|Tr',A:{h:[0,.56,-.05],p:89,H:{m:[.26,.012,.49]},F:{m:[.09,.435,-.81],v:74}},B:{h:[0,.40,-.02],p:102,n:-14,F:{v:92}}}),
'Diamantarmhävningar':av('Armhävningar',{m:'Tr|Br,Ax',k:42,A:{H:{m:[.055,.012,.44],ar:[.8,.3,-1],ax:[1,0,.5]}},B:{h:[0,.225,-.022],p:85,H:{ar:[1,.6,-.7]}}}),
'Pike-armhävningar':av('Armhävningar',{rak:null,m:'Ax|Tr,Br',k:78,A:{h:[0,.81,0],p:134,n:4,H:{m:[.24,.012,.76],ar:[.6,.7,-.3]},F:{m:[.09,.0145,-.30],v:34,k:[.05,0,1]}},B:{h:[0,.66,.17],p:136,n:-6,H:{ar:[.8,.8,-.2]},F:{v:56}}}),
'Skulderbladsarmhävningar':av('Armhävningar',{m:'Ax|Br',t:b(1.2,.4,1.2,.4),A:{h:[0,.42,-.05],p:71.5,sk:[0,12]},B:{h:[0,.390,-.050],p:72.8,sk:[0,-14]}}),
// ---- axlar
'Sidolyft i kabel':av('Sidolyft',{r:['torn:.15:2.0:-1.05','handtag:1','lina'],lin:[{fr:[-.88,.17,.15],till:'v'}],m:'Ax|',k:18,bag:[.59,.585],syns:[[-1.2,1.9,.15]],A:{H:{vi:null,m:[.06,.84,.20],ar:[.2,0,-1]},HR:HOFT},B:{H:{vi:null,m:[.72,1.40,.12],ar:[.2,-.3,-1]},HR:HOFT}}),
'Framåtlyft':av('Sidolyft',{m:'Ax|Br',ax:[1,.35,0],k:56,el:.12,bag:[.60,.595],A:{H:{vi:null,ax:[1,0,0],vand:1,m:[.20,.79,.13],ar:[.5,-.2,-1]}},B:{p:-1,H:{vi:null,m:[.19,1.42,.6],ar:[.7,-1,0]}}}),
'Axelpress i maskin':av('Bröstpress maskin',{drag:null,r:['maskinsits:.535:6:1.25','arm:1.22:-.64:.68:.50'],m:'Ax|Tr',ax:[1,.8,.2],t:b(1.2,.3,1.7,.25),k:44,spak:{f:'st',p:[1.22,-.64],L:.68},A:{sk:[0,0],st:[1.20,.04,.38],H:{ar:[.8,-1,.1]}},M:{st:[1.47,-.01,.37],H:{ar:[1,-.5,.2]}},B:{sk:[6,0],st:[1.765,-.23,.36],H:{ar:[1,-.2,.4]}}}),
'Landminepress':av('Militärpress',{r:['tbar:1.64'],tz:1.64,m:'Ax,Br|Tr',ax:[1,.3,0],k:64,el:.12,syns:[[0,.05,1.64]],A:{h:[0,.846,0],p:5,b:-2,st:[1.255,.24,.026],H:{ar:[.9,-1,.1],u:0,vand:-1,g:'samman'},F:fot(.12,.10,8),FR:{m:[.12,.0145,-.20],a:'ta',v:24,gir:6}},M:{p:9,st:[1.47,.47,.026],H:{ar:[1,-.8,.1]}},B:{p:14,b:0,st:[1.655,.70,.026],H:{ar:[1,-.7,.1]}}}),
'Stående drag':av('Bicepscurl',{r:['stang:1'],m:'Ax,Ry|Bi',ax:[.4,1,.3],t:b(1.4,.25,1.6,.3),k:36,A:{H:{ar:[.6,.1,-.5],vand:1},st:[.807,.15,.25]},M:{st:[1.0,.17,.25],H:{ar:[1,.25,-.2]}},B:{sk:[4,0],st:[1.21,.16,.25],H:{ar:[1,.55,0],u:-14}}}),
'Omvänd pec deck':av('Pec deck',{drag:[0,0,1],r:['pall:.50:0:.36:.36','brostdyna:1.06:.150','pecdeck'],m:'Ax|Ry',ax:[0,.35,1],k:-28,A:{h:[0,.60,-.03],p:3,b:0,n:0,sk:[0,8],H:hall(.10,1.13,.52,[.8,-.7,-.2],{ax:UPP,vand:-1}),F:fot(.24,.12,16)},M:{H:{m:[.55,1.13,.33],ar:[.6,-.7,-.4]}},B:{sk:[0,-14],H:{m:[.70,1.13,-.03],ar:[.2,-.6,-.9]}},ving:{f:'grepp',p:[.168,1.13,-.095]}}),
'Omvända kabelflyes':av('Kabelflyes',{r:['torn:.50:2.1:1.12','torn:.50:2.1:-1.12','handtag','lina'],lin:[{fr:[-.95,1.62,.5],till:'v'},{fr:[.95,1.62,.5],till:'h'}],m:'Ax|Ry',ax:[0,.35,1],k:20,bag:[.585,.585],syns:[[1,1.9,.5],[-1,1.9,.5]],A:{h:[0,.852,-.06],p:0,sk:[0,8],H:{m:[.02,1.43,.5],ax:UPP,ar:[.7,-.8,-.1]},F:fot(.12,-.12,10),FR:fot(.12,-.12,10)},M:{H:{m:[.50,1.42,.32],ar:[.5,-.8,-.4]}},B:{sk:[0,-12],H:{m:[.72,1.40,-.03],ax:UPP,ar:[.2,-.8,-.7]}}}),
'Y-lyft på bänk':{r:['framdyna:50:.845:.118','hantlar'],m:'Ry|Ax',ax:[0,.4,1],t:b(1.4,.4,1.6,.3),k:62,el:.25,bag:[.60,.595],A:{h:[0,.78,-.20],p:50,b:0,n:-18,sk:[0,8],H:hall(.20,.54,.24,[1,.2,-.4],{ax:N,vand:-1,g:'hantel'}),F:{m:[.12,.0145,-.50],a:'ta',v:24,gir:6}},M:{H:{m:[.38,.95,.72],ax:[-.5,0,.8]}},B:{sk:[10,-8],H:{m:[.40,1.42,.62],ax:[-.8,.4,.5],ar:[1,-.6,0]}}},
'Utåtrotation i kabel':av('Pallof press',{r:['torn:.18:2.0:-1.12','handtag:1','lina'],lin:[{fr:[-.95,1.12,.18],till:'v'}],mitt:null,m:'Ax|',ax:[0,0,1],t:b(1.4,.4,1.6,.25),k:24,syns:[[-1.3,1.9,.2]],A:{H:hall(-.02,1.12,.25,[.35,-1,-.25],{ax:UPP,vand:-1}),HR:HOFT},B:{H:{m:[.45,1.12,.24]},HR:HOFT}}),
'Inåtrotation i kabel':av('Pallof press',{r:['torn:.18:2.0:1.12','handtag:1','lina'],lin:[{fr:[.95,1.12,.18],till:'v'}],mitt:null,m:'Ax|Br',ax:[1,0,0],t:b(1.4,.4,1.6,.25),k:-24,syns:[[1.3,1.9,.2]],A:{H:hall(.45,1.12,.22,[.35,-1,-.25],{ax:UPP,vand:-1}),HR:HOFT},B:{H:{m:[.0,1.12,.25]},HR:HOFT}}),
'Stående hantelpress':av('Hantelpress axlar',{r:['hantlar'],m:'Ax|Tr',ax:[1,.8,.2],A:{h:[0,.858,0],p:0,b:-2,n:0,H:{m:[.36,1.50,.05]},F:fot(.12,-.063,10)},M:{H:{m:[.32,1.75,.02]}},B:{H:{m:[.20,2.065,-.02]}}}),
'Pushpress':av('Militärpress',{r:['stang:2'],m:'Ax,Fl|Tr,Sä',ax:[1,.8,.2],t:b(1.5,.3,1.3,.5),M:null,A:{F:fot(.13,-.063,14,{k:[.2,0,1]})},L:[{},{h:[0,.75,-.03],p:3,st:[1.29,.135,.26]},{h:[0,.858,0],p:0,st:[1.50,.13,.26],H:{ar:[.7,-.6,.55]}},{p:0,b:0,n:4,st:[2.077,-.03,.26],H:{ar:[.65,-.2,.75]}}],B:{p:0,b:0,n:4,st:[2.077,-.03,.26],H:{ar:[.65,-.2,.75]}}}),
// ---- triceps
'Triceps pushdown med rep':av('Triceps pushdown',{r:['torn:.95:2.35','trissa:.42:2.2','lina'],o:{tornZ:.95,linor:[{},{m:'amber'},{m:'amber'}]},rep:.34,m:'Tr|',A:{st:null,H:{m:[.07,1.19,.40],ax:[.2,1,.2],ar:[.15,-.7,-1]}},M:{st:null,H:{m:[.09,.97,.38],ax:[.3,1,.3]}},B:{st:null,H:{m:[.18,.785,.185],ax:[.5,.8,.4]}}}),
'Fransk press med hantel':av('Hantelpress axlar',{r:['bank:78:.45','hantlar:1'],mitt:[0,-.08,0],m:'Tr|',t:b(1.8,.3,1.2,.3),k:64,M:{H:{m:[.0615,1.64,-.36],ar:[.45,.3,1]}},A:{n:18,H:hall(.0615,1.735,-.10,[.45,.1,1],{ax:[1,0,-.5],vand:1,g:'under',u:0,fri:[-.5,0,-1]})},B:{H:{m:[.0615,1.33,-.43],ar:[.45,.7,1]}}}),
'Skullcrushers med hantlar':av('Skullcrushers',{r:['bank:0:.43','hantlar'],m:'Tr|',A:{st:null,H:{m:[.17,1.17,-.56],ax:N,vand:-1,g:'hantel'}},M:{st:null,H:{m:[.17,1.03,-.80],ax:[0,.7,.7]}},B:{st:null,H:{m:[.17,.83,-.85],ax:[0,1,.1]}}}),
'Triceps kickback':av('Hantelrodd',{m:'Tr|',t:b(1.2,.4,1.5,.25),A:{H:{m:[.26,.60,.26],ar:[.2,1,-.35]}},B:{gir:0,sk:[2,6],H:{m:[.29,.855,-.06],ax:[0,-.4,1],ar:[.2,1,-.2]}}}),
'Katanaextension':av('Triceps overhead',{r:['torn:-.95:2.35','trissa:-.62:.95','handtag:1:1','lina'],o:{tornZ:-.95},lin:[{fr:[0,.92,-.62],till:'v'}],lina:null,rep:null,m:'Tr|',k:52,syns:[[0,2.2,-.95]],A:{h:[0,.838,.04],p:6,n:0,H:hall(.17,1.47,-.17,[.8,1,.25],{ax:[.9,.2,.3],vand:1}),HR:HOFT},M:{H:{m:[.30,1.75,-.12],ax:[1,0,0]}},B:{H:{m:[.45,1.92,.26],ax:[.9,0,-.4],ar:[1,.6,0]},HR:HOFT}}),
'Tricepsextension tvärs över':av('Pallof press',{r:['torn:.24:2.1:-1.12','handtag:1','lina'],lin:[{fr:[-.95,1.62,.24],till:'v'}],mitt:null,m:'Tr|',t:b(1.3,.4,1.6,.25),k:22,syns:[[-1.3,1.9,.2]],A:{H:hall(.0,1.36,.27,[1,-.25,.35],{ax:[.3,1,0],vand:-1}),HR:HOFT},M:{H:{m:[.34,1.12,.40]}},B:{H:{m:[.60,1.02,.20],ax:[.6,.8,0]},HR:HOFT}}),
// ---- rygg
// Stödets regel (alla övningar med dyna): förläng dragets linje genom kroppen, dynan ska sitta där kroppen annars flyttar sig. Mäts av SPKROPP.stod i tools/kropp/krock.js.
// Frontalt drar vajern i sidled, så ryggstödet står mellan kroppen och tornet och slutar under armhålan.
'Keenan flap':{r:['pall:.45:-.03:.34:.34','siddyna:.195:.75:-.03:.34','torn:.0:2.2:1.12','rem2','lina'],o:{},lin:[{fr:[.95,1.46,.0],till:'man'}],man:{ben:'over2',a:[.211,1.145,-.034],b:[.205,1.185,-.034]},m:'Ry|',t:b(1.1,.5,1.9,.25),k:28,el:.24,syns:[[1.2,1.9,0],[1.2,.1,0]],
  A:{h:[0,.56,-.03],p:2,b:0,n:2,sk:[4,0],H:hall(.46,1.09,.30,[.9,-.1,-.9],{ax:[0,1,.1],vand:-1,g:'los'}),HR:hall(.17,.60,.28,[1,.1,-.6],{g:'platt',ax:[1,0,0],fri:[-.1,-.2,1]}),F:fot(.34,.16,24,{k:[.6,.4,1]}),FR:fot(.22,.16,18)},
  M:{H:{m:[.43,.90,.30],ar:[.7,-.6,-.7]}},B:{sk:[-4,-4],H:{m:[.30,.86,.28],ar:[.45,-1,-.5]}}},
// Sagittalt drar vajern framåt, så bröstet ligger mot dynan. Tornet står i linje med axeln: vajern går bredvid dynan och utanför underarmen, aldrig genom kroppen.
'Keenan flap sagittal':{r:['pall:.45:-.02:.26:.46','brostdyna:.98:.145','torn:1.25:2.2:.27','trissa:1.0:1.44:.27','rem2','lina'],o:{tornZ:1.25},lin:[{fr:[.27,1.44,.955],till:'man'}],man:{ben:'over2',a:[.211,1.145,-.034],b:[.205,1.185,-.034],ut:[.052,0,.01]},m:'Ry|',t:b(1.1,.5,1.9,.25),k:62,el:.2,syns:[[.27,1.7,1.0],[.27,.1,1.2]],
  A:{h:[0,.56,-.03],p:2,b:0,n:2,sk:[4,8],H:hall(.20,1.36,.24,[.1,-.4,1],{ax:[1,0,0],vand:1,g:'los'}),HR:hall(.02,.945,.36,[1,-.35,-.1],{ax:[1,0,0],g:'platt',fri:[-.35,-.05,1]}),F:{m:[.20,.03,.578],v:-14,gir:6},FR:fot(.27,.16,24,{k:[.6,.4,1]})},
  M:{H:{m:[.21,1.13,.37],ar:[.15,-1,.1]}},B:{sk:[-3,-10],H:{m:[.21,.87,.22],ar:[.2,-1,-1]}}},
'Hantelrodd med bröststöd':{r:['framdyna:50:.845:.118','hantlar'],m:'Ry|Bi,Ax',t:b(1.4,.35,1.4,.25),k:122,el:.24,A:{h:[0,.78,-.20],p:50,b:0,n:-14,sk:[0,12],H:hall(.24,.555,.24,[.3,.2,-1],{ax:N,vand:-1,g:'hantel'}),F:{m:[.12,.0145,-.50],a:'ta',v:24,gir:6}},B:{sk:[-2,-14],H:{m:[.28,.90,.0],ar:[.35,.5,-1]}}},
'Sälrodd':{r:['pall:.70:-.12:.28:1.50','stang:1'],m:'Ry|Bi,Ax',t:b(1.4,.35,1.4,.25),k:118,el:.34,A:{h:[0,.815,-.05],p:88,b:0,n:-12,sk:[0,10],st:[.265,.47,.29],H:{ar:[.4,.3,-1]},F:{m:[.09,.80,-.80],a:'vrist',v:155,k:[0,-1,0]}},B:{sk:[-2,-10],st:[.595,.42,.29],H:{ar:[.6,.7,-1]}}},
'Maskinrodd':{drag:[0,0,1],r:['pall:.50:-.02:.36:.36','brostdyna:.99:.150','arm:1.76:.44:.66:.50'],m:'Ry|Bi,Ax',t:b(1.4,.35,1.5,.25),k:128,spak:{f:'st',p:[1.76,.44],L:.66},A:{h:[0,.60,-.03],p:3,b:0,n:0,sk:[0,12],st:[1.103,.50,.39],H:{ar:[.5,-.8,-.5]},F:fot(.24,.14,16)},M:{st:[1.10,.38,.39]},B:{sk:[-3,-14],st:[1.155,.175,.39],H:{ar:[.6,-.6,-1]}}},
'Pendlayrodd':av('Skivstångsrodd',{m:'Ry|Bi,Ax',t:b(.8,.15,1.1,.7),k:122,A:{h:[0,.755,-.27],p:79,n:-16,st:[.235,.235,.28],F:fot(.14,-.063,10,{k:[.12,0,1]})},B:{st:[.68,.165,.28],H:{ar:[.5,.45,-1]}}}),
'Lat prayer':av('Rak-arms pulldown',{r:['torn:.95:2.35','trissa:.62:2.2','lina'],o:{tornZ:.95,linor:[{},{m:'amber'},{m:'amber'}]},rep:.34,vinkla:null,m:'Ry|',t:b(1.6,.35,1.6,.3),bag:[.605,.605],A:{h:[0,.80,-.27],p:60,n:-14,st:null,H:{m:[.11,1.35,.62],ax:[.2,1,-.6],ar:[.6,-.6,-.4]}},M:{h:[0,.83,-.15],p:36,st:null,H:{m:[.16,.95,.62],ax:[.2,1,.3]}},B:{h:[0,.85,-.05],p:12,n:0,st:null,H:{m:[.23,.80,.13],ax:[.3,.3,1],ar:[.4,.1,-1]}}}),
'Enarms latsdrag på knä':{r:['torn:.95:2.35','trissa:.42:2.2','golvdyna:-.1:1.2','handtag:1','lina'],o:{tornZ:.95},lin:[{fr:[0,2.17,.42],till:'v'}],m:'Ry|Bi',t:b(1.4,.35,1.7,.25),k:128,syns:[[0,2.25,.42]],A:{h:[0,.50,0],p:2,b:0,n:-4,sk:[10,0],H:hall(.13,1.63,.18,[.8,-.5,-.1],{ax:[1,0,.3]}),HR:hall(.14,.60,.30,[1,.1,-.6],{g:'platt',ax:[1,0,0],fri:[-.1,-.2,1]}),F:{m:[.10,.085,-.40],a:'vrist',v:152,k:[0,-1,.35]},FR:fot(.13,.37,6)},M:{H:{m:[.25,1.33,.25]}},B:{b:-3,sk:[-6,-6],H:{m:[.29,1.04,.12],ax:[.4,0,1],ar:[.3,-1,-.5]}}},
'Latsdrag smalt grepp':av('Latsdrag',{r:['torn:.62:2.35','trissa:.12:2.22','latsits','vgrepp','lina'],mitt:[0,0,0],grepp:2,m:'Ry|Bi',A:{st:null,H:{m:[.055,1.715,.09],ax:[0,.2,1],vand:-1,ar:[.7,-.5,.4]}},M:{st:null,H:{m:[.055,1.42,.16]}},B:{st:null,p:-18,H:{m:[.055,1.12,.17],ar:[.4,-1,-.4]}}}),
'Latsdrag underhandsgrepp':av('Latsdrag',{m:'Ry,Bi|',A:{st:[1.74,.09,.19],H:{vand:-1,ar:[.3,-.3,1]}},M:{st:[1.42,.14,.19]},B:{st:[1.13,.14,.19],H:{ar:[.25,-1,-.2]}}}),
'Kelso shrugs':{r:['framdyna:50:.845:.118','hantlar'],hang:1,m:'Ry|',t:b(1,.6,1.2,.4),k:130,el:.28,A:{h:[0,.78,-.20],p:50,b:0,n:-14,sk:[0,20],H:hall(.24,.44,.24,[.3,.2,-1],{ax:N,vand:-1,g:'hantel'}),F:{m:[.12,.0145,-.50],a:'ta',v:24,gir:6}},B:{sk:[4,-22],H:{m:[.24,.49,.17]}}},
'Skivstångsshrugs':av('Shrugs',{r:['stang:2'],m:'Ry|',k:142,A:{H:{m:null,ax:null,vand:1,g:'stang',ar:[.3,.1,-1]},st:[.70,.12,.27]},B:{H:{m:null},st:[.76,.12,.27]}}),
'Enarms kabelrodd':av('Sittande rodd',{r:['torn:1.25:2.1','trissa:1.0:.66','roddsits','handtag:1','lina'],o:{tornZ:1.25},lin:[{fr:[0,.66,1.0],till:'v'}],lina:null,vand:null,grepp:null,m:'Ry|Bi,Ax',k:62,A:{vr:-14,H:{m:[.12,.76,.70],ax:[.2,1,0]},HR:hall(.21,.545,.36,[1,.1,-.6],{g:'platt',ax:[1,0,0],fri:[-.1,-.1,1]})},B:{vr:12,H:{m:[.20,.70,.13]},HR:hall(.21,.545,.27,[1,.1,-.6],{g:'platt',ax:[1,0,0],fri:[-.1,-.1,1]})}}),
'Gorillarodd':{r:['kb:2'],m:'Ry|Bi,Ax',t:b(1,.3,1.1,.3),k:42,el:.2,A:{h:[0,.62,-.30],p:70,b:0,n:-16,H:hall(.16,.255,.20,[.3,.2,-1],{ax:N,vand:-1}),HR:hall(.16,.255,.20,[.3,.2,-1],{ax:N,vand:-1}),F:fot(.30,-.06,24,{k:[.5,0,1]})},B:{gir:-4,sk:[-2,-10],H:{m:[.27,.60,.12],ar:[.35,.5,-1]}}},
'Renegaderodd':av('Armhävningar',{r:['golvdyna:-.1:2.1','hantlar'],m:'Ry,Ma|Bi,Ax',t:b(1,.3,1.1,.4),k:48,A:{h:[0,.425,-.05],p:70,H:hall(.19,.075,.46,[.3,.25,-1],{ax:N,vand:-1,g:'hantel',fri:[.62,-.78,0]}),HR:hall(.19,.075,.46,[.3,.25,-1],{ax:N,vand:-1,g:'hantel',fri:[.62,-.78,0]}),F:{m:[.20,.0145,-.81]}},B:{h:[0,.425,-.05],p:70,H:{m:[.24,.46,.17],ar:[.3,.6,-1]}}}),
'Skulderbladsdrag i stång':av('Pullups',{M:null,m:'Ry|',t:b(1,.6,1.2,.4),A:{sk:[14,0]},B:{h:[0,1.062,-.03],p:-7,b:-4,sk:[-14,-6],H:{ar:[.7,-.2,.45]},F:{m:[.06,.32,-.20]}}}),
'Häng i stång':av('Hängande benlyft',{m:'Un|Ry',t:b(2,.1,2,.1),k:28,A:{F:{hv:2}},B:{h:[0,.968,0],p:0,b:0,n:0,br:1.5,F:{hv:4,v:35}}}),
'Marklyft med trapbar':{hang:1,r:['trapbar'],m:'Sä,Fl|Bl,Ry',t:b(1.6,.35,1.4,.35),k:58,A:{h:[0,.857,0],p:1,b:0,n:0,H:{ar:[.15,0,-1],ax:N,vand:-1},st:[.70,.0,.30],F:fot(.12,-.063,10,{k:[.12,0,1]})},M:{h:[0,.71,-.17],p:28,n:-10,st:[.45,.0,.30]},B:{h:[0,.535,-.25],p:44,n:-18,st:[.23,.0,.30]}},
'Raka marklyft':av('Rumänska marklyft',{m:'Bl|Sä,Ry',A:{F:fot(.10,-.063,6)},M:{h:[0,.852,-.14],p:42,st:[.52,.10,.225]},B:{h:[0,.835,-.24],p:88,n:-20,st:[.235,.07,.225]}}),
'Höftsträckning med kabel':{r:['torn:-1.05:2.2','trissa:-.72:.34','lina'],o:{tornZ:-1.05,linor:[{},{m:'amber'},{m:'amber'}]},lina:[.36,-.72],rep:.30,m:'Sä|Bl',t:b(1.7,.25,1.2,.5),k:64,A:{h:[0,.846,.02],p:0,b:0,n:0,H:hall(.07,.845,.19,[1,0,-.3],{ax:[0,.5,.85],vand:-1}),F:fot(.21,-.03,16,{k:[.3,0,1]})},M:{h:[0,.82,-.10],p:32,n:-8,H:{m:[.07,.70,.15]}},B:{h:[0,.77,-.22],p:64,n:-16,H:{m:[.07,.53,.07]}}},
'Omvända rygglyft':{r:['pall:.94:.34:.36:.72'],m:'Sä,Bl|Ry',t:b(1.3,.35,1.7,.3),k:70,A:{h:[0,1.045,-.02],p:90,b:0,n:-6,H:hall(.21,.90,.52,[.9,.2,-.4],{ax:[0,0,1],vand:-1}),F:{hv:14,x:.09,v:20}},B:{F:{hv:-84,x:.09,v:50}}},
'Superman':{r:['golvdyna:.1:2.3'],m:'Ry|Sä,Bl',t:b(1.2,.8,1.4,.4),k:68,A:{h:[0,.135,0],p:91,b:0,n:-8,H:hall(.17,.05,1.05,[1,.3,0],{g:'platt',ax:[-1,0,0],fri:N,vand:-1}),F:{m:[.09,.085,-.785],a:'vrist',v:160,k:[0,-1,0]}},B:{p:88,b:-20,n:-14,H:{m:[.19,.34,1.0]},F:{m:[.11,.25,-.77],v:150}}},
'Fågelhunden':{r:['golvdyna:.05:2.2'],m:'Ma|Ry,Sä',t:b(1.6,.8,1.5,.3),k:66,A:{h:[0,.495,0],p:82,b:0,n:-10,H:hall(.17,.012,.55,[.4,.2,-1],{g:'platt',fri:N}),HR:hall(.17,.012,.55,[.4,.2,-1],{g:'platt',fri:N}),F:{m:[.10,.085,-.41],a:'vrist',v:152,k:[0,-1,.35]},FR:{m:[.10,.085,-.41],a:'vrist',v:152,k:[0,-1,.35]}},M:{H:{m:[.21,.20,1.0],ar:[.5,-1,0]},FR:{m:[.10,.30,-.66]}},B:{H:{m:[.18,.64,1.15],ar:[.5,-1,0]},FR:{m:[.09,.50,-.775],v:110}}},
// ---- biceps
'Hantelcurl':av('Hammercurl',{m:'Bi|',A:{H:{m:[.24,.80,.155],ax:[1,0,0]}},M:{H:{ax:[1,0,0]}},B:{H:{ax:[1,0,0]}}}),
'Bayesian curl':{r:['torn:-1.0:2.35','trissa:-.67:.36','handtag:1:1','lina'],o:{tornZ:-1.0},lin:[{fr:[0,.33,-.67],till:'v'}],m:'Bi|',t:b(1.3,.25,1.9,.3),k:58,A:{h:[0,.836,.06],p:7,b:-4,n:0,sk:[0,-6],H:hall(.24,.92,-.27,[.12,.4,-1],{ax:[1,0,0],vand:-1}),HR:hall(.24,.80,.10,[.12,-.1,-1],{ax:N,vand:-1,g:'los'}),F:fot(.10,.16,6),FR:{m:[.10,.0145,-.18],a:'ta',v:26,gir:6}},M:{H:{m:[.25,.92,.22],ar:[.12,-.3,-1]}},B:{H:{m:[.25,1.28,.17],ar:[.12,-1,-.7]}}},
'Spidercurl':{r:['framdyna:50:.845:.118','hantlar'],m:'Bi|',t:b(1.3,.35,1.8,.3),k:58,el:.2,A:{h:[0,.78,-.20],p:50,b:0,n:-10,sk:[0,8],H:hall(.23,.545,.26,[.12,.1,-1],{ax:[1,0,0],vand:-1,g:'hantel'}),F:{m:[.12,.0145,-.50],a:'ta',v:24,gir:6}},M:{H:{m:[.23,.80,.55],ar:[.12,-.8,-.6]}},B:{H:{m:[.23,1.08,.46],ar:[.12,-1,.1]}}},
'Koncentrationscurl':{r:['pall:.45:-.12:.44:.34','hantlar:1'],m:'Bi|',t:b(1.3,.35,1.8,.3),k:24,el:.18,A:{h:[0,.53,-.14],p:40,b:12,n:0,gir:4,H:hall(.16,.33,.33,[.6,-.1,-.5],{ax:[1,0,.4],vand:-1,g:'hantel'}),HR:hall(.27,.575,.26,[1,.5,-.5],{g:'platt',ax:[1,0,0],fri:[-.2,-.2,1]}),F:fot(.33,.26,26,{k:[.7,.5,1]})},M:{H:{m:[.09,.54,.49]}},B:{H:{m:[.05,.83,.40],ar:[.6,-1,-.1]}}},
'Drag curl':av('Bicepscurl',{r:['stang:1'],m:'Bi|',A:{st:[.79,.115,.22]},M:{st:[.98,.165,.22],H:{ar:[.12,0,-1]}},B:{sk:[0,-8],st:[1.17,.175,.22],H:{ar:[.12,-.2,-1]}}}),
'Zottmancurl':av('Hammercurl',{M:null,m:'Bi,Un|',runt:1,t:b(1.2,.4,2,.4),A:{H:{m:[.24,.80,.155],ax:[1,0,0]}},L:[{H:{ax:[1,0,0]}},{H:{m:[.245,1.055,.325],ax:[1,0,0],ar:[.12,-.5,-1]}},{H:{m:[.245,1.335,.22],ax:[1,0,0],ar:[.12,-1,-.6]}},{H:{m:[.245,1.335,.22],ax:[-.1,.7,-.7],ar:[.12,-1,-.6]}},{H:{m:[.245,1.30,.25],ax:[-1,0,0],ar:[.12,-1,-.6]}},{H:{m:[.245,1.055,.325],ax:[-1,0,0],ar:[.12,-.5,-1]}},{H:{ax:[-1,0,0]}},{H:{ax:[0,.2,1]}}],B:{}}),
'Kabelcurl i axelhöjd':av('Kabelflyes',{r:['torn:.05:2.1:1.12','torn:.05:2.1:-1.12','handtag:2:1','lina'],lin:[{fr:[.95,1.58,.05],till:'v'},{fr:[-.95,1.58,.05],till:'h'}],bag:null,m:'Bi|',t:b(1.2,.35,1.8,.3),k:18,A:{p:0,h:[0,.855,.0],sk:[0,0],H:{m:[.72,1.44,.04],ax:N,vand:1,ar:[.1,-1,-.1]},F:fot(.14,-.063,10),FR:fot(.14,-.063,10)},M:{H:{m:[.62,1.66,.06]}},B:{sk:[0,0],H:{m:[.335,1.67,.05],ax:N,ar:[.5,-1,-.1]}}}),
'Hammercurl tvärs över':av('Hammercurl',{m:'Bi,Un|',A:{HR:hall(.245,.785,.03,[.12,-.1,-1],{ax:N,vand:-1,g:'hantel'})},M:{H:{m:[.14,1.03,.33],ax:[-.4,1,.1],ar:[.3,-.5,-1]}},B:{H:{m:[.02,1.30,.27],ax:[-.7,.6,-.4],ar:[.4,-1,-.5]}}}),
'Hammercurl med rep':av('Kabelcurl',{r:['torn:.95:2.2','trissa:.68:.16','lina'],o:{tornZ:.95,linor:[{},{m:'amber'},{m:'amber'}]},rep:.34,vinkla:null,m:'Bi,Un|',A:{st:null,H:{m:[.17,.80,.15],ax:[.1,.5,1],vand:-1}},M:{st:null,H:{m:[.16,1.05,.33],ax:[.1,1,.2]}},B:{st:null,H:{m:[.17,1.32,.24],ax:[.1,.6,-.7]}}}),
// ---- underarmar och grepp
'Omvänd curl':av('Bicepscurl',{m:'Un|Bi',A:{H:{vand:1}},M:{st:[1.045,.335,.20]},B:{st:[1.32,.25,.20]}}),
'Handledscurl':{r:['pall:.45:-.16:.44:.34','stang:1'],m:'Un|',t:b(1,.4,1.3,.3),k:52,el:.2,A:{h:[0,.535,-.19],p:38,b:8,n:4,st:[.545,.475,.15],H:{ar:[.3,-.5,-1],vand:-1,u:42},F:fot(.15,.20,6,{k:[.06,1,.6]})},B:{st:[.655,.44,.15],H:{u:-38}}},
'Omvänd handledscurl':{r:['pall:.45:-.16:.44:.34','stang:1'],m:'Un|',t:b(1,.4,1.3,.3),k:52,el:.2,A:{h:[0,.535,-.19],p:38,b:8,n:4,st:[.535,.455,.15],H:{ar:[.3,-.5,-1],vand:1,u:40},F:fot(.15,.20,6,{k:[.06,1,.6]})},B:{st:[.665,.455,.15],H:{u:-30}}},
'Farmers walk':{r:['hantlar'],hang:1,runt:1,gang:.85,m:'Un,Ry|Ma,Va',t:b(.6,0,.6,0),k:42,A:GA[0],L:GA,B:{}},
'Resväskegång':{r:['hantlar:1'],hang:1,runt:1,gang:.85,m:'Ma,Un|Ry',t:b(.6,0,.6,0),k:36,A:GA[0],L:GA.map(p=>({...p,HR:hall(.27,.80,.03,[.12,-.1,-1],{ax:N,vand:-1,g:'los'})})),B:{}},
// ---- ben och säte
'Knäböj utan vikt':av('Goblet squat',{r:[],mitt:null,m:'Fl,Sä|',t:b(1.6,.2,1.2,.4),A:{H:hall(.14,1.24,.36,[.8,-1,0],{g:'los',ax:[1,0,0],vand:1})},M:{H:{m:[.14,1.14,.50],ar:[.8,-1,0]}},B:{H:{m:[.14,.93,.50],ar:[.8,-1,0]}}}),
'Knäböj i Smith':av('Knäböj',{r:['smith:.02','stang:2'],m:'Fl,Sä|',k:48,A:{F:fot(.17,.06,16,{k:[.25,0,1]})},M:{h:[0,.66,-.08],p:20,n:-10},B:{h:[0,.425,-.11],p:26,n:-12,b:-3}}),
'Landmineknäböj':{r:['tbar:1.82'],tz:1.82,m:'Fl,Sä|',t:b(1.8,.2,1.3,.4),k:66,el:.12,A:{h:[0,.846,0],p:2,b:0,n:0,st:[1.20,.345,.026],H:{ar:[.7,-1,-.1],vand:-1,g:'samman'},F:fot(.19,-.03,22,{k:[.40,0,1]})},M:{h:[0,.65,-.12],p:12,n:-4,st:[1.02,.25,.026]},B:{h:[0,.42,-.17],p:17,n:-8,st:[.80,.13,.026],H:{ar:[.3,-1,0]}}},
'Sumoknäböj med hantel':av('Goblet squat',{hang:1,mitt:[0,-.094,0],m:'Sä,In|Fl',k:20,A:{h:[0,.80,0],p:4,H:hall(.067,.71,.17,[.5,.1,-1],{ax:N,vand:-1,g:'hang',fri:[0,-1,0]}),F:fot(.34,-.06,38,{k:[.8,0,.9]})},M:{h:[0,.66,-.09],p:14,n:-6,H:{m:[.067,.55,.15]}},B:{h:[0,.49,-.14],p:18,n:-8,H:{m:[.067,.36,.13],ar:[.5,.1,-1]}}}),
'Jägarvila':{r:['vagg:-.17'],m:'Fl|Sä',t:b(2,.1,2,.1),k:58,A:{h:[0,.47,.02],p:-2,b:0,n:2,H:hall(.15,.56,.30,[1,.2,-.5],{g:'platt',ax:[1,0,0],fri:[-.05,-.1,1]}),F:fot(.12,.40,6,{k:[.1,.4,1]})},B:{br:1.2}},
'Sissy squat':{r:[],m:'Fl|',t:b(1.8,.2,1.4,.4),k:72,A:{h:[0,.90,0],p:0,b:0,n:0,H:{pa:['rygg3',[-.07,1.31,.135],[.5,-1,.1]],ar:[.7,-.35,.78],g:'platt'},HR:{pa:['rygg3',[-.07,1.245,.18],[.5,-1,.1]],ar:[.7,-.35,.78],g:'platt'},F:{m:[.10,.0145,.08],a:'ta',v:28,gir:4,k:[0,-.1,1]}},B:{h:[0,.60,.13],p:-36,n:16,H:{ar:[.7,.18,.84]},HR:{ar:[.7,.18,.84]},F:{v:58}}},
'Omvänd nordic':{r:['golvdyna:-.2:1.4'],m:'Fl|',t:b(2,.2,1.6,.4),k:72,A:{h:[0,.475,.0],p:0,b:0,n:0,H:{pa:['rygg3',[-.07,1.31,.135],[.5,-1,.1]],ar:[.7,-.35,.78],g:'platt'},HR:{pa:['rygg3',[-.07,1.245,.18],[.5,-1,.1]],ar:[.7,-.35,.78],g:'platt'},F:{m:[.10,.090,-.41],a:'vrist',v:152,k:[0,-.4,1]}},M:{h:[0,.448,-.157],p:-23,n:11,H:{ar:[.7,-.02,.85]},HR:{ar:[.7,-.02,.85]}},B:{h:[0,.374,-.275],p:-46,n:22,H:{ar:[.7,.32,.79]},HR:{ar:[.7,.32,.79]}}},
'Bakåtutfall':{hang:1,r:['hantlar'],m:'Fl,Sä|Bl',t:b(1.6,.2,1.4,.4),k:60,A:{h:[0,.852,.08],p:3,b:0,n:0,H:hall(.235,.735,.08,[.1,0,-1],{ax:N,vand:-1,g:'hantel'}),F:fot(.09,.02,5),FR:{m:[.09,.0145,.16],a:'ta',v:0,gir:5}},M:{h:[0,.74,-.06],p:8,H:{m:[.235,.62,-.06]},FR:{m:[.09,.10,-.28],v:22}},B:{h:[0,.475,-.23],p:10,H:{m:[.235,.355,-.20]},FR:{m:[.09,.0145,-.58],v:58,k:[.02,-.35,1]}}},
'Gående utfall':{r:['hantlar'],hang:1,runt:1,gang:.68,m:'Fl,Sä|Bl',t:b(1.4,0,1.4,0),k:60,A:{h:[0,.47,0],p:6,b:0,n:0,H:hall(.25,.35,.0,[.1,0,-1],{ax:N,vand:-1,g:'hantel'}),F:{m:[.09,.0742,.38],a:'vrist',v:0,k:[.03,0,1]},FR:{m:[.09,.175,-.50],a:'vrist',v:62,k:[.02,-.35,1]}},
  L:[{},{h:[0,.835,0],p:3,H:{m:[.25,.70,0]},F:{m:[.09,.0742,-.06]},FR:{m:[.09,.26,-.02],v:20,k:[.03,0,1]}},{F:{m:[.09,.175,-.50],v:62,k:[.02,-.35,1]},FR:{m:[.09,.0742,.38],v:0,k:[.03,0,1]}},{h:[0,.835,0],p:3,H:{m:[.25,.70,0]},F:{m:[.09,.26,-.02],v:20},FR:{m:[.09,.0742,-.06],v:0,k:[.03,0,1]}}],B:{}},
'Splitböj':{hang:1,r:['hantlar'],m:'Fl,Sä|Bl',t:b(1.7,.2,1.3,.4),k:60,A:{h:[0,.79,-.03],p:4,b:0,n:0,H:hall(.235,.67,-.03,[.1,0,-1],{ax:N,vand:-1,g:'hantel'}),F:fot(.09,.26,5),FR:{m:[.09,.0145,-.385],a:'ta',v:34,k:[.02,-.1,1]}},B:{h:[0,.475,-.04],p:7,H:{m:[.235,.355,-.03]},FR:{v:56,k:[.02,-.35,1]}}},
'Sidoutfall':{r:[],m:'Fl,Sä|In',t:b(1.7,.25,1.4,.3),k:14,el:.14,A:{h:[0,.745,0],p:6,b:0,n:0,H:hall(.05,1.18,.27,[1,-.7,0],{g:'los',ax:[0,1,0],vand:-1}),HR:hall(.05,1.18,.27,[1,-.7,0],{g:'los',ax:[0,1,0],vand:-1}),F:fot(.45,-.06,14,{k:[.4,0,1]}),FR:fot(.45,-.06,14,{k:[.4,0,1]})},B:{h:[.30,.45,-.20],p:32,n:-12,H:{m:[.35,.83,.40]},HR:hall(-.25,.83,.40,[1,-.7,0],{g:'los',ax:[0,1,0],vand:-1}),F:{k:[.7,0,1]}}},
'Enbensknäböj':{r:[],m:'Fl,Sä|',t:b(2,.25,1.7,.4),k:58,A:{h:[0,.85,0],p:3,b:0,n:0,H:hall(.12,1.28,.45,[.8,-1,0],{g:'los'}),F:fot(.06,-.03,6),FR:{m:[.10,.16,.22],a:'vrist',v:-6,k:[0,.2,1]}},M:{h:[0,.62,-.13],p:26,n:-8,H:{m:[.12,1.10,.55],ar:[.8,-1,0]},FR:{m:[.10,.25,.52],v:-10}},B:{h:[0,.36,-.15],p:36,n:-14,b:4,H:{m:[.12,.80,.62],ar:[.8,-1,0]},FR:{m:[.10,.30,.60],v:-14}}},
'Sittande lårcurl':av('Benspark',{drag:[0,1,0],r:['benspark:1'],m:'Bl|',t:b(1.2,.35,1.9,.3),k:66,A:{F:{vi:76,v:-10}},B:{F:{vi:-14,v:-6}}}),
'Nordic hamstring':{r:['golvdyna:.1:2.0','rulle:.182:-.42'],m:'Bl|Sä',t:b(2.4,.2,1.6,.5),k:70,A:{h:[0,.475,0],p:0,b:0,n:0,H:{pa:['rygg3',[.17,1.24,.27],[1,0,0]],ar:[.6,-1,-.2],g:'platt'},F:{m:[.10,.085,-.41],a:'vrist',v:152,k:[0,-.4,1]}},M:{h:[0,.430,.185],p:27},B:{h:[0,.306,.325],p:54,n:-10}},
'Lårcurl på boll':{r:['golvdyna:-.25:1.9','boll:.27'],m:'Bl|Sä',t:b(1.4,.35,1.7,.3),k:72,A:{h:[0,.30,-.02],p:-113,b:8,n:14,H:hall(.30,.032,.02,[.8,.1,-.3],{g:'platt',fri:N}),F:{m:[.09,.545,.70],a:'hal',v:-62,k:[0,1,.1]},boll:[0,.27,.68],bv:0},B:{h:[0,.40,-.06],p:-122,b:14,F:{m:[.09,.55,.36],v:-14,k:[0,1,.1]},boll:[0,.27,.37],bv:-1.2}},
'Rumänska marklyft med hantlar':av('Rumänska marklyft',{r:['hantlar'],m:'Bl|Sä,Ry',k:118,A:{st:null,H:hall(.19,.755,.17,[.35,0,-1],{g:'hantel'})},M:{st:null,H:{m:[.19,.57,.19]}},B:{st:null,H:{m:[.19,.37,.21]}}}),
'Enbens rumänska marklyft':{hang:1,r:['hantlar'],m:'Bl|Sä,Ry',t:b(2,.25,1.6,.4),k:122,A:{h:[0,.852,0],p:3,b:0,n:0,H:hall(.20,.75,.15,[.3,0,-1],{g:'hantel'}),F:fot(.05,-.05,4),FR:{m:[.09,.15,-.10],a:'vrist',v:30,k:[0,-.1,1]}},M:{h:[0,.845,-.06],p:42,n:-10,H:{m:[.20,.56,.24]},FR:{m:[.09,.37,-.60],v:70}},B:{h:[0,.815,-.10],p:80,n:-20,H:{m:[.20,.36,.30]},FR:{m:[.09,.72,-.86],v:100}}},
'Enbens höftlyft':av('Höftlyft',{r:['bank:0:.40'],m:'Sä|Bl',A:{st:null,H:hall(.42,.40,-.50,[.6,.6,-.3],{g:'platt',ax:[1,0,0],fri:[.2,0,1]}),F:fot(.10,.385,4,{k:[.1,1,.35]}),FR:{m:[.10,.42,.34],a:'vrist',v:-10,k:[.05,1,.2]}},B:{st:null,FR:{m:[.10,.62,.40]}}}),
'Enbens glute bridge':av('Glute bridge',{m:'Sä|Bl',A:{FR:{m:[.09,.42,.68],a:'vrist',v:-70,gir:0,k:[0,1,.2]}},B:{FR:{m:[.09,.67,.625],v:-62}}}),
'Åsnespark':av('Fågelhunden',{m:'Sä|Bl',t:b(1.2,.4,1.4,.25),k:70,A:{HR:null,FR:{sm:1,v:60}},M:{H:{m:[.17,.012,.55],ar:[.4,.2,-1]},FR:{m:[.10,.42,-.48],v:25}},B:{b:0,H:{m:[.17,.012,.55],ar:[.4,.2,-1]},FR:{m:[.10,.87,-.32],v:0,k:[0,-.4,-1]}}}),
'Höftlyft åt sidan på knä':av('Fågelhunden',{m:'Sä|',M:null,t:b(1.1,.4,1.3,.25),k:150,el:.25,A:{HR:null},B:{H:{m:[.17,.012,.55],ar:[.4,.2,-1]},FR:{m:[.44,.40,-.36],v:120,k:[1,.1,.2]}}}),
'Höftadduktion i maskin':av('Höftabduktion maskin',{r:['maskinsits:.425:9:1.0','abduktor:1'],m:'In|',t:b(1.3,.35,1.7,.25),A:{F:{ab:40}},B:{F:{ab:9}}}),
'Knälyft i kabel':{r:['torn:-1.05:2.2','trissa:-.72:.16','rem','lina'],o:{tornZ:-1.05},lin:[{fr:[.04,.16,-.72],till:'rem'}],m:'Fl,Ma|',t:b(1,.35,1.4,.25),k:66,A:{h:[0,.85,.02],p:3,b:0,n:0,H:HOFT,HR:HOFT,F:{m:[.09,.13,-.20],a:'vrist',v:16,k:[0,.1,1]},FR:fot(.08,-.03,6)},B:{p:0,F:{m:[.09,.50,.34],v:-4,k:[0,.4,1]}}},
'Vadpress i benpress':av('Benpress',{m:'Va|',t:b(.9,.5,1.4,.4),A:{h:[0,.40,-.0],F:{m:[.13,1.055,.495],a:'ta',v:-150,k:[.05,1,-.3]}},B:{h:[0,.40,0],F:{m:[.13,1.108,.548],a:'ta',v:-112,k:[.05,1,-.3]}}}),
'Enbens vadpress':av('Vadpress',{m:'Va|',A:{FR:{m:[.09,.42,-.32],a:'vrist',v:80,k:[0,-.2,1]}},B:{FR:{m:[.09,.535,-.245],a:'vrist',v:80,k:[0,-.2,1]}}}),
'Tålyft mot vägg':{r:['vagg:-.30'],m:'Sk|',t:b(.9,.5,1.1,.3),k:62,A:{h:[0,.843,-.12],p:-1,b:0,n:0,H:hall(.27,.80,-.06,[.15,-.1,-1],{ax:N,vand:-1,g:'los'}),F:{m:[.10,.03,.04],a:'hal',v:0,gir:4}},B:{F:{v:-26}}},
// ---- bål
'Crunch':{r:['golvdyna:-.05:2.2'],m:'Ma|',t:b(1.3,.4,1.6,.3),k:64,A:{h:[0,.112,0],p:-91,b:2,n:3,H:{pa:['rygg3',[-.07,1.31,.135],[.5,-1,.1]],ar:[.7,.78,.35],g:'platt'},HR:{pa:['rygg3',[-.07,1.245,.18],[.5,-1,.1]],ar:[.7,.78,.35],g:'platt'},F:fot(.12,.44,6,{k:[.04,1,.1]})},B:{b:44,n:14,H:{ar:[.7,.41,.75]},HR:{ar:[.7,.41,.75]}}},
'Situps':av('Crunch',{m:'Ma|Fl',t:b(1.4,.3,1.9,.3),k:66,B:{p:-22,b:24,n:4,H:{ar:[.7,-.35,.78]},HR:{ar:[.7,-.35,.78]}}}),
'Liggande benlyft':{r:['golvdyna:-.05:2.3'],m:'Ma|Fl',t:b(1.5,.2,2,.3),k:66,A:{h:[0,.115,0],p:-90,b:2,n:4,H:hall(.26,.038,.02,[.8,.1,-.3],{g:'platt',fri:N}),F:{hv:94,x:.06,v:25}},B:{F:{hv:172,v:10}}},
'Omvänd crunch':{r:['golvdyna:-.05:2.2'],m:'Ma|',t:b(1.3,.35,1.7,.3),k:66,A:{h:[0,.112,0],p:-91,b:2,n:4,H:hall(.28,.032,.02,[.8,.1,-.3],{g:'platt',fri:N}),F:{m:[.09,.53,.385],a:'vrist',sm:1,v:0,k:[0,1,-.3]}},B:{h:[0,.23,-.07],p:-119,b:36,F:{m:[.09,.80,.02],k:[0,.6,-1]}}},
'Cykelcrunch':{r:['golvdyna:.05:2.3'],m:'Ma|Fl',t:b(1,.2,1,.2),k:56,el:.2,A:{h:[0,.112,0],p:-91,b:36,n:8,vr:34,H:{pa:['huvud',[.125,1.60,.0]],ar:[1,.3,-.2],g:'los'},HR:{pa:['huvud',[.125,1.60,.0]],ar:[1,-.3,-.2],g:'los'},F:{m:[.09,.24,.755],a:'vrist',v:25,k:[0,1,0]},FR:{m:[.09,.46,.30],a:'vrist',v:20,k:[0,1,-.1]}},M:{vr:0,F:{m:[.09,.36,.56]},FR:{m:[.09,.36,.56]}},B:{vr:-34,H:{ar:[1,-.3,-.2]},HR:{ar:[1,.3,-.2]},F:{m:[.09,.46,.30],v:20},FR:{m:[.09,.24,.755],v:25}}},
'Fällkniven':{r:['golvdyna:-.05:2.4'],m:'Ma|Fl',t:b(1.2,.25,1.7,.3),k:68,A:{h:[0,.115,0],p:-90,b:2,n:2,H:hall(.17,.18,-1.08,[1,-.1,.3],{ax:[1,0,0],fri:[0,.05,-1],g:'los'}),F:{hv:94,x:.06,v:25}},M:{p:-72,b:10,H:{m:[.17,.72,-.72],fri:[0,1,0]},F:{hv:112}},B:{p:-52,b:22,n:8,H:{m:[.16,.70,.06],fri:[0,.5,1]},F:{hv:138,v:20}}},
'Båten':{r:['golvdyna:-.05:2.4'],m:'Ma|Fl',t:b(2,.1,2,.1),k:66,A:{h:[0,.112,0],p:-91,b:24,n:10,H:hall(.15,.40,-1.02,[1,-.1,.3],{ax:[1,0,0],fri:[0,.35,-1],g:'los'}),F:{hv:102,x:.05,v:30}},B:{br:1.3,F:{hv:103.5}}},
'Hängande knälyft':av('Hängande benlyft',{m:'Ma|Fl',t:b(1.2,.25,1.7,.25),B:{h:[0,1.0,-.04],p:-18,b:28,n:4,F:{hv:null,m:[.07,.70,.26],a:'vrist',v:-5,k:[0,.4,1]}},M:{F:{hv:null,m:[.07,.42,.10],a:'vrist',v:8,k:[0,.4,1]}},A:{F:{hv:null,m:[.07,.215,.02],a:'vrist',v:30,k:[0,.2,1]}}}),
'Knäindrag på boll':{r:['golvdyna:.0:2.0','boll:.27'],m:'Ma|Ax,Fl',t:b(1.3,.3,1.6,.3),k:66,A:{h:[0,.578,-.02],p:89,b:0,n:-10,H:hall(.20,.012,.50,[.4,.2,-1],{g:'platt',fri:N}),F:{m:[.09,.597,-.78],a:'vrist',v:158,k:[0,-1,0]},boll:[0,.27,-.62],bv:0},B:{h:[0,.72,-.02],p:102,b:10,F:{m:[.09,.595,-.36],v:150,k:[0,-.6,1]},boll:[0,.27,-.26],bv:1.33}},
'Bergsklättrare':av('Armhävningar',{M:null,rak:null,runt:1,m:'Ma|Fl,Ax',t:b(.7,0,.7,0),k:64,A:{h:[0,.455,-.05],p:77,n:-10,F:BI,FR:BS},L:[{F:BI,FR:BS},{F:BM,FR:BM},{F:BS,FR:BI},{F:BM,FR:BM}],B:{}}),
'Vedhuggaren':{r:['torn:.18:2.2:1.15','staende','lina'],lin:[{fr:[.98,2.02,.18],till:'mitt'}],mitt:[0,0,0],syns:[[1.35,2.1,.2],[1.35,.1,.2]],m:'Ma|Ax',t:b(1.2,.3,1.6,.3),k:-22,el:.2,A:{h:[.05,.83,0],p:2,b:0,n:0,vr:-28,H:hall(.23,1.5025,.42,[.8,-.8,0],{ax:UPP,vand:-1}),HR:hall(-.23,1.4175,.42,[.8,-1,0],{ax:UPP,vand:-1}),F:fot(.24,-.03,12)},M:{vr:0,H:{m:[.03,1.2425,.52]},HR:{m:[-.03,1.1575,.52]}},B:{h:[-.05,.78,-.04],p:14,vr:28,H:{m:[-.08,.9425,.37]},HR:{m:[.08,.8575,.37]}}},
'Sidoböj med hantel':{r:['hantlar:1'],m:'Ma|',t:b(1.4,.2,1.4,.3),k:12,A:{h:[0,.838,0],roll:-15,p:0,b:0,n:0,H:hall(.40,.76,.02,[.3,-.1,-1],{ax:N,vand:-1,g:'hantel'}),HR:hall(-.05,1.58,-.03,[1,.3,-.2],{g:'los',ax:N,fri:[-1,.3,0]}),F:fot(.14,-.063,10)},B:{roll:10,H:{m:[.20,.835,.03]},HR:{m:[.27,1.59,-.03]}}},
// ---- helkropp, kettlebell och hopp
'Kettlebellsving':{r:['kb:1:.10'],mitt:[0,0,0],m:'Sä,Bl|Ry',t:b(.7,.12,.8,.12),k:64,A:{h:[0,.74,-.26],p:58,b:0,n:-16,H:hall(.046,.53,-.03,[1,0,-.3],{ax:[1,0,0],vand:1}),F:fot(.21,-.03,14,{k:[.3,0,1]})},M:{h:[0,.83,-.09],p:20,n:-6,H:{m:[.046,.80,.27]}},B:{h:[0,.852,.01],p:-3,n:0,H:{m:[.046,1.24,.555]}}},
'Kettlebellpress':{r:['kb:1'],m:'Ax|Tr,Ma',t:b(1.3,.3,1.7,.3),k:36,A:{h:[0,.855,0],p:0,b:0,n:0,H:hall(.17,1.355,.185,[.5,-1,.1],{ax:[1,0,-.5],vand:1}),HR:HOFT,F:fot(.14,-.063,10),kb:-140},M:{H:{m:[.30,1.62,.10],ar:[1,-.4,.2]}},B:{H:{m:[.20,2.05,-.02],ar:[.8,-.2,.6]},kb:-110}},
'Thruster med hantlar':{r:['hantlar'],runt:1,m:'Fl,Ax|Sä,Tr',t:b(1.9,.2,1.7,.2),k:44,A:{h:[0,.832,0],p:0,b:0,n:0,H:hall(.22,1.41,.17,[.6,-1,.35],{ax:[1,0,-.25],g:'hantel'}),F:fot(.17,-.03,18,{k:[.35,0,1]})},L:[{},{h:[0,.44,-.17],p:17,n:-6,H:{m:[.22,.98,.18]}},{h:[0,.80,-.01]},{n:-4,H:{m:[.21,1.96,-.02],ar:[.8,-.2,.6]}}],B:{}},
'Z-press':{r:['stang:1'],m:'Ax|Tr,Ma',t:b(1.2,.35,1.6,.25),k:52,A:{h:[0,.112,0],p:0,b:0,n:-6,st:[.655,.145,.26],H:{ar:[.4,-1,.4],u:10},F:{m:[.30,.075,.70],a:'vrist',sm:1,v:0,k:[0,1,.1]}},M:{n:-10,st:[.92,.125,.26],H:{ar:[.7,-.6,.55]}},B:{n:4,st:[1.325,-.03,.26],H:{ar:[.65,-.2,.75]}}},
'Frivändning':{r:['stang:2'],m:'Sä,Bl|Ry,Ax,Fl',t:b(1.5,.5,1.6,.5),k:56,A:{h:[0,.56,-.35],p:57,b:0,n:-22,st:[.232,.065,.25],H:{ar:[.5,0,-1]},F:fot(.13,-.063,10,{k:[.2,0,1]})},L:[{},{h:[0,.80,-.23],p:36,n:-8,st:[.665,.125,.25]},{h:[0,.862,.02],p:-3,n:0,sk:[8,0],st:[.86,.12,.26],H:{ar:[.9,.4,-.4]}},{h:[0,.70,-.10],p:8,n:0,sk:[0,0],st:[1.17,.20,.26],H:{ar:[1,-.2,.3]}},{h:[0,.70,-.12],p:8,n:0,st:[1.225,.185,.26],H:{ar:[.4,-.7,.9],u:10}},{h:[0,.858,0],p:0,n:0,st:[1.395,.145,.26],H:{ar:[.4,-.8,.7],u:10}}],B:{h:[0,.858,0],p:0,n:0,st:[1.395,.145,.26],H:{ar:[.4,-.8,.7],u:10}}},
'Upphopp':{r:[],m:'Fl,Sä,Va|',t:b(.6,.05,.75,.4),k:56,A:{h:[0,.53,-.17],p:36,b:0,n:-12,H:hall(.25,.66,-.30,[.4,.6,-1],{g:'los',ax:[1,0,0]}),F:{m:[.12,.0145,.079],a:'ta',v:0,gir:8,k:[.2,0,1]}},M:{h:[0,.925,.02],p:4,n:0,H:{m:[.27,1.04,.28],ar:[.5,-.4,-1]},F:{v:44}},B:{h:[0,1.12,.02],p:0,n:-4,H:{m:[.26,1.62,.44],ar:[.7,-1,0]},F:{m:[.12,.21,.06],v:48}}},
'Jumping jacks':{r:[],m:'Va|Ax,Sä',t:b(.45,.08,.45,.08),k:18,A:{h:[0,.862,0],p:0,b:0,n:0,H:hall(.27,.81,.02,[.3,-.1,-1],{g:'los',ax:N}),F:{m:[.09,.0145,.079],a:'ta',v:8,gir:8,k:[.1,0,1]}},M:{h:[0,.875,0],H:{m:[.74,1.42,.02],ar:[.1,-.2,-1]},F:{m:[.22,.04,.079],v:26}},B:{h:[0,.80,0],H:{m:[.20,1.95,.02],ar:[1,-.1,-.3]},F:{m:[.36,.0145,.079],v:10,k:[.4,0,1]}}},
'Burpees':{r:['golvdyna:-.1:2.1'],runt:1,m:'Fl,Br|Ma,Tr,Va',t:b(1.9,.1,1.9,.1),k:62,A:{h:[0,.850,-.02],p:2,b:0,n:0,H:hall(.25,.87,.06,[.4,-.1,-1],{g:'platt',ax:[-1,0,0],fri:N}),F:{m:[.12,.0145,.05],a:'ta',v:2,gir:6,k:[.2,0,1]}},
  L:[{},{h:[0,.56,-.20],p:42,n:-10,H:{m:[.22,.46,.34]},F:{v:10}},{h:[0,.47,-.055],p:78,n:-10,H:{m:[.18,.062,.45]},F:{v:24}},{h:[0,.540,-.06],p:87,n:-10,H:{m:[.18,.022,.45]},F:{m:[.11,.115,-.42],v:62,k:[.05,-.1,1]}},{h:[0,.41,-.05],p:73.5,n:-8,H:{m:[.18,.022,.45]},F:{m:[.10,.0145,-.80],v:68,k:[.05,-.6,.6]}},{h:[0,.540,-.06],p:87,n:-10,H:{m:[.18,.022,.45]},F:{m:[.11,.115,-.42],v:62,k:[.05,-.1,1]}},{h:[0,.47,-.055],p:78,n:-10,H:{m:[.18,.062,.45]},F:{v:24}},{h:[0,.62,-.16],p:34,n:-6,H:{m:[.23,.72,.40]},F:{v:12}},{h:[0,1.03,0],p:0,n:-4,H:{m:[.25,1.88,.10],ar:[.8,-.4,.2],fri:[0,1,.2]},F:{m:[.12,.16,.05],v:44}}],B:{}},
'Bollslam':{r:['boll:.125'],m:'Ry,Ma|Ax,Sä',t:b(1.1,.35,.6,.35),k:52,A:{h:[0,.70,-.27],p:52,b:6,n:-8,H:hall(.15,.47,.36,[1,.1,-.3],{g:'platt',ax:[0,1,.2],fri:[-.2,-1,.3]}),F:fot(.18,-.03,14,{k:[.3,0,1]}),boll:[0,.128,.42]},M:{h:[0,.80,-.12],p:24,b:0,n:-4,H:{m:[.145,1.0,.54],fri:[-.2,.2,1]},boll:[0,1.0,.58]},B:{h:[0,.858,.03],p:-6,n:-6,H:{m:[.145,1.90,.06],ar:[1,-.2,.6],fri:[-.2,1,-.2]},boll:[0,1.94,.06]}},
'Björngång':{r:[],runt:1,gang:.24,m:'Ma,Ax|Fl',t:b(.7,0,.7,0),k:60,A:{h:[0,.48,-.02],p:81,b:0,n:-12,H:hall(.17,.012,.57,[.4,.2,-1],{g:'platt',fri:N}),HR:hall(.17,.012,.41,[.4,.2,-1],{g:'platt',fri:N}),F:{m:[.11,.18,-.46],a:'vrist',v:62,k:[0,-.4,1]},FR:{m:[.11,.18,-.30],a:'vrist',v:62,k:[0,-.4,1]}},
  L:[{},{H:{m:[.17,.012,.50]},HR:{m:[.17,.07,.50]},F:{m:[.11,.24,-.38]},FR:{m:[.11,.18,-.38]}},{H:{m:[.17,.012,.41]},HR:{m:[.17,.012,.57]},F:{m:[.11,.18,-.30]},FR:{m:[.11,.18,-.46]}},{H:{m:[.17,.07,.50]},HR:{m:[.17,.012,.50]},F:{m:[.11,.18,-.38]},FR:{m:[.11,.24,-.38]}}],B:{}},
// ---- nacke och höft
'Nackböj liggande':{r:['golvdyna:-.05:2.2'],m:'Na|',t:b(1.4,.5,1.7,.3),k:122,el:.24,A:{h:[0,.112,0],p:-91,b:2,n:-2,H:hall(.17,.245,-.10,[1,.2,-.2],{g:'platt',ax:[1,0,0],fri:[-1,0,.4]}),F:fot(.12,.44,6,{k:[.04,1,.1]})},B:{n:36}},
'Nacklyft på mage':{r:['golvdyna:.1:2.3'],m:'Na|',t:b(1.4,.5,1.7,.3),k:48,el:.3,A:{h:[0,.135,0],p:91,b:-4,n:16,H:hall(.30,.03,.42,[1,.3,-.3],{g:'platt',fri:N}),F:{m:[.09,.085,-.785],a:'vrist',v:160,k:[0,-1,0]}},B:{n:-24}},
'Sidosteg med band':{r:['lina'],m:'Sä|',t:b(.9,.2,.9,.2),k:160,lin:BAND,A:{h:[0,.73,-.10],p:26,b:0,n:-8,H:hall(.05,1.06,.40,[1,-.7,0],{g:'los',ax:[0,1,0],vand:-1}),HR:hall(.05,1.06,.40,[1,-.7,0],{g:'los',ax:[0,1,0],vand:-1}),F:fot(.12,-.063,4),FR:fot(.12,-.063,4)},B:{h:[.13,.72,-.10],H:{m:[.18,1.05,.40]},HR:{m:[-.08,1.05,.40]},F:{m:[.38,.0181,-.063]}}},
// ---- januari 2027: vanliga gymövningar som saknades
'Bänkpress i Smith':av('Bänkpress',{r:['bank:0:.43','smith:-.42','stang:2'],m:'Br|Tr,Ax',A:{st:[1.10,-.42,.40]},B:{st:[.722,-.42,.40]}}),
'Nedåtlutande bänkpress':av('Bänkpress',{r:['nedbank:.68','stall:-.98:1.05:.90','stang:2'],m:'Br|Tr,Ax',k:58,A:{h:[0,.68,0],p:-105,b:-6,n:4,st:[1.07,-.47,.40],F:{m:[.10,.42,.54],a:'vrist',v:20,gir:4,k:[.05,1,.3]}},B:{st:[.742,-.375,.40]}}),
'Lutande bröstpress i maskin':av('Bröstpress maskin',{r:['maskinsits:.50:28:.72','arm:1.64:-.47:.75:.50'],m:'Br|Ax,Tr',k:46,drag:[0,-.6,-.8],spak:{f:'st',p:[1.64,-.47],L:.75},A:{h:[0,.62,-.05],p:-30,n:10,st:[1.05,0,.38],H:{ar:[.8,-.8,-.3]},F:fot(.20,.36,12)},M:{st:[1.20,.14,.37]},B:{st:[1.335,.195,.34],H:{ar:[.9,-.5,.1]}}}),
'Assisterade dips':av('Dips',{r:['dipsracke:1.12','kudde:-.62'],m:'Tr,Br|Ax',k:58,A:{h:[0,1.262,-.04],p:6,F:{m:[.07,.875,-.40],a:'vrist',v:80,k:[0,-1,.2]}},B:{h:[0,1.03,-.07],p:18,F:{m:[.07,.64,-.42]}}}),
'Assisterade chins':av('Chins',{r:['racke:2.2','kudde:-.72'],m:'Ry|Bi',k:118,A:{F:{m:[.07,.60,-.40],a:'vrist',v:80,k:[0,-1,.2]}},M:{F:{m:[.07,.90,-.44]}},B:{F:{m:[.07,1.19,-.48]}}}),
'Enarms latsdrag':av('Latsdrag',{r:['torn:.62:2.35','trissa:.12:2.22:.06','latsits','handtag:1','lina'],o:{tornZ:.62},lin:[{fr:[.06,2.19,.12],till:'v'}],lina:null,m:'Ry|Bi',k:128,syns:[[0,2.2,.12]],A:{st:null,H:hall(.10,1.68,.10,[.8,-.5,-.1],{ax:[1,0,.3]}),HR:hall(.15,.665,.10,[1,.1,-.6],{g:'platt',ax:[1,0,0],fri:[-.1,-.1,1]})},M:{st:null,H:{m:[.17,1.40,.14]}},B:{st:null,p:-12,sk:[-6,-6],H:{m:[.20,1.13,.07],ax:[.4,0,1],ar:[.3,-1,-.5]}}}),
'Kabelrodd brett grepp':av('Sittande rodd',{r:['torn:1.25:2.1','trissa:1.0:.66','roddsits','latstang','lina'],vand:null,grepp:null,vinkla:1,m:'Ry|Ax,Bi',k:-58,A:{st:[.76,.70,.36],H:{m:null,ax:null,vand:1,ar:[.7,-.3,-.4]}},B:{st:[.86,.20,.36],H:{m:null,ar:[.8,-.25,-.9]}}}),
'Framåtlutad hantelrodd':av('Skivstångsrodd',{r:['hantlar'],m:'Ry|Bi,Ax',A:{st:null,H:hall(.20,.515,.14,[.3,.2,-1],{ax:N,vand:-1,g:'hantel'})},B:{st:null,H:{m:[.26,.79,-.02],ar:[.35,.45,-1]}}}),
'T-bar rodd med bröststöd':av('Hantelrodd med bröststöd',{r:['framdyna:50:.845:.118','arm:.72:1.06:.84:.52'],m:'Ry|Bi,Ax',k:128,spak:{f:'st',p:[.72,1.06],L:.84},A:{st:[.56,.24,.37],H:hall(.37,.56,.24,[.6,.1,-.8],{ax:[1,0,0],vand:1,g:'stang'})},B:{st:[.90,.24,.37],H:{m:[.37,.90,.24],ar:[.7,.4,-1]}}}),
'Upphöjda marklyft':av('Marklyft',{r:['klossar:.245','stang:2'],m:'Ry,Sä|Bl,Fl',k:128,M:{h:[0,.83,-.12],p:22,n:-4,st:[.60,.10,.235]},B:{h:[0,.765,-.235],p:43,n:-12,st:[.472,.065,.235]}}),
'Skivstångscurl':av('Bicepscurl',{r:['stang:1'],m:'Bi|',A:{st:[.79,.125,.22]},M:{st:[1.055,.33,.22]},B:{st:[1.345,.235,.22]}}),
'Preacher curl med hantel':av('Preacher curl',{r:['scottbank','hantlar:1'],m:'Bi|',A:{st:null,H:{m:[.17,.575,.39],ax:[1,0,0],g:'hantel'},HR:hall(.20,.72,.19,[.5,-.9,-.4],{g:'platt',ax:[1,0,0],fri:[-.3,-.6,.6]})},M:{st:null,H:{m:[.17,.86,.47]}},B:{st:null,H:{m:[.17,1.10,.23]}}}),
'Curlmaskin':av('Preacher curl',{r:['scottbank','curlspak:.79:.15:.31'],m:'Bi|',spak:{f:'st',p:[.79,.15],L:.31},A:{st:[.61,.40,.16]},M:{st:[.84,.49,.16]},B:{st:[1.09,.27,.16]}}),
'Hammercurl på lutande bänk':av('Hantelcurl lutande',{m:'Bi,Un|',A:{H:{ax:N}},M:{H:{ax:[0,1,.3]}},B:{H:{ax:[0,.6,-.8]}}}),
'Dipsmaskin':av('Bröstpress maskin',{drag:[0,1,0],r:['maskinsits:.50:4:1.25','arm:.70:-.66:.72:.44'],m:'Tr|Br,Ax',k:58,spak:{f:'st',p:[.70,-.66],L:.72},A:{h:[0,.62,-.03],p:4,b:0,n:0,sk:[4,0],st:[.84,.04,.33],H:{ar:[.35,.25,-1]},F:fot(.19,.34,12)},M:{st:[.72,.06,.33]},B:{sk:[-6,0],st:[.585,.05,.33],H:{ar:[.5,0,-1]}}}),
'Enarms pushdown':av('Triceps pushdown',{r:['torn:.95:2.35','trissa:.42:2.2','handtag:1','lina'],o:{tornZ:.95},lin:[{fr:[0,2.17,.42],till:'v'}],lina:null,m:'Tr|',syns:[[0,2.2,.42]],A:{st:null,H:{m:[.15,1.20,.345]},HR:HOFT},M:{st:null,H:{m:[.16,.98,.365]}},B:{st:null,H:{m:[.19,.76,.175]}}}),
'Fransk press med stång':av('Militärpress',{r:['ezstang'],m:'Tr|',t:b(1.8,.3,1.2,.3),k:64,A:{h:[0,.858,0],p:0,b:0,n:6,st:[2.085,-.02,.13],H:{ar:[.35,.1,1],u:0}},M:{p:0,n:6,st:[1.90,-.27,.13],H:{ar:[.35,.3,1]}},B:{p:0,b:0,n:6,st:[1.61,-.30,.13],H:{ar:[.35,.7,1]}}}),
'Framåtlyft i kabel':av('Framåtlyft',{r:['torn:-1.0:2.0','trissa:-.67:.16','kortstang','lina'],o:{tornZ:-1.0,linor:[{}]},lina:[.17,-.62],vinkla:1,m:'Ax|Br',k:60,A:{H:{m:null,ax:null,vand:1,g:'stang',ar:[.5,-.2,-1]},st:[.80,.16,.17],F:fot(.16,-.063,10)},B:{H:{m:null},st:[1.40,.60,.17]}}),
'Y-lyft i kabel':av('Omvända kabelflyes',{r:['torn:1.05:2.1:.34','torn:1.05:2.1:-.34','handtag','lina'],lin:[{fr:[.34,.18,.98],till:'v'},{fr:[-.34,.18,.98],till:'h'}],m:'Ax,Ry|',ax:[.3,1,.6],k:150,syns:[[.5,2.1,1.0],[-.5,2.1,1.0]],A:{p:4,sk:[0,8],H:{m:[.20,.92,.42],ax:[1,0,0],ar:[.8,-.6,-.4],vand:1}},M:{H:{m:[.36,1.42,.52],ar:[.9,-.4,-.3]}},B:{p:-2,sk:[10,-8],H:{m:[.44,1.86,.18],ax:[1,-.3,0],ar:[1,-.2,-.5]}}}),
'Omvända flyes på lutande bänk':av('Y-lyft på bänk',{m:'Ax|Ry',ax:[0,.35,1],k:118,A:{H:{m:[.12,.52,.24],ar:[1,.2,-.4]}},M:{H:{m:[.55,.80,.34],ax:[0,-.3,1]}},B:{sk:[0,-14],H:{m:[.74,1.15,.20],ax:[0,-.6,.8],ar:[.3,.4,-1]}}}),
'Sidolyft i maskin':{r:['maskinsits:.50:3:1.0','lyftarm:1.115:-.05'],m:'Ax|',ax:[.3,1,.3],t:b(1.2,.3,1.7,.25),k:24,el:.2,A:{h:[0,.62,-.05],p:-3,b:0,n:0,H:hall(.27,.86,.22,[.5,-1,-.6],{g:'los',ax:N,fri:[-.1,0,1]}),F:fot(.19,.34,12)},M:{H:{m:[.43,.97,.22],ar:[1,-.7,-.6]}},B:{H:{m:[.50,1.12,.22],ar:[1,-.05,-.6]}}},
'Axelpress i Smith':av('Hantelpress axlar',{r:['bank:78:.45','smith:.02','stang:2'],m:'Ax|Tr',ax:[1,.8,.2],k:40,A:{H:{m:null,ax:null,g:'stang',ar:[.7,-1,.25]},st:[1.20,.02,.36]},M:{H:{m:null},st:[1.45,.02,.36]},B:{H:{m:null,ar:[.9,-.3,.6]},st:[1.72,.02,.36]}}),
'Kabelshrugs':av('Shrugs',{r:['torn:.72:2.1','trissa:.44:.16','kortstang','lina'],o:{tornZ:.72,linor:[{}]},lina:[.17,.40],vinkla:1,m:'Ry|',A:{H:{m:null,ax:null,vand:1,g:'stang',ar:[.3,.1,-1]},st:[.72,.14,.20]},B:{H:{m:null},st:[.78,.14,.20]}}),
// ben och säte
'Knäböj med hantlar':av('Goblet squat',{hang:1,mitt:null,r:['hantlar'],m:'Fl,Sä|',k:56,A:{H:hall(.25,.735,0,[.15,0,-1],{ax:N,vand:-1,g:'hantel',fri:null}),F:fot(.15,-.06,14,{k:[.22,0,1]})},M:{h:[0,.66,-.12],p:22,n:-8,H:{m:[.25,.52,.04]}},B:{h:[0,.45,-.18],p:33,n:-14,H:{m:[.25,.30,.05],ar:[.2,.2,-1]}}}),
'Knäböj med upphöjda hälar':av('Goblet squat',{r:['kloss:.055:-.075:.16','hantlar:1'],m:'Fl|Sä',k:62,A:{h:[0,.885,.0],F:{m:[.10,.073,-.07],v:16,gir:8,k:[.14,0,1]},H:{m:[.058,1.32,.245]}},M:{h:[0,.68,-.06],p:9,H:{m:[.058,1.11,.29]}},B:{h:[0,.43,-.095],p:12,H:{m:[.058,.87,.30]}}}),
'Boxböj':av('Knäböj',{r:['stall:-.72:1.75:1.33','stang:2','pall:.40:-.27:.46:.34'],m:'Sä,Fl|Ry,Bl',t:b(1.9,.5,1.3,.4),k:62,A:{F:fot(.19,.05,20,{k:[.34,0,1]})},M:{h:[0,.68,-.17],p:32},B:{h:[0,.525,-.24],p:38,n:-18}}),
'Bältesböj':{r:['balteplatta:.16','lina'],m:'Fl,Sä|',t:b(1.9,.2,1.3,.3),k:52,lin:[{fr:[0,.10,.05],till:{ben:'backen',a:[0,.935,.15]}}],A:{h:[0,1.005,-.01],p:3,b:0,n:0,H:hall(.20,1.28,.52,[.6,-1,-.2]),F:{m:[.20,.184,-.07],gir:18,k:[.34,0,1]}},M:{h:[0,.82,-.10],p:10,n:-4},B:{h:[0,.58,-.13],p:12,n:-6}},
'Pendelknäböj':{r:['pendel:1.10:-.81:.553:-.558'],pendel:[1.10,-.81,.553,-.558],m:'Fl|Sä',t:b(1.9,.2,1.3,.3),k:60,A:{h:[0,.88,-.3],p:-36,b:0,n:16,H:{pa:['rygg3',[.27,1.29,.15],[0,-1,0]],ar:[.8,-.6,-.4]},F:{m:[.14,.222,.10],a:'vrist',v:-18,gir:10,k:[.22,.5,1]}},B:{p:5,n:0}},
'Enbens benpress':av('Benpress',{m:'Fl|Sä',k:64,A:{F:{m:[.11,.40+.588,.588]},FR:{m:[.17,.0181,.34],a:'hal',gir:8,v:0,k:[.1,1,.2]}},B:{F:{m:[.11,.40+.345,.345]},FR:{m:[.17,.0181,.34]}}}),
'Splitböj med främre foten högt':av('Splitböj',{r:['kloss:.12:.30:.36','hantlar'],m:'Fl,Sä|Bl',A:{h:[0,.79,-.03],F:{m:[.09,.139,.26]},H:{m:[.235,.67,-.03]}},B:{h:[0,.47,-.02],p:6}}),
'Korsutfall':av('Bakåtutfall',{m:'Sä,Fl|In',k:22,A:{F:{k:[.10,0,1]}},M:{h:[.02,.74,-.02],FR:{m:[-.10,.09,-.20],v:26}},B:{h:[.03,.50,-.13],p:14,H:{m:[.25,.38,-.08]},FR:{m:[-.26,.0145,-.46],v:56,k:[-.35,-.3,1]}}}),
'Stående lårcurl i kabel':{r:['torn:1.0:2.1:-.16','trissa:.70:.16:-.16','stod:1.16:.60','rem','lina'],o:{tornZ:1.0},lin:[{fr:[-.16,.16,.70],till:'rem'}],m:'Bl|',t:b(1.1,.35,1.7,.25),k:68,A:{h:[0,.85,-.01],p:12,b:0,n:-4,H:hall(.17,1.16,.60,[.6,-.8,-.2]),F:{m:[.11,.115,.02],a:'vrist',v:4,k:[0,.1,1]},FR:fot(.09,-.075,6)},M:{F:{m:[.11,.26,-.30],v:45,k:[0,-.3,1]}},B:{F:{m:[.11,.52,-.36],v:92,k:[0,-1,.25]}}},
'Rumänska marklyft i Smith':av('Rumänska marklyft',{r:['smith:.12:1','stang:2'],m:'Bl|Sä,Ry',A:{st:[.755,.12,.235],F:fot(.10,-.045,6)},M:{st:[.57,.12,.235]},B:{st:[.34,.12,.235]}}),
'Höftlyft i Smith':av('Höftlyft',{r:['bank:0:.40','smith:.125','stang:2'],m:'Sä|Bl',k:112}),
'Höftabduktion i kabel':{r:['torn:.16:2.0:-1.15','rem','lina'],lin:[{fr:[-.98,.16,.16],till:'rem'}],m:'Sä|',t:b(1.2,.35,1.6,.25),k:158,syns:[[-1.3,1.9,0]],A:{h:[0,.85,0],p:3,b:0,n:0,H:HOFT,F:{m:[.03,.10,.10],a:'vrist',v:0,k:[0,.1,1]},FR:fot(.05,-.09,6)},B:{h:[-.02,.85,0],roll:-3,F:{m:[.47,.19,.06],gir:4,k:[.3,.1,1]}}},
'Musslan':{r:['golvdyna:.05:1.0:2.0'],m:'Sä|',t:b(1.3,.5,1.6,.25),k:24,el:.42,A:{h:[0,.224,0],roll:88,p:22,b:6,n:6,H:hall(-.34,.035,.34,[.5,.8,-.2],{g:'platt',ax:[1,0,0],fri:[.1,0,1]}),HR:hall(.98,.045,.10,[.3,-.3,1],{ax:N,vand:-1,fri:[1,0,0],g:'platt'}),F:{m:[.33,.172,-.17],a:'vrist',sm:1,v:0,k:[0,0,1]},FR:{m:[-.33,.092,-.17],a:'vrist',sm:1,v:0,k:[0,0,1]}},B:{F:{k:[.1,1.1,.75]}}},
'Vadpress i Smith':av('Vadpress',{r:['kloss:.12:.20','smith:-.11','stang:2'],m:'Va|',A:{st:'rygg',H:hall(.36,0,0,[.35,-1,-.45],{u:-8})},B:{}}),
'Copenhagen-planka':{r:['golvdyna:.08:.75:1.9','knaplatta:.68:.45'],m:'In,Ma|',t:b(2,.1,2,.1),k:16,el:.2,A:{h:[0,.44,0],roll:86,p:0,b:0,n:0,H:hall(-.47,1.24,.0,[-1,0,-.4],{fri:[0,1,0],ax:[1,0,0],g:'los'}),HR:hall(.50,.075,.30,[0,-1,-.12],{ax:[0,-1,0],fri:N}),F:{m:[.765,.515,0],a:'vrist',sm:1,v:0,k:N},FR:{m:[-.52,.15,.30],a:'vrist',sm:1,v:0,k:[.1,0,1]}},B:{h:[0,.45,0],br:1}},
// mage
'Crunch i maskin':{r:['maskinsits:.50:2:.95','crunchspak:.84:-.08'],m:'Ma|',t:b(1.4,.4,1.8,.3),k:60,spak:{f:'st',p:[.84,-.08],L:.64},A:{h:[0,.62,-.03],p:-2,b:-2,n:0,st:[1.46,.10,.22],H:{ar:[.7,-1,.1]},F:fot(.19,.34,12)},M:{b:22,n:6,st:[1.36,.29,.22]},B:{p:4,b:48,n:14,st:[1.15,.48,.22],H:{ar:[.8,-1,.1]}}},
'Situps på lutande bänk':av('Situps',{r:['nedbank:.68'],k:64,m:'Ma|Fl',A:{h:[0,.66,0],p:-105,b:2,n:6,H:{ar:[.7,.84,.15]},HR:{ar:[.7,.84,.15]},F:{m:[.10,.40,.54],a:'vrist',v:20,gir:4,k:[.05,1,.3]}},B:{p:-32,b:26,n:4,H:{ar:[.7,-.21,.83]},HR:{ar:[.7,-.21,.83]}}}),
'Skålen':{r:['golvdyna:-.05:2.4'],m:'Ma|Fl',t:b(2,.1,2,.1),k:66,A:{h:[0,.108,0],p:-90,b:18,n:12,H:hall(.16,.50,-1.16,[1,.1,.2],{ax:[1,0,0],fri:[0,.3,-1],g:'los'}),F:{hv:106,x:.05,v:55}},B:{br:1.3,F:{hv:107.5}}},
'Saxsparkar':{r:['golvdyna:-.05:2.3'],m:'Ma|Fl',runt:1,t:b(.6,0,.6,0),k:66,A:{h:[0,.112,0],p:-91,b:10,n:12,H:hall(.26,.038,.02,[.8,.1,-.3],{g:'platt',fri:N}),F:SL,FR:SH},L:[{F:SL,FR:SH},{F:SM,FR:SM},{F:SH,FR:SL},{F:SM,FR:SM}],B:{}},
'Axeltouch i planka':{rak:2,r:['golvdyna:-.1:2.1'],m:'Ma|Ax,Br',t:b(.8,.35,.8,.35),k:46,A:{h:[0,.402,-.05],p:72,b:0,n:-8,H:hall(.20,.012,.455,[.5,.25,-.8],{g:'platt',ax:[1,0,0],fri:N}),HR:hall(.20,.012,.455,[.5,.25,-.8],{g:'platt',fri:N}),F:{m:[.20,.0145,-.81],a:'ta',v:64,k:[.05,-1,.3]}},M:{H:{m:[.16,.22,.50],ar:[1,0,-.6],fri:[-.5,0,1],ax:[.7,-.3,.6]}},B:{h:[-.03,.402,-.05],H:{m:[-.13,.50,.50],ar:[1,-.5,.1],fri:[-1,.1,-.1],ax:[0,-.4,1]}}},
'Knälyft i ställning':{r:['knastall:1.20'],m:'Ma|Fl',t:b(1.3,.3,1.8,.3),k:60,A:{h:[0,.965,-.03],p:0,b:0,n:0,sk:[6,0],H:hall(.265,1.225,.245,[.2,-.5,-1],{ax:UPP,vand:-1}),F:{m:[.07,.20,-.01],a:'vrist',v:30,k:[0,.2,1]}},M:{F:{m:[.07,.44,.14],v:12,k:[0,.4,1]}},B:{p:-12,b:20,n:4,F:{m:[.07,.68,.32],v:0,k:[0,.5,1]}}},
'Bålrotation i kabel':av('Vedhuggaren',{r:['torn:.18:2.1:1.15','staende','lina'],lin:[{fr:[.98,1.22,.18],till:'mitt'}],m:'Ma|',A:{h:[.02,.84,0],p:2,vr:-28,H:{m:[.10,1.27,.40]},HR:{m:[-.10,1.185,.40]}},M:{H:{m:[.03,1.27,.54]},HR:{m:[-.03,1.185,.54]}},B:{h:[-.02,.84,0],p:2,H:{m:[-.14,1.27,.43]},HR:{m:[.14,1.185,.43]}}}),
'Vindrutetorkare':{r:['golvdyna:-.05:2.0:1.5'],m:'Ma|Fl',t:b(1.6,.15,1.6,.15),runt:1,k:58,el:.34,A:{h:[0,.118,0],p:-91,b:2,n:3,vr:0,H:hall(.66,.035,-.48,[.2,.2,1],{g:'platt',ax:N,fri:[1,0,0]}),F:{m:[.05,.86,.06],a:'vrist',v:-70,k:[0,.3,1]}},L:[0,1,0,-1].map(s=>({gir:s*10,F:{m:[.05+s*.42,s?.60:.86,.06]},FR:{m:[.05-s*.42,s?.60:.86,.06],a:'vrist',v:-70,k:[0,.3,1]}})),B:{}}
};
// av() slås upp här, så att en ny övning kan bygga på en annan ny
const los=({bas,o})=>{const r=slag(OV[bas]||UT[bas],o);for(const k in r)if(r[k]===null)delete r[k];r.m=o.m;return r};
for(const n in ny){const o=ny[n].bas?los(ny[n]):ny[n],[p,i]=o.m.split('|').map(x=>x?x.split(',').map(k=>KOD[k]):[]);o.m=Object.fromEntries([...p.map(g=>[g,1]),...i.map(g=>[g,.5])]);UT[n]=o}
return UT};

}catch(e){console.warn("kropp3d: 45-fler.js",e)}
try{
/* ===== Övningarna: SPKROPP.ovning(el,{niva,rm,id}) -> {visa(namn),takt(0..1.5),paus(bool),vy(grader),stang()}, SPKROPP.ovningar = [namn,...] =====
   En övning = redskap, muskler och två eller tre poser (start, genom, slut). Poserna förklaras i 30-figur.js. Meter och grader, figuren tittar mot +z, vänster är +x.
   Pose-genvägar: st [y,z,g] stångens läge och halva greppbredden, 'rygg'/'hoft' = stången vilar på kroppen, F.vi = smalbenets vinkel runt knäet (0 = rakt ner), H.pa = handen följer en punkt på ett ben. */
(()=>{
const K=window.SPKROPP,b=(...t)=>t; // t: sekunder ner, vila, upp, vila
const fot=(x,z,gir=10,o={})=>({m:[x,0.0181,z],gir,...o}),hall=(x,y,z,ar,o={})=>({m:[x,y,z],ar,...o}),N=[0,0,1];
const FAST={rygg:['rygg3',[0,1.418,-.128]],fram:['rygg3',[0,1.405,.088]],hoft:['backen',[0,.885,.142]]}; // här vilar stången
const OV={
'Bänkpress':{r:['bank:0:.43','stall:-.86:1.12:.98','stang:2'],m:{Bröst:1,Triceps:.5,Axlar:.5},t:b(1.7,.25,1.1,.35),k:52,
  A:{h:[0,.565,0],p:-90,b:-10,n:4,sk:[-6,-6],st:[1.105,-.505,.40],H:{ar:[.9,-.6,.25],u:14},F:fot(.25,.36,14)},B:{st:[.722,-.345,.40],H:{ar:[.62,-.75,.45],u:14}}},
'Hantelpress lutande':{r:['bank:30:.45','hantlar'],m:{Bröst:1,Axlar:.5,Triceps:.5},t:b(1.8,.25,1.2,.3),k:48,
  A:{h:[0,.557,-.115],p:-60,b:-6,n:12,sk:[-4,-4],H:hall(.19,1.448,-.615,[.9,-.6,.25],{g:'hantel',u:8}),F:fot(.24,.31,14)},M:{H:{m:[.32,1.182,-.535]}},B:{H:{m:[.375,.957,-.46],ar:[.62,-.65,.42]}}},
'Armhävningar':{rak:2,r:['golvdyna:-.1:2.1'],m:{Bröst:1,Triceps:.5,Axlar:.5},t:b(1.5,.15,1,.3),k:62,
  A:{h:[0,.402,-.050],p:72,b:0,n:-8,H:hall(.27,.012,.455,[.55,.25,-.8],{g:'platt',fri:N}),F:{m:[.09,.0145,-.81],a:'ta',v:64,k:[.05,-1,.3]}},B:{h:[0,.215,-.022],p:85.5,H:{ar:[.62,.55,-.6]},F:{v:76}}},
'Dips':{r:['dipsracke:1.12'],m:{Triceps:1,Bröst:.5,Axlar:.5},t:b(1.6,.2,1.1,.3),k:50,
  A:{h:[0,1.262,-.05],p:11,b:4,n:6,sk:[-8,0],H:hall(.27,1.12,.02,[.25,0,-1],{ax:N,vand:-1,fri:[.62,-.78,0]}),F:{m:[.07,.62,-.36],a:'vrist',v:55,k:[.1,-.4,1]}},B:{h:[0,1.02,-.11],p:33,H:{ar:[.3,.1,-1]},F:{m:[.07,.44,-.50]}}},
'Knäböj':{r:['stall:-.62:1.75:1.33','stang:2'],m:{'Framsida lår':1,Säte:1,Rygg:.5},t:b(1.9,.2,1.3,.4),k:52,zb:.02,
  A:{h:[0,.845,-.01],p:5,b:0,n:-3,st:'rygg',H:hall(.36,0,0,[.35,-1,-.45],{u:-8}),F:fot(.17,-.07,20,{k:[.30,0,1]})},M:{h:[0,.66,-.13],p:30,n:-14},B:{h:[0,.425,-.2],p:41,n:-20,b:-3}},
'Benpress':{r:['benpress'],hog:.42,m:{'Framsida lår':1,Säte:.5},t:b(1.9,.2,1.3,.3),k:62,
  A:{h:[0,.40,-.0],p:-50,b:4,n:18,H:hall(.325,.325,0,[.55,.1,-1],{ax:N,vand:-1}),F:{m:[.15,.40+.588,.588],v:-135,k:[.25,.75,-.3]}},B:{F:{m:[.15,.40+.345,.345],k:[.35,.75,-.4]}}},
'Utfall':{hang:1,r:['hantlar'],m:{'Framsida lår':1,Säte:1,'Baksida lår':.5},t:b(1.7,.2,1.5,.4),k:60,
  A:{h:[0,.855,.0],p:3,b:0,H:hall(.235,.735,-.01,[.1,0,-1],{ax:N,vand:-1,g:'hantel'}),F:fot(.09,-.063,5),FR:{m:[.09,.0145,.079],a:'ta',v:0,gir:5}},
  M:{h:[0,.79,.24],p:4,H:{m:[.235,.67,.23]},F:{m:[.09,.115,.36],v:-6},FR:{v:22}},B:{h:[0,.475,.47],p:4,H:{m:[.235,.355,.465]},F:{m:[.09,.0181,.80]},FR:{v:62,k:[.02,-.35,1]}}},
'Bulgarian split squat':{hang:1,r:['bank:0:.43','hantlar'],m:{'Framsida lår':1,Säte:1,'Baksida lår':.5},t:b(1.8,.2,1.3,.35),k:60,tvar:-.655,
  A:{h:[0,.818,.04],p:8,b:0,H:hall(.235,.69,.10,[.1,0,-1],{ax:N,vand:-1,g:'hantel'}),F:fot(.10,.25,5),FR:{m:[.10,.462,-.60],a:'ta',v:158,k:[0,-1,.5]}},B:{h:[0,.475,.0],p:15,H:{m:[.235,.365,.10]},FR:{v:166,k:[.05,-1,.35]}}},
'Benspark':{r:['benspark'],m:{'Framsida lår':1},t:b(1.8,.15,1.1,.5),k:60,
  A:{h:[0,.615,0],p:-10,b:3,n:6,H:hall(.27,.555,.05,[.3,.1,-1],{ax:N,vand:-1}),F:{vi:4,x:.10,v:-6}},B:{F:{vi:82,v:-14}}},
'Marklyft':{hang:1,r:['stang:2'],m:{'Baksida lår':1,Säte:1,Rygg:.5,'Framsida lår':.5},t:b(1.6,.35,1.4,.35),k:58,
  A:{h:[0,.80,-.215],p:34,b:0,n:-6,H:{ar:[.35,0,-1]},st:[.53,.115,.235],F:fot(.12,-.063,8,{k:[.14,0,1]})},
  S:{h:[0,.857,.01],p:0,n:0,st:[.755,.125,.235]},B:{h:[0,.575,-.355],p:56,b:0,n:-22,st:[.228,.065,.235]}},
'Rumänska marklyft':{hang:1,r:['stang:2'],m:{'Baksida lår':1,Säte:.5,Rygg:.5},t:b(2.1,.2,1.4,.3),k:118,
  A:{h:[0,.857,.01],p:0,b:0,n:0,H:{ar:[.35,0,-1]},st:[.755,.125,.225],F:fot(.10,-.063,6)},M:{h:[0,.845,-.15],p:36,n:-10,st:[.57,.105,.225]},B:{h:[0,.80,-.285],p:72,b:0,n:-20,st:[.33,.075,.225]}},
'Lårcurl':{r:['larcurl'],m:{'Baksida lår':1},t:b(1.9,.15,1.1,.35),k:62,
  A:{h:[0,.665,0],p:90,b:-6,n:-14,H:hall(.22,.38,.74,[.8,-.2,.2],{ax:N,vand:-1}),F:{vi:-82,x:.10,v:20,bak:1}},B:{F:{vi:-196,v:6}}},
'Höftlyft':{r:['bank:0:.40','stang:2'],m:{Säte:1,'Baksida lår':.5},t:b(1.5,.15,1.1,.7),k:108,tvar:-.585,
  A:{h:[0,.232,-.03],p:-63,b:6,n:26,st:'hoft',H:hall(.36,0,0,[.8,-.3,-.4],{u:10}),F:fot(.17,.385,12,{k:[.18,1,.35]})},B:{h:[0,.452,.035],p:-91,b:-2,n:34}},
'Vadpress':{rak:1,r:['kloss:.12:.20','vadstall'],m:{Vader:1},t:b(1.5,.6,.9,.6),k:62,
  A:{h:[0,.931,.0],p:3,b:0,n:0,H:{pa:['rygg3',[.27,1.29,.15],[0,-1,0]],ar:[.6,-1,-.4]},F:{m:[.09,.1345,.112],a:'ta',v:-24,gir:4}},B:{h:[0,1.045,.075],F:{v:46}}},
'Chins':{r:['racke:2.2'],m:{Rygg:1,Biceps:.5},t:b(1.8,.35,1.2,.2),k:142,
  A:{h:[0,.975,.0],p:-2,b:0,n:-4,sk:[9,0],H:hall(.19,2.2,0,[.35,-.2,1],{vand:-1}),F:{m:[.06,.235,-.17],a:'vrist',v:45,k:[.05,-.2,1]}},M:{h:[0,1.27,-.09],p:-12,F:{m:[.06,.53,-.23]}},B:{h:[0,1.555,-.15],p:-15,b:-8,n:-8,sk:[-6,-5],H:{ar:[.35,-.75,.35]},F:{m:[.06,.815,-.29]}}},
'Latsdrag':{r:['torn:.62:2.35','trissa:.12:2.22','latsits','latstang','lina'],o:{tornZ:.62,linor:[{}]},m:{Rygg:1,Biceps:.5},t:b(1.8,.3,1.2,.3),k:125,lina:[2.2,.12],
  A:{h:[0,.585,-.0],p:-8,b:0,n:-6,sk:[8,0],st:[1.727,.09,.40],H:{ar:[.6,-.5,.35]},F:fot(.14,.22,8)},M:{p:-14,st:[1.42,.12,.40]},B:{p:-20,b:-6,n:-4,sk:[-8,-6],st:[1.155,.095,.40],H:{ar:[.55,-1,-.25]}}},
'Skivstångsrodd':{r:['stang:2'],m:{Rygg:1,Biceps:.5,Axlar:.5},t:b(1.5,.25,1,.25),k:56,
  A:{h:[0,.775,-.235],p:47,b:0,n:-14,sk:[2,6],st:[.512,.13,.27],H:{ar:[.3,.2,-1]},F:fot(.13,-.063,10,{k:[.12,0,1]})},B:{st:[.735,.02,.27],sk:[-3,-10],H:{ar:[.4,.35,-1]}}},
'Sittande rodd':{r:['torn:1.25:2.1','trissa:1.0:.66','roddsits','lina'],o:{tornZ:1.25,linor:[{}]},m:{Rygg:1,Biceps:.5,Axlar:.5},t:b(1.7,.3,1.1,.25),k:-62,lina:[.66,1.0],vand:1,grepp:1,
  A:{h:[0,.435,-.02],p:14,b:4,n:-4,sk:[0,12],H:hall(.055,.75,.745,[.35,-.7,-.4],{ax:[0,1,0],vand:-1}),F:{m:[.13,.268,.742],v:-78,k:[.12,1,.1]}},B:{p:-6,b:-3,n:0,sk:[-4,-12],H:{m:[.055,.665,.185],ar:[.35,-.3,-1]}}},
'Hantelrodd':{r:['bank:0:.38:.30','hantlar:1'],m:{Rygg:1,Biceps:.5,Axlar:.5},t:b(1.5,.25,1,.25),k:52,bx:-.10,
  A:{h:[.02,.80,-.02],p:78,b:0,n:-12,sk:[2,6],H:hall(.17,.275,.44,[.2,.4,-1],{ax:N,vand:-1,g:'hantel'}),HR:hall(.15,.392,.52,[.4,0,-1],{g:'platt',fri:N}),F:fot(.20,-.10,6),FR:{m:[.09,.465,-.19],a:'vrist',v:88,k:[0,-.55,1]}},
  B:{gir:-4,sk:[-3,-10],H:{m:[.245,.745,.17],ar:[.22,.55,-1]}}},
'Militärpress':{r:['stang:2'],m:{Axlar:1,Triceps:.5},t:b(1.1,.35,1.6,.25),k:50,el:.3,
  A:{h:[0,.858,.0],p:0,b:-3,n:-6,st:[1.395,.145,.26],H:{ar:[.4,-1,.4],u:10},F:fot(.12,-.063,10)},M:{p:-3,n:-10,st:[1.66,.125,.26],H:{ar:[.7,-.6,.55]}},B:{p:0,b:0,n:4,st:[2.077,-.03,.26],H:{ar:[.65,-.2,.75]}}},
'Hantelpress axlar':{r:['bank:78:.45','hantlar'],m:{Axlar:1,Triceps:.5},t:b(1.2,.3,1.6,.25),k:42,
  A:{h:[0,.575,-.085],p:-12,b:-3,n:4,H:hall(.385,1.235,-.06,[.75,-.75,.35],{g:'hantel',ax:[1,0,-.12]}),F:fot(.20,.38,14)},M:{H:{m:[.33,1.45,-.10]}},B:{H:{m:[.20,1.782,-.185],ar:[.7,-.2,.7]}}},
'Sidolyft':{r:['hantlar'],m:{Axlar:1},t:b(1.8,.25,1.2,.25),k:24,el:.42,
  A:{h:[0,.858,.0],p:4,b:0,n:0,H:{vi:8,ar:[.15,0,-1],ax:N,vand:-1,g:'hantel'},F:fot(.12,-.063,10)},B:{H:{vi:86}}},
'Face pulls':{r:['torn:1.35:2.2','trissa:1.10:1.56','lina'],o:{tornZ:1.35,linor:[{},{m:'amber'},{m:'amber'}]},m:{Axlar:1,Rygg:.5},t:b(1.5,.35,1.1,.25),k:128,lina:[1.56,1.10],rep:.36,
  A:{h:[0,.857,-.02],p:-1,b:0,n:0,sk:[2,10],H:hall(.075,1.50,.615,[.6,-.4,-.3],{ax:[0,-1,0]}),F:fot(.12,-.063,8),FR:fot(.12,-.13,8)},M:{H:{m:[.20,1.56,.32],ax:[.45,-.9,0],ar:[1,-.05,-.3]}},B:{p:-3,sk:[-4,-14],H:{m:[.285,1.635,.115],ax:[1,-.45,0],ar:[1,-.3,-.5]}}},
'Bicepscurl':{r:['ezstang'],m:{Biceps:1},t:b(1.8,.2,1.1,.3),k:48,
  A:{h:[0,.858,.0],p:1,b:0,n:2,H:{ar:[.12,-.1,-1],vand:-1},st:[.79,.125,.20],F:fot(.12,-.063,10)},M:{st:[1.055,.33,.20],H:{ar:[.12,-.5,-1]}},B:{st:[1.345,.235,.20],H:{ar:[.12,-1,-.6]}}},
'Hammercurl':{r:['hantlar'],m:{Biceps:1},t:b(1.8,.2,1.1,.3),k:52,
  A:{h:[0,.858,.0],p:1,b:0,n:2,H:hall(.245,.785,.03,[.12,-.1,-1],{ax:N,vand:-1,g:'hantel'}),F:fot(.12,-.063,10)},M:{H:{m:[.245,1.055,.325],ax:[0,1,.1],ar:[.12,-.5,-1]}},B:{H:{m:[.245,1.345,.215],ax:[0,.55,-.83],ar:[.12,-1,-.6]}}},
'Triceps pushdown':{r:['torn:.95:2.35','trissa:.42:2.2','kortstang','lina'],o:{tornZ:.95,linor:[{}]},m:{Triceps:1},t:b(1.6,.35,1,.3),k:62,lina:[2.17,.42],
  A:{h:[0,.852,-.05],p:12,b:0,n:4,st:[1.20,.345,.16],H:{ar:[.15,-.7,-1]},F:fot(.12,-.063,8)},M:{st:[.98,.365,.16]},B:{st:[.76,.175,.16],H:{ar:[.15,-.2,-1]}}},
'Skullcrushers':{r:['bank:0:.43','ezstang'],m:{Triceps:1},t:b(1.8,.2,1.1,.3),k:56,
  A:{h:[0,.565,0],p:-90,b:-8,n:6,sk:[-4,2],H:{ar:[.12,.5,1]},st:[1.172,-.58,.15],F:fot(.25,.36,14)},M:{st:[1.02,-.80,.15],H:{ar:[.12,1,.8]}},B:{st:[.835,-.845,.15],H:{ar:[.12,1,.15]}}},
'Hängande benlyft':{r:['racke:2.2'],m:{Mage:1},t:b(2,.2,1.3,.25),k:62,
  A:{h:[0,.968,.0],p:0,b:0,n:0,sk:[9,0],H:hall(.24,2.2,0,[.6,-.2,1]),F:{hv:3,x:.06,v:35}},B:{h:[0,1.045,-.07],p:-34,b:38,n:4,F:{hv:97,v:20}}},
'Cable crunch':{r:['torn:.95:2.35','trissa:.62:2.2','golvdyna:-.2:1.0','lina'],o:{tornZ:.95,linor:[{},{m:'amber'},{m:'amber'}]},m:{Mage:1},t:b(1.7,.3,1.2,.25),k:60,lina:[2.17,.62],rep:.64,
  A:{h:[0,.485,-.14],p:14,b:-4,n:6,H:{pa:['huvud',[.132,1.60,.140]],ar:[.5,-1,.3],ax:[0,-1,0],g:'stang'},F:{m:[.11,.085,-.52],a:'vrist',v:152,k:[0,-1,.35]}},B:{h:[0,.475,-.16],p:22,b:88,n:28}},
'Plankan':{rak:2,r:['golvdyna:-.1:2.1'],m:{Mage:1},t:b(2,.1,2,.1),k:62,
  A:{h:[0,.255,-.035],p:81.5,b:0,n:-6,H:hall(.17,.075,.80,[0,-1,-.12],{ax:[0,-1,0],fri:N}),F:{m:[.09,.0145,-.81],a:'ta',v:68,k:[.05,-1,.3]}},B:{h:[0,.261,-.035],br:1}},
// ---- ben och säte
'Frontböj':{r:['stall:-.52:1.75:1.27','stang:2'],m:{'Framsida lår':1,Säte:1,Rygg:.5},t:b(1.9,.2,1.3,.4),k:48,zb:.10,
  A:{h:[0,.845,-.01],p:3,b:0,n:-2,st:'fram',H:hall(.285,0,0,[.1,.15,1],{u:-38,g:'krok'}),F:fot(.17,-.07,20,{k:[.34,0,1]})},M:{h:[0,.66,-.12],p:16,n:-8},B:{h:[0,.415,-.18],p:23,n:-12,b:-2}},
'Goblet squat':{r:['hantlar:1'],m:{'Framsida lår':1,Säte:1},t:b(1.9,.25,1.3,.35),k:46,mitt:[0,-.085,0],
  A:{h:[0,.845,-.005],p:4,b:0,n:0,H:hall(.058,1.28,.24,[.6,-1,0],{ax:N,vand:1,g:'skal',fri:[.4,.92,0]}),F:fot(.18,-.07,22,{k:[.38,0,1]})},M:{h:[0,.65,-.11],p:15,n:-6,H:{m:[.058,1.06,.27]}},B:{h:[0,.40,-.17],p:20,n:-10,b:-2,H:{m:[.058,.80,.255],ar:[.5,-1,.05]}}},
'Hack squat':{r:['hack'],m:{'Framsida lår':1,Säte:.5},t:b(1.9,.2,1.3,.3),k:62,
  A:{h:[0,.885,-.385],p:-35,b:0,n:4,H:{pa:['rygg3',[.27,1.29,.15],[0,-1,0]],ar:[.8,-.6,-.4]},F:{m:[.14,.355,.16],a:'vrist',v:-20,gir:10,k:[.22,.5,1]}},B:{h:[0,.555,-.155]}},
'Step-ups':{hang:1,r:['kloss:.36:.33:.42','hantlar'],m:{'Framsida lår':1,Säte:1},t:b(1.5,.35,1.6,.35),k:58,
  A:{h:[0,.842,.0],p:16,b:0,n:-6,H:hall(.245,.70,.13,[.1,0,-1],{ax:N,vand:-1,g:'hantel'}),F:{m:[.09,.3795,.20],a:'hal',gir:5},FR:fot(.09,-.10,5,{v:0,k:[0,0,1]})},
  M:{h:[0,1.0,.15],p:20,H:{m:[.245,.86,.31]},FR:{m:[.09,.49,-.19],v:30,k:[0,-.2,1]}},B:{h:[0,1.218,.262],p:3,n:0,H:{m:[.245,1.08,.26]},FR:{m:[.09,.3795,.20],v:0}}},
'Sumomarklyft':{hang:1,r:['stang:2'],m:{Säte:1,'Framsida lår':1,'Baksida lår':.5,Rygg:.5},t:b(1.7,.35,1.5,.35),k:28,
  A:{h:[0,.792,-.012],p:3,b:0,n:0,H:{ar:[.3,.2,-1]},st:[.70,.145,.135],F:fot(.37,-.06,38,{k:[.8,0,.9]})},M:{h:[0,.655,-.125],p:28,n:-10,st:[.47,.145,.135]},B:{h:[0,.475,-.18],p:45,n:-20,st:[.226,.165,.135]}},
'Good morning':{r:['stall:-.62:1.75:1.33','stang:1'],m:{'Baksida lår':1,Säte:.5,Rygg:.5},t:b(2,.2,1.4,.35),k:96,
  A:{h:[0,.85,-.0],p:4,b:0,n:-2,st:'rygg',H:hall(.36,0,0,[.35,-1,-.45],{u:-8}),F:fot(.13,-.063,10,{k:[.12,0,1]})},M:{h:[0,.835,-.14],p:38,n:-8},B:{h:[0,.80,-.27],p:72,n:-14}},
'Rygglyft':{r:['ryggbank'],m:{Rygg:1,Säte:1,'Baksida lår':.5},t:b(1.9,.2,1.4,.4),k:64,
  A:{h:[0,.92,.0],p:45,b:0,n:-2,H:{pa:['rygg3',[-.07,1.31,.135],[.5,-1,.1]],ar:[.7,-.8,.3],g:'platt'},HR:{pa:['rygg3',[-.07,1.245,.18],[.5,-1,.1]],ar:[.7,-.8,.3],g:'platt'},F:{m:[.10,.365,-.555],a:'vrist',sm:1,v:0,k:[0,-.7,.7]}},B:{p:122,b:6,n:-6}},
'Glute bridge':{r:['golvdyna:-.25:1.9'],m:{Säte:1,'Baksida lår':.5},t:b(1.5,.15,1.1,.8),k:68,
  A:{h:[0,.112,0],p:-91,b:2,n:3,H:hall(.27,.032,.06,[.8,.1,-.3],{g:'platt',fri:N}),F:fot(.13,.315,8,{k:[.05,1,.2]})},B:{h:[0,.325,-.035],p:-117,b:14,n:12,H:{m:[.27,.032,.06]}}},
'Kabelkickback':{r:['torn:.80:2.2','trissa:.66:.16','stod:1.16:.56','rem','lina'],o:{tornZ:.80},lin:[{fr:[0,.16,.66],till:'rem'}],m:{Säte:1},t:b(1.4,.35,1.4,.25),k:112,
  A:{h:[0,.847,-.02],p:16,b:0,n:-6,H:hall(.17,1.16,.56,[.6,-.8,-.2]),F:{hv:20,x:.09,v:-2,l:.76},FR:fot(.09,-.075,6)},B:{p:18,F:{hv:-30,v:10}}},
'Höftabduktion maskin':{r:['maskinsits:.425:9:1.0','abduktor'],m:{Säte:1},t:b(1.3,.35,1.7,.25),k:20,el:.34,ving:{f:'kna',p:[.084,.55,0]},
  A:{h:[0,.53,0],p:-12,b:2,n:6,H:hall(.27,.50,.05,[.4,.1,-1],{ax:N,vand:-1}),F:{ab:3,y:.172,v:0}},B:{F:{ab:42}}},
'Sittande vadpress':{r:['vadmaskin'],m:{Vader:1},t:b(1.5,.6,1,.6),k:66,spak:{f:'kna',p:[.655,.80],d:[.095,-.06],h:[.13,.232,.44]},
  A:{h:[0,.55,-.05],p:2,b:2,n:6,H:hall(.13,.86,.33,[.5,-1,-.2],{ax:[0,1,0],vand:-1}),F:{m:[.10,.137,.485],a:'ta',v:-20,gir:3,k:[0,1,.3]}},B:{H:{m:[.13,.985,.345]},F:{v:36}}},
// ---- rygg
'Pullups':{r:['racke:2.2'],m:{Rygg:1,Biceps:.5},t:b(1.8,.35,1.2,.2),k:142,
  A:{h:[0,.995,.0],p:-2,b:0,n:-4,sk:[9,0],H:hall(.33,2.2,0,[.7,-.2,.45]),F:{m:[.06,.255,-.17],a:'vrist',v:45,k:[.05,-.2,1]}},M:{h:[0,1.28,-.09],p:-12,H:{ar:[.9,-.5,.2]},F:{m:[.06,.54,-.23]}},B:{h:[0,1.54,-.15],p:-16,b:-8,n:-8,sk:[-6,-5],H:{ar:[.75,-1,-.05]},F:{m:[.06,.80,-.29]}}},
'Rak-arms pulldown':{r:['torn:.95:2.35','trissa:.62:2.2','kortstang','lina'],o:{tornZ:.95,linor:[{}]},m:{Rygg:1},t:b(1.7,.35,1.1,.3),k:112,lina:[2.16,.62],vinkla:1,bag:[.61,.61],
  A:{h:[0,.842,-.07],p:22,b:0,n:-2,sk:[6,6],st:[1.62,.56,.17],H:{ar:[.5,-.4,-.6]},F:fot(.12,-.063,8)},M:{p:18,st:[1.18,.60,.17]},B:{p:14,sk:[-4,-4],st:[.80,.205,.17],H:{ar:[.5,.1,-1]}}},
'T-bar rodd':{hang:1,r:['tbar'],m:{Rygg:1,Biceps:.5,Axlar:.5},t:b(1.5,.25,1.1,.25),k:52,
  A:{h:[0,.77,-.25],p:52,b:0,n:-16,sk:[2,6],st:[.45,.19,.06],H:{ar:[.3,.2,-1],ax:[0,.31,.95],vand:-1},F:fot(.17,-.063,14,{k:[.2,0,1]})},B:{st:[.745,.115,.06],sk:[-3,-10],H:{ar:[.45,.35,-1],ax:[0,.48,.88]}}},
'Inverterad rodd':{rak:1,r:['stall:-.075:1.75:.90','stang:0'],m:{Rygg:1,Biceps:.5,Axlar:.5},t:b(1.6,.3,1.1,.25),k:58,
  A:{h:[0,.240,.124],p:-77.7,b:0,n:4,sk:[4,6],st:[.90,0,.27],H:{ar:[.6,-1,.2]},F:{m:[.10,.03,.931],a:'hal',v:-77,k:[0,1,.3]}},B:{h:[0,.496,.231],p:-57,n:0,sk:[-4,-10],H:{ar:[.8,-1,-.3]},F:{v:-57}}},
'Shrugs':{hang:1,r:['hantlar'],m:{Rygg:1},t:b(1.1,.5,1.2,.4),k:148,
  A:{h:[0,.858,0],p:2,b:0,n:0,sk:[-5,0],H:hall(.25,.735,.0,[.2,0,-1],{ax:N,vand:-1,g:'hantel'}),F:fot(.12,-.063,10)},B:{sk:[22,0],H:{m:[.25,.80,0]}}},
// ---- bröst
'Bänkpress smal':{r:['bank:0:.43','stall:-.86:1.12:.98','stang:2'],m:{Triceps:1,Bröst:.5,Axlar:.5},t:b(1.7,.25,1.1,.35),k:46,
  A:{h:[0,.565,0],p:-90,b:-10,n:4,sk:[-6,-4],st:[1.158,-.51,.19],H:{ar:[.5,-.6,.6],u:12},F:fot(.25,.36,14)},B:{st:[.722,-.33,.19],H:{ar:[.28,-.75,.7]}}},
'Lutande bänkpress':{r:['bank:30:.45','stall:-1.02:1.42:1.32','stang:2'],m:{Bröst:1,Axlar:.5,Triceps:.5},t:b(1.7,.25,1.1,.35),k:46,
  A:{h:[0,.557,-.115],p:-60,b:-6,n:12,sk:[-4,-4],st:[1.402,-.62,.39],H:{ar:[.9,-.6,.25],u:10},F:fot(.24,.31,14)},B:{st:[.935,-.468,.39],H:{ar:[.62,-.65,.42]}}},
'Hantelpress plan':{r:['bank:0:.43','hantlar'],m:{Bröst:1,Triceps:.5,Axlar:.5},t:b(1.8,.25,1.2,.3),k:48,
  A:{h:[0,.565,0],p:-90,b:-8,n:4,sk:[-6,-4],H:hall(.19,1.172,-.50,[.9,-.6,.25],{g:'hantel',u:10}),F:fot(.25,.36,14)},M:{H:{m:[.33,.90,-.44]}},B:{H:{m:[.405,.665,-.37],ar:[.62,-.75,.45]}}},
'Bröstpress maskin':{drag:[0,0,-1],r:['maskinsits:.535:6:1.72','pressarm'],m:{Bröst:1,Triceps:.5,Axlar:.5},t:b(1.2,.3,1.7,.25),k:42,spak:{f:'st',p:[1.70,.335],L:.655},
  A:{h:[0,.656,-.02],p:-5,b:-3,n:3,sk:[-4,-6],st:[1.065,.125,.33],H:{ar:[.8,-.35,-.7]},F:fot(.19,.34,12)},M:{st:[1.047,.335,.33]},B:{sk:[-2,8],st:[1.08,.52,.33],H:{ar:[.9,-.6,-.2]}}},
'Kabelflyes':{r:['torn:.15:2.1:1.12','torn:.15:2.1:-1.12','handtag','lina'],lin:[{fr:[.95,1.92,.15],till:'v'},{fr:[-.95,1.92,.15],till:'h'}],m:{Bröst:1},t:b(1.5,.35,1.7,.25),k:26,el:.2,bag:[.58,.58],syns:[[1,1.9,0],[-1,1.9,0]],
  A:{h:[0,.845,.03],p:10,b:0,n:-4,sk:[0,-8],H:hall(.70,1.33,.09,[.3,-1,-.5],{ax:[-.1,1,0],vand:-1}),F:fot(.10,.10,6),FR:{m:[.10,.0145,-.16],a:'ta',v:24,gir:8}},M:{H:{m:[.48,1.20,.46]}},B:{sk:[0,8],H:{m:[.095,1.10,.60],ax:[0,1,.35],ar:[.8,-.7,-.2]}}},
'Pec deck':{drag:[0,0,-1],r:['maskinsits:.455:4:1.62','pecdeck'],m:{Bröst:1},t:b(1.5,.35,1.7,.25),k:32,el:.24,bag:[.575,.575],ving:{f:'grepp',p:[.168,1.055,-.095]},
  A:{h:[0,.56,-.03],p:-4,b:-3,n:3,sk:[-2,-8],H:hall(.685,1.055,-.03,[.2,-1,-.35],{ax:[0,1,0],vand:-1}),F:fot(.18,.33,12)},M:{H:{m:[.55,1.055,.29]}},B:{sk:[0,8],H:{m:[.07,1.055,.42],ar:[.8,-.7,-.2]}}},
// ---- axlar
'Arnoldpress':{r:['bank:78:.45','hantlar'],m:{Axlar:1,Triceps:.5},t:b(1.5,.3,1.6,.3),k:36,
  A:{h:[0,.575,-.085],p:-12,b:-3,n:4,H:hall(.188,1.20,.13,[.35,-1,.1],{g:'hantel',ax:[-1,0,.12]}),F:fot(.20,.38,14)},M:{H:{m:[.36,1.36,-.02],ax:[.15,0,1],ar:[.7,-.7,.35]}},B:{H:{m:[.20,1.782,-.185],ax:[1,0,-.1],ar:[.7,-.2,.7]}}},
'Omvända flyes':{r:['hantlar'],m:{Axlar:1,Rygg:.5},t:b(1.5,.35,1.7,.25),k:34,el:.3,bag:[.595,.595],
  A:{h:[0,.79,-.27],p:72,b:0,n:-16,sk:[0,6],H:hall(.12,.40,.25,[1,.2,-.4],{ax:N,vand:-1,g:'hantel'}),F:fot(.13,-.063,10,{k:[.12,0,1]})},M:{H:{m:[.55,.52,.25]}},B:{sk:[0,-14],H:{m:[.74,1.0,.24],ar:[.3,.3,-1]}}},
// ---- armar
'Preacher curl':{r:['scottbank','ezstang'],m:{Biceps:1},t:b(1.8,.2,1.2,.3),k:62,
  A:{h:[0,.505,-.26],p:14,b:6,n:6,sk:[0,12],st:[.575,.39,.15],H:{ar:[.12,-1,.1],vand:-1},F:fot(.22,.02,12)},M:{st:[.86,.47,.15]},B:{st:[1.10,.23,.15],H:{ar:[.12,-1,.5]}}},
'Hantelcurl lutande':{r:['bank:55:.45','hantlar'],m:{Biceps:1},t:b(1.8,.2,1.2,.3),k:62,
  A:{h:[0,.567,-.10],p:-35,b:0,n:12,sk:[-2,-6],H:hall(.27,.36,-.42,[.12,-.1,-1],{ax:N,g:'hantel',vand:-1}),F:fot(.20,.34,12)},M:{H:{m:[.33,.72,-.09],ax:[.8,0,.6],ar:[.12,-.5,-1]}},B:{H:{m:[.27,.98,-.17],ax:[1,0,.05],ar:[.12,-1,-.6]}}},
'Kabelcurl':{r:['torn:.95:2.2','trissa:.68:.16','kortstang','lina'],o:{tornZ:.95,linor:[{}]},m:{Biceps:1},t:b(1.8,.25,1.1,.3),k:60,lina:[.16,.63],vinkla:1,
  A:{h:[0,.858,-.02],p:-1,b:0,n:4,H:{ar:[.12,-.1,-1],vand:-1},st:[.805,.125,.18],F:fot(.12,-.083,10)},M:{st:[1.055,.32,.18],H:{ar:[.12,-.5,-1]}},B:{st:[1.345,.225,.18],H:{ar:[.12,-1,-.6]}}},
'Triceps overhead':{r:['torn:-.95:2.35','trissa:-.62:2.05','lina'],o:{tornZ:-.95,linor:[{},{m:'amber'},{m:'amber'}]},m:{Triceps:1},t:b(1.7,.3,1.2,.3),k:62,lina:[2.02,-.62],rep:.36,
  A:{h:[0,.83,.06],p:22,b:0,n:-2,H:hall(.085,1.52,.02,[.35,.6,1],{ax:[0,-1,.25],vand:1}),F:fot(.10,.14,6),FR:{m:[.10,.0145,-.20],a:'ta',v:26,gir:6}},M:{H:{m:[.09,1.78,.24],ax:[0,-.1,-1]}},B:{H:{m:[.12,1.83,.70],ax:[0,.7,-.7],ar:[.6,.3,.6]}}},
'Bänkdips':{r:['bank:0:.43'],m:{Triceps:1,Bröst:.5,Axlar:.5},t:b(1.6,.2,1.1,.3),k:58,tvar:-.33,
  A:{h:[0,.467,-.02],p:-6,b:0,n:2,sk:[-5,-4],H:hall(.20,.445,-.225,[.15,.1,-1],{g:'platt',fri:N}),F:fot(.10,.62,6,{v:-12,k:[.05,1,.2]})},B:{h:[0,.345,-.015],p:-4,sk:[1,-7],H:{ar:[.2,.3,-1]}}},
// ---- mage
'Ab wheel':{r:['golvdyna:.25:1.9','hjul'],m:{Mage:1,Rygg:.5},t:b(1.9,.25,1.5,.35),k:62,mitt:[0,0,0],bag:[.585,.60],bagz:1,
  A:{h:[0,.480,-.10],p:72,b:12,n:-4,H:hall(.10,.105,.38,[.6,.4,-.6]),F:{m:[.11,.085,-.52],a:'vrist',v:152,k:[0,-1,.35]}},M:{h:[0,.44,.05],p:82,b:6,n:-8,H:{m:[.10,.105,.95]}},B:{h:[0,.33,.185],p:94,b:0,n:-12,H:{m:[.10,.105,1.265],ar:[.7,.5,-.2]}}},
'Russian twist':{r:['golvdyna:.1:1.9'],m:{Mage:1},t:b(1.7,.2,1.7,.2),k:30,el:.25,
  A:{h:[0,.115,-.08],p:-40,b:0,n:8,vr:42,H:{pa:['rygg3',[.03,1.10,.37]],ar:[.8,-.8,0],g:'los'},HR:{pa:['rygg3',[.03,1.10,.37]],ar:[.8,-.8,0],g:'los'},F:fot(.09,.44,6,{k:[.04,1,.1]})},B:{vr:-42}},
'Sidoplanka':{r:['golvdyna:.08:.75:1.9'],m:{Mage:1},t:b(2,.1,2,.1),k:16,el:.2,
  A:{h:[0,.343,0],roll:73.5,p:0,b:0,n:0,H:hall(-.47,1.24,.0,[-1,0,-.4],{fri:[0,1,0],ax:[1,0,0],g:'los'}),HR:hall(.549,.075,.30,[0,-1,-.12],{ax:[0,-1,0],fri:N}),F:{m:[.755,.158,-.005],a:'vrist',sm:1,v:0,k:N},FR:{m:[-.728,.080,-.035],a:'vrist',sm:1,v:0,k:N}},B:{h:[0,.352,0],br:1}},
'Dead bug':{r:['golvdyna:-.05:2.2'],m:{Mage:1},t:b(2,.4,1.6,.3),k:62,bag:[.605,.605],
  A:{h:[0,.112,0],p:-91,b:2,n:3,H:hall(.17,.68,-.51,[1,-.1,.3],{ax:N,fri:[0,1,0],g:'los'}),HR:hall(.17,.735,-.51,[1,-.1,.3],{ax:N,fri:[0,1,0],g:'los'}),F:{m:[.09,.53,.385],a:'vrist',sm:1,v:0,k:[0,1,-.3]},FR:{m:[.09,.53,.385],a:'vrist',sm:1,v:0,k:[0,1,-.3]}},
  B:{H:{m:[.21,.15,-1.10],ax:[0,1,.05],fri:[0,.05,-1]},FR:{m:[.09,.155,.775],v:30}}},
'Pallof press':{r:['torn:.18:2.0:1.15','staende','lina'],lin:[{fr:[.98,1.32,.18],till:'mitt'}],m:{Mage:1},t:b(1.5,.7,1.4,.4),k:-30,el:.2,mitt:[0,0,0],syns:[[1.35,1.9,.2],[1.35,.1,.2]],
  A:{h:[0,.845,0],p:4,b:0,n:0,H:hall(.0,1.31,.235,[.3,-1,-.2],{ax:[0,1,0],vand:-1}),HR:hall(.0,1.225,.235,[.3,-1,-.2],{ax:[0,1,0],vand:-1}),F:fot(.16,-.063,12,{k:[.2,0,1]})},B:{H:{m:[0,1.31,.595]},HR:{m:[0,1.225,.595]}}}
};
// Marklyft: start uppe, genom bakre läget med stången vid knät, ner till golvet
{const o=OV['Marklyft'];o.M=o.A;o.A={...o.A,...o.S,F:o.A.F,H:o.A.H,b:0};delete o.S;delete o.lyft}
if(K.fler)Object.assign(OV,K.fler(OV));
// fyll i poserna så att M och B bara behöver säga det som ändras
const full=(a,b)=>{const r={...a};for(const k in b)r[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?full(a[k]||{},b[k]):b[k];return r};
for(const n in OV){const o=OV[n];if(o.M)o.M=full(o.A,o.M);if(o.L)o.L=o.L.map(p=>full(o.A,p));o.B=full(o.A,o.B||o.L.at(-1))}
const lerp=(a,b,t)=>{if(typeof a==='number')return typeof b==='number'?a+(b-a)*t:a;if(typeof a==='string'||a==null||b==null)return a;if(Array.isArray(a))return a.map((x,i)=>lerp(x,b[i],t));const r={};for(const k in a)r[k]=lerp(a[k],b[k],t);for(const k in b)if(!(k in a))r[k]=b[k];return r};
K.ovningar=Object.keys(OV);K.ovningsdata=OV;
// Läget i ett varv: tid -> 0 (start) .. 1 (slut), mjukt i ändarna
const fas=(o,t)=>{const[a,v,u,w]=o.t,T=a+v+u+w;if(o.runt)return(t/T)%1;const m=x=>x*x*x*(x*(x*6-15)+10);t=((t%T)+T)%T;return t<a?m(t/a):t<a+v?1:t<a+v+u?1-m((t-a-v)/u):0};
// L: flera poser i följd (Catmull-Rom). runt: listan är en sluten slinga som spelas åt ett håll, för gång och liknande
const vag=(p,w)=>{const a=p[1];if(typeof a==='number')return p.reduce((s,x,i)=>s+(typeof x==='number'?x:a)*w[i],0);if(typeof a==='string'||a==null)return a;if(Array.isArray(a))return a.map((_,i)=>vag(p.map(x=>x?.[i]),w));const r={};for(const k in a)r[k]=vag(p.map(x=>x?.[k]),w);return r};
K.pose=(o,f)=>{if(o.L){const n=o.L.length,x=o.runt?f*n:Math.min(f,.99999)*(n-1),i=Math.floor(x),t=x-i,q=j=>o.L[o.runt?((j%n)+n)%n:Math.max(0,Math.min(n-1,j))],a=t*t,b=a*t;return vag([q(i-1),q(i),q(i+1),q(i+2)],[(-b+2*a-t)/2,(3*b-5*a+2)/2,(-3*b+4*a+t)/2,(b-a)/2])}if(!o.M)return lerp(o.A,o.B,f);// genom M vid halva vägen, som en mjuk båge
  const q=(a,m,b)=>lerp(lerp(a,m,Math.min(1,f*2)),lerp(m,b,Math.max(0,f*2-1)),f),r=lerp(q(o.A,o.M,o.B),f<.5?lerp(o.A,o.M,f*2):lerp(o.M,o.B,f*2-1),.35);return r};
K.ovning=async(el,o={})=>{const s=await K.scen(el,{niva:o.niva,rm:o.rm,namn:'Övningen i 3D',golv:.72});try{
  const T=s.T,[G,tex,inf]=await Promise.all([s.glb(`kropp_${s.hog?'hog':'lag'}.glb`),s.textur('fiber.webp'),s.json('kropp.json')]);if(s.stangd)throw Error('stängd');
  K.extraGrupper(G.scene.getObjectByName('kropp'));const fig=K.figur(s,G,tex,inf),m=fig.m,F=m.uniforms.uF.value,v=(...a)=>new T.Vector3(...a),X=v(1,0,0),DEL={};K.grupper.forEach(g=>DEL[g]=[]);[[1,'Bröst'],[2,'Rygg'],[3,'Axlar'],[4,'Axlar'],[5,'Axlar'],[6,'Biceps'],[7,'Triceps'],[8,'Framsida lår'],[9,'Baksida lår'],[10,'Säte'],[11,'Vader'],[12,'Mage']].forEach(([i,g])=>DEL[g].push(i));Object.assign(DEL,K.extra);
  const AXEL={'Bänkpress':[1,.3,0],'Hantelpress lutande':[1,.4,0],'Armhävningar':[1,.3,0],'Dips':[1,.2,0],'Militärpress':[1,.8,.2],'Hantelpress axlar':[1,.8,.2],Arnoldpress:[1,.8,.2],Bänkdips:[1,.2,0],'Bänkpress smal':[1,.3,0],'Lutande bänkpress':[1,.4,0],'Hantelpress plan':[1,.3,0],'Bröstpress maskin':[1,.3,0],'Sidolyft':[.35,1,.35],'Face pulls':[.15,.4,1]};
  let nu=null,red=null,tid=0,takt=1,paus=!!o.rm,namn=null,sist=0;
  // Löser en pose. Stången, repet och bålen kan bero på varandra, därför några varv.
  // bag [start, slut]: handen går i en båge runt axeln, avstånd axel till grepp i meter (.61 = nästan rak arm). bagz: höjden är given, avståndet framåt räknas ut
  const axel=P=>{fig.stall(P);return fig.led('axel')},handen=P=>v(...(P.st?[P.st[2],P.st[0],P.st[1]]:P.H.m)),medM=P=>P.st?{...P,H:{...P.H,m:handen(P).toArray()}}:P;
  const raka=(P,f)=>{const R=nu.bag[0]+(nu.bag[1]-nu.bag[0])*f;for(let i=0;i<2;i++){const c=axel(medM(P)),m=handen(P),d=m.clone().sub(c);
      if(nu.bagz)m.z=c.z+Math.sqrt(Math.max(0,R*R-d.x*d.x-d.y*d.y));else if(P.st||nu.mitt){const k=Math.sqrt(R*R-d.x*d.x)/Math.hypot(d.y,d.z);m.y=c.y+d.y*k;m.z=c.z+d.z*k}else m.copy(c).addScaledVector(d,R/d.length());
      if(P.st)P.st=[m.y,m.z,m.x];else P.H.m=m.toArray()}};
  const los=f=>{const P=K.pose(nu,f);P.H={...P.H};if(P.FR)P.FR={...P.FR};if(P.HR)P.HR={...P.HR};
    if(P.F.ab!=null){const w=P.F.ab*Math.PI/180;P.F={...P.F,a:'vrist',m:[.084+Math.sin(w)*.42,P.F.y,P.h[2]+Math.cos(w)*.42],gir:P.F.ab,k:[Math.sin(w)*.3,1,Math.cos(w)*.3]}} // sittande: hela benet svänger ut i höften
    if(nu.bag&&!P.H.pa)raka(P,f);if(P.F.vi!=null){const w=P.F.vi*Math.PI/180;P.F={...P.F,a:'vrist',m:null}}
    if(P.F.hv!=null){const w=P.F.hv*Math.PI/180;fig.stall({...P,F:{m:[.06,.3,.1],a:'vrist'}});const q=fig.led('hoft');P.F={...P.F,a:'vrist',m:[P.F.x,q.y-Math.cos(w)*(P.F.l||.778),q.z+Math.sin(w)*(P.F.l||.778)],k:[0,Math.sin(w),Math.cos(w)],v:P.F.v-P.F.hv}} // raka ben som svänger i höften
    if(P.H.vi!=null){const w=P.H.vi*Math.PI/180;P.H.m=[.175+Math.sin(w)*.60,1.39-Math.cos(w)*.60,.05+Math.sin(w)*.06]} // nästan raka armar som svänger i axeln
    // rak: höften flyttas i höjd (1) eller längs golvet (2) tills benen är sträckta
    if(nu.rak)for(let i=0;i<4;i++){fig.stall({...P,H:P.H.m?P.H:{...P.H,m:[.36,1.4,0]}});const a=fig.led('hoft'),b=fig.led('vrist'),d=a.clone().sub(b),l=d.length()+fig.fel().fot;P.h=[...P.h];P.h[nu.rak]+=(.786-l)*l/d.getComponent(nu.rak)}
    // handtag på en arm: handen följer armens cirkel. Skivstång i golvfäste: greppet ligger längs stången.
    if(nu.pendel){const[y,z,ly,lz]=nu.pendel,w=P.p*Math.PI/180;P.h=[0,y-ly*Math.cos(w)+lz*Math.sin(w),z-ly*Math.sin(w)-lz*Math.cos(w)]} // kroppen hänger i en arm från axeln (y,z)
    if(nu.spak?.L&&Array.isArray(P.st)){const[y,z]=nu.spak.p,a=P.st[0]-y,b=P.st[1]-z,k=nu.spak.L/Math.hypot(a,b);P.st=[y+a*k,z+b*k,P.st[2]]}
    if(nu.ving?.f==='grepp'){const[x,,z]=nu.ving.p,a=P.H.m[0]-x,b=P.H.m[2]-z,k=.57/Math.hypot(a,b);P.H.m=[x+a*k,P.H.m[1],z+b*k]}
    if(/^tbar/.test(nu.r[0])){const y=P.st[0]-.06,z=P.st[1]-(nu.tz??-1.15);P.H.ax=[0,y,z];if(P.H.g==='samman')P.H.fri=[0,-z,y]}
    if(nu.spak?.h){fig.stall(P);const c=nu.spak.p,q=fig.led('kna'),e=new T.Euler(-Math.atan2(q.y+nu.spak.d[0]-c[0],c[1]-q.z-nu.spak.d[1]),Math.PI,0,'YXZ'),p=v(...nu.spak.h).applyEuler(e),a=v(0,1,0).applyEuler(e);P.H.m=[-p.x,c[0]+p.y,c[1]+p.z];P.H.ax=[0,a.y,a.z]}
    let varv=0;for(;varv<5;varv++){
      if(P.F.m==null){ // smalbenet snurrar runt knäet
        const w=P.F.vi*Math.PI/180,hy=P.h[1]+0,l=.4135,L=nu.knaL=nu.knaL||fig.L.kna.distanceTo(fig.L.vrist),bak=P.F.bak,ky=hy-.012,kz=P.h[2]+(bak?-l:l);P.F.m=[P.F.x,ky-Math.cos(w)*L,kz+Math.sin(w)*L];P.F.k=bak?[0,Math.sin(w)>-.2?-.1:-1,-.2].map((x,i)=>i===1?-1:x):[0,1,.25];P.F.v=(P.F.v||0)-P.F.vi;s.kn=v(0,ky,kz)}
      if(typeof P.st==='string'){fig.stall({...P,H:P.H.m?P.H:{...P.H,m:[.36,1.4,0]}});const p=fig.punkt(...FAST[P.st]);P.H.m=[P.H.m[0],p.y,p.z];s.st=p;if(nu.zb!=null&&varv<4){P.h=[P.h[0],P.h[1],P.h[2]+(nu.zb-p.z)]}else if(varv>1)break}
      else if(P.H.pa){ // händerna följer kroppen: punkt och greppaxel i benets viloläge
        fig.stall({...P,H:{...P.H,m:P.H.m||[.1,1.5,.2]},HR:P.HR&&{...P.HR,m:P.HR.m||[.1,1.5,.2]}});for(const[H,sp]of[[P.H,1],[P.HR,-1]])if(H?.pa){const[b,a,x=[0,-1,0]]=H.pa,p=fig.punkt(b,a,sp),q=fig.punkt(b,a.map((c,i)=>c+x[i]*.1),sp).sub(p);H.m=[p.x*sp,p.y,p.z];H.ax=[q.x*sp,q.y,q.z]}if(varv)break}
      else{if(P.st){P.H.m=[P.st[2],P.st[0],P.st[1]];s.st=v(0,P.st[0],P.st[1])}if(!nu.hang)break;
        // raka armar: vikten hänger där armarna tar slut
        fig.stall(P);const e=fig.fel().hand;if(e<.0015)break;if(P.st)P.st=[P.st[0]+e*1.03,P.st[1],P.st[2]];else P.H.m=[P.H.m[0],P.H.m[1]+e*1.03,P.H.m[2]]}}
    fig.stall(P);
    // når armarna inte fram flyttas stången dit händerna är, så att greppet aldrig släpper
    if(Array.isArray(P.st)&&!nu.spak)for(let i=0;i<4&&fig.sidor[0].fel.hand>.0008;i++){const g=fig.sidor[0].led.grepp;P.st=[g.y,g.z,P.st[2]];P.H={...P.H,m:[P.st[2],g.y,g.z]};s.st=v(0,g.y,g.z);fig.stall(P)}
    // fasta grepp (räcke, golv): kroppen flyttas dit händerna når. Lösa redskap ritas där handen är, så där flyttas målet.
    const fast=nu.r.some(x=>/racke/.test(x))||P.H.g==='platt';
    for(let i=0;i<4&&fig.fel().hand>.0008;i++){const S=fig.sidor[0].fel.hand>=fig.sidor[1].fel.hand?0:1,H=S?P.HR||P.H:P.H,g=fig.sidor[S].led.grepp;if(fast)P.h=[P.h[0],P.h[1]+(H.m[1]-g.y)*1.1,P.h[2]+(H.m[2]-g.z)*1.1];else if(!nu.spak&&!/benspark/.test(nu.r[0])){const m=[nu.mitt?H.m[0]:g.x,g.y,g.z];if(S&&P.HR)P.HR.m=m;else P.H.m=m}else break;fig.stall(P)}
    return P};
  const mittH=()=>fig.led('grepp',1).add(fig.led('grepp',-1)).multiplyScalar(.5);
  const redskap=P=>{const r=red.ror,S=fig.sidor;
    if(r.stang&&s.st)r.stang.position.copy(s.st);
    if(r.hantlar&&!nu.mitt)r.hantlar.forEach((h,i)=>{const q=S[i],sp=q.sp;red.langs(h,v(q.led.grepp.x*sp,q.led.grepp.y,q.led.grepp.z),v(q.led.ax.x*sp,q.led.ax.y,q.led.ax.z))});
    if(r.stang&&nu.lina&&nu.vinkla)r.stang.rotation.x=Math.atan2(nu.lina[1]-s.st.z,nu.lina[0]-s.st.y); // öglan pekar längs linan
    if(r.kb){const d=q=>q.led.langs.clone().applyAxisAngle(q.led.ax,(P.kb||0)*Math.PI/180),satt=(g,p,x,ner)=>{const y=ner.clone().negate().addScaledVector(x,ner.dot(x)).normalize();g.position.copy(p);g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)))};
      if(nu.mitt)satt(r.kb[0],mittH(),v(1,0,0),d(S[0]).setX(0).normalize());else r.kb.forEach((g,i)=>{const q=S[i],sp=q.sp,m=a=>v(a.x*sp,a.y,a.z);satt(g,m(q.led.grepp),m(q.led.ax).normalize(),m(d(q)))})}
    if(r.boll){r.boll.position.copy(P.boll?v(...P.boll):mittH().add(v(...(nu.mitt||[0,0,0]))));r.boll.rotation.x=P.bv||0}
    if(r.manschett){const m=nu.man,a=fig.punkt(m.ben,m.a,m.sp||1),b=fig.punkt(m.ben,m.b,m.sp||1);r.manschett.position.copy(a);r.manschett.quaternion.setFromUnitVectors(v(0,1,0),b.sub(a).normalize())}
    if(nu.mitt&&!r.kb&&!r.boll){const h=(r.hantlar||[r.staende||r.hjul])[0],a=mittH();h.position.copy(a).add(v(...nu.mitt));if(r.hantlar)h.rotation.z=Math.PI/2;if(r.hjul)h.rotation.x=a.z/.09} // en sak mellan båda händerna
    if(r.kudde){const q=fig.led('kna');r.kudde.position.set(0,q.y,0)}
    if(r.balte){const a=fig.punkt('backen',[0,.945,-.005]),c=fig.punkt('backen',[0,1.045,-.005]);r.balte.position.copy(a);r.balte.quaternion.setFromUnitVectors(v(0,1,0),c.sub(a).normalize())}
    if(r.lyft)r.lyft.forEach((g,i)=>{const sp=S[i].sp,q=fig.led('armbage',sp);g.rotation.z=Math.atan2(q.x-g.position.x,g.position.y-q.y)});
    if(r.vagn){r.vagn.position.set(...P.h);r.vagn.rotation.x=P.p*Math.PI/180}
    if(r.vingar)r.vingar.forEach((g,i)=>{const sp=S[i].sp,q=fig.led(nu.ving.f,sp),c=nu.ving.p;g.position.set(c[0]*sp,c[1],c[2]);g.rotation.y=Math.atan2(q.x-c[0]*sp,q.z-c[2])});
    if(r.spak){const c=nu.spak.p,q=nu.spak.f==='kna'?fig.led('kna').add(v(0,nu.spak.d[0],nu.spak.d[1])):s.st;r.spak.position.set(0,...c);r.spak.rotation.set(-Math.atan2(q.y-c[0],q.z-c[1]),0,0);if(nu.spak.f==='kna'&&q.z<c[1]){r.spak.rotation.set(-Math.atan2(q.y-c[0],c[1]-q.z),Math.PI,0,'YXZ')}}
    if(r.tbar){const c=v(0,.06,nu.tz??-1.15);r.tbar.position.copy(c);r.tbar.rotation.set(0,-Math.PI/2,Math.atan2(s.st.y-c.y,s.st.z-c.z),'YXZ')}
    if(r.rem){const a=fig.punkt('smal',[.0724,.115,-.036]),b=fig.punkt('smal',[.0745,.25,-.036]);r.rem.position.copy(a);r.rem.quaternion.setFromUnitVectors(v(0,1,0),b.sub(a).normalize())}
    if(nu.lin)nu.lin.forEach((l,i)=>{const fast=p=>Array.isArray(p)?v(...p):fig.punkt(p.ben,p.a,p.sp||1),fr=fast(l.fr);let q;if(l.till==='man'){q=r.manschett.position.clone();nu.man.ut?q.add(v(...nu.man.ut)):q.addScaledVector(fr.clone().sub(q).normalize(),.05)}else if(l.till==='boll')q=r.boll.position.clone();else if(typeof l.till==='object')q=fast(l.till);else if(l.till==='rem')q=r.rem.position.clone().addScaledVector(fr.clone().sub(r.rem.position).normalize(),.05);else if(l.till==='mitt')q=mittH().addScaledVector(fr.clone().sub(mittH()).normalize(),.016);
      else{const sp=l.till==='h'?-1:1,g=r.handtag[sp>0?0:1],p=fig.led('grepp',sp),x=S[sp>0?0:1].led.ax.clone();x.x*=sp;const y=fr.clone().sub(p);y.addScaledVector(x,-y.dot(x)).normalize();g.position.copy(p);g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)));q=p.addScaledVector(y,.13)}red.lina(i,fr,q)});
    if(r.slade){const p=v(...P.F.m),q=P.F.a==='ta'?.085:0;r.slade.position.set(0,p.y+.013-q,p.z+.013+q);r.slade.rotation.x=Math.PI/4}
    if(r.arm&&P.F.vi!=null){r.arm.rotation.x=-P.F.vi*Math.PI/180}
    if(nu.lina){const topp=v(0,...nu.lina);if(nu.rep){const a=fig.led('grepp',1),b=fig.led('grepp',-1),mi=a.clone().add(b).multiplyScalar(.5),d=topp.clone().sub(mi).normalize(),kn=mi.clone().addScaledVector(d,Math.max(.10,nu.rep-a.distanceTo(b)*.45));red.lina(0,topp,kn);const ut=(q,i)=>{red.lina(i,kn,q.clone().addScaledVector(q.clone().sub(kn).normalize(),.05));red.ror.linor[i][0].scale.x=red.ror.linor[i][0].scale.z=2.6};ut(a,1);ut(b,2)}
      else red.lina(0,topp,nu.grepp?fig.led('grepp',1).add(fig.led('grepp',-1)).multiplyScalar(.5).add(nu.grepp===2?v(0,.06,0):v(0,0,.05)):nu.vinkla?s.st.clone().addScaledVector(topp.clone().sub(s.st).normalize(),.06):s.st.clone().add(v(0,.06,0)))}};
  const rita=()=>{const f=fas(nu,tid),P=los(f);s.f=f;s.u.uGa.value=nu.gang?-(tid*nu.gang)%1:0;redskap(P);
    // musklerna glöder mest när de arbetar mot vikten
    const q=nu.t,Tt=q[0]+q[1]+q[2]+q[3],ti=tid%Tt,arb=paus?.8:ti>q[0]&&ti<q[0]+q[1]+q[2]?1:.62;sist+=(arb-sist)*(s.rm?1:.12);
    for(let i=1;i<18;i++)F[i].w=(F[i].bas||0)*(.45+.75*sist)};
  const visa=n=>{const d=OV[n];if(!d)return false;if(n===namn)return true;red?.stang();nu=d;namn=n;tid=0;s.st=null;red=K.redskap(s,d.r,d.lin?{...d.o,linor:d.lin}:d.o);if(d.tvar)tvarbank(red,d.tvar);if(d.bx)red.grupp.children.at(-1).position.x=d.bx,red.grupp.children.at(-1).updateMatrix();
    for(let i=0;i<18;i++){F[i].set(0,0,0,.001);F[i].bas=0}for(const g in d.m)DEL[g].forEach((i,j)=>{let k=d.m[g];if(g==='Axlar'){const a=d.ax||AXEL[n]||[.3,.3,1];k*=a[j]}const t=k>.72?K.ton(1):K.ton(.36+k*.2),w=k>.72?1.25:.45+k*1.1;F[i].set(t.farg.r,t.farg.g,t.farg.b,0);F[i].bas=k<.12?0:w});
    s.m.el=d.el||.12;s.m.zoom=1;s.vand(d.k*Math.PI/180);ram();if(s.forst!==false){s.v={...s.m};s.forst=false}s.duk.setAttribute('aria-label',`Så gör du ${n}. Vrid med piltangenterna.`);rita();s.lev(!paus);s.begar(4);return true};
  // Inramning: hela rörelsen, händernas redskap och huvudet ska få plats. Räknas om när rutan ändrar form.
  const ram=()=>{if(!nu)return;const p=[],lagg=(q,r)=>p.push([q,r]);for(const f of nu.L?[0,.2,.4,.6,.8,1]:[0,.5,1]){const P=los(f);for(const sp of[1,-1]){for(const[n,r]of[['huvudtopp',.02],['grepp',.10],['armbage',.07],['kna',.08],['hal',nu.hog||.05],['ta',.09],['hoft',.12],['axel',.1]])lagg(fig.led(n,sp),r);if(red.ror.stang&&s.st)lagg(s.st.clone().add(v(sp*(nu.r.some(x=>x.startsWith('stang'))?.78:.5),0,0)),nu.r.some(x=>x.startsWith('stang'))?.2:.1)}if(nu.syns)for(const q of nu.syns)lagg(v(...q),.05);if(nu.lina)lagg(v(0,Math.min(nu.lina[0]+.05,2.25),nu.lina[1]),.05)}
    const az=s.m.az,e=s.m.el,c=Math.cos(e),fr=v(Math.sin(az)*c,Math.sin(e),Math.cos(az)*c),hx=v(Math.cos(az),0,-Math.sin(az)),up=fr.clone().cross(hx),t=Math.tan(s.camera.fov*Math.PI/360),asp=s.camera.aspect,B=[hx,up,fr].map(a=>{let lo=1e9,hi=-1e9;for(const[q,r]of p){const d=q.dot(a);lo=Math.min(lo,d-r);hi=Math.max(hi,d+r)}return[lo,hi]}),M=hx.multiplyScalar((B[0][0]+B[0][1])/2).addScaledVector(up,(B[1][0]+B[1][1])/2).addScaledVector(fr,(B[2][0]+B[2][1])/2);
    let av=1.5;const H=v(Math.cos(az),0,-Math.sin(az));for(const[q,r]of p){const d=q.clone().sub(M);av=Math.max(av,(Math.abs(d.dot(H))+r)/(t*asp)+d.dot(fr),(Math.abs(d.dot(up))+r)/t+d.dot(fr))}
    s.minAsp=0;Object.assign(s.m,{x:M.x,y:M.y,z:M.z,av:av*1.04})};
  s.vidStorlek=ram;
  // höftlyftets bänk står på tvären
  const tvarbank=(r,z)=>{const g=r.grupp.children.at(-1);g.rotation.y=Math.PI/2;g.position.set(.42,0,z);g.traverse(q=>{q.matrixAutoUpdate=true});g.scale.z=1};
  s.rorelse=dt=>{if(!nu)return false;if(!paus)tid+=dt*takt;rita();return false};
  s.efter=()=>o.onRita?.();
  if(!visa(o.id)&&o.id)console.warn('kropp3d: okänd övning',o.id);if(!nu)visa(K.ovningar[0]);
  await new Promise(r=>{const f=s.efter;s.efter=()=>{s.efter=f;f?.();r()};setTimeout(r,1500)});
  return{visa,takt:x=>{takt=Math.max(0,Math.min(1.5,+x||0))},paus:p=>{paus=!!p;s.lev(!paus);s.begar(2)},vy:g=>s.vand((+g||0)*Math.PI/180),stang:s.stang,
    // för test och bilder: ställ in ett läge 0..1 i rörelsen
    lage:f=>{paus=true;s.lev(false);const o=nu,[a]=o.t;if(o.runt){tid=f*.9999*o.t.reduce((x,y)=>x+y);s.begar(3);return}let lo=0,hi=a;for(let i=0;i<30;i++){const m=(lo+hi)/2;fas(o,m)<f?lo=m:hi=m}tid=(lo+hi)/2;s.begar(3)},fel:()=>fig.fel(),fig,scen:s,redskap:()=>red.grupp}}catch(e){s.stang();throw e}};
})();

}catch(e){console.warn("kropp3d: 50-ovningar.js",e)}
try{
/* ===== Organen inne i hologramkroppen: SPKROPP.organ(el,{niva,rm,delar:{lever:.2,…},onVal}) -> {visa,valj,stang}. Egna, förenklade former. ===== */
(()=>{
const K=window.SPKROPP;
// [färg, delar: [form, x, y, z, bredd, höjd, djup, vridning z]]. +x är kroppens vänstra sida, mått i meter.
const ORG={hjarna:[0xffb9a8,[['veck',.025,1.640,-.010,.029,.041,.060,.06],['veck',-.025,1.640,-.010,.029,.041,.060,-.06],['rund',0,1.598,-.042,.031,.018,.023,0]]],
 hjarta:[0xff4b4b,[['hjarta',.018,1.302,.045,.044,.056,.038,.5],['ror',.004,1.362,.03,.013,.035,.013,-.15]]],
 lever:[0xc4583a,[['kil',-.022,1.19,.032,.084,.062,.060,.16]]],
 njurar:[0xd97b5a,[['bona',.062,1.125,-.045,.024,.047,.022,.18],['bona',-.062,1.112,-.045,.024,.047,.022,-.18]]],
 ovrigt:[0x52d6ff,[['lunga',.078,1.312,.0,.052,.115,.068,-.06],['lunga',-.08,1.312,.0,.056,.115,.068,.06]]]};
const FORM={rund:(x,y,z)=>1,veck:(x,y,z)=>1+.07*Math.sin(y*17+Math.sin(z*9)*2.2)*Math.cos(z*13+x*6)+.03*Math.sin(x*23+z*19),
 hjarta:(x,y,z)=>1-.30*Math.max(0,-y)*(.5+x*.5)+.14*Math.max(0,y)*Math.abs(x),kil:(x,y,z)=>(.80-.34*x)*(1-.30*Math.max(0,-y)*(.5+.5*x))*(1-.22*Math.exp(-((x-.15)**2)*60)*Math.max(0,-y)),
 bona:(x,y,z)=>1-.24*Math.exp(-y*y*7)*Math.max(0,x),lunga:(x,y,z)=>1-.36*Math.max(0,y)**2-.12*Math.max(0,-z),ror:(x,y,z)=>1};
K.organ=async(el,o={})=>{const k=await K.kropp(el,{niva:o.niva,rm:o.rm}),s=k.scen,T=s.T;try{
  // kroppen blir ett genomskinligt skal
  s.scene.traverse(q=>{if(q.isMesh&&q.visible&&q.parent!==s.scene)for(const m of[].concat(q.material)){m.transparent=true;m.depthWrite=false;m.blending=T.AdditiveBlending}});
  s.duk.setAttribute('aria-label','Kroppens organ i 3D. Vrid med piltangenterna, välj organ i listan nedanför.');
  const grupp=new T.Group(),org={};grupp.renderOrder=2;for(const id in ORG){const[farg,L]=ORG[id],g=new T.Group(),m=new T.MeshStandardMaterial({color:farg,roughness:.42,metalness:0,emissive:farg,emissiveIntensity:.22,transparent:id==='ovrigt',opacity:id==='ovrigt'?.34:1,depthWrite:id!=='ovrigt'});
    for(const[form,x,y,z,b,h,d,v]of L){const G=new T.SphereGeometry(1,s.hog?56:32,s.hog?40:22),P=G.attributes.position,f=FORM[form];for(let i=0;i<P.count;i++){let X=P.getX(i)*(x<0&&form!=='kil'?-1:1);const r=f(X,P.getY(i),P.getZ(i));P.setXYZ(i,P.getX(i)*r,P.getY(i)*r,P.getZ(i)*r)}G.computeVertexNormals();const q=new T.Mesh(G,m);q.position.set(x,y,z);q.scale.set(b,h,d);q.rotation.z=v;q.userData.id=id;g.add(q)}
    const B=new T.Box3().setFromObject(g),c=B.getCenter(new T.Vector3());for(const q of g.children)q.position.sub(c);g.position.copy(c);grupp.add(g);org[id]={g,m,c,on:0}}
  s.scene.add(grupp);let vald=null,t0=0;
  const hem=()=>{s.m.y=1.2;s.m.zoom=1.75};
  const valj=id=>{vald=org[id]||id==='muskler'||id==='fett'?id:null;k.farga(id==='muskler'?Object.fromEntries(K.grupper.map(g=>[g,.62])):{});const a=org[id];if(a){s.m.y=1.2+(a.c.y-1.2)*.75;s.m.zoom=id==='ovrigt'?1.9:2.3;s.vand(id==='njurar'?Math.PI-.4:-.25)}else if(vald){s.m.y=.875;s.m.zoom=1}else hem();s.lev(!s.rm);s.begar(4)};
  const st=new T.Raycaster();s.tryck=e=>{const r=s.duk.getBoundingClientRect();st.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),s.camera);const H=st.intersectObjects(grupp.children,true),h=H.find(h=>h.object.userData.id!=='ovrigt')||H[0],id=h?.object.userData.id;if(id){valj(id);o.onVal?.(id)}};
  const fore=s.rorelse;s.rorelse=(dt,t)=>{const kvar=fore(dt,t);t0+=dt;let mer=false;for(const id in org){const a=org[id],mal=vald===id?1:0;a.on+=(mal-a.on)*(s.rm?1:1-Math.exp(-dt*7));if(Math.abs(mal-a.on)>.01)mer=true;const slag=s.rm?0:id==='hjarta'?.06*Math.pow(Math.max(0,Math.sin(t0*7)),6):id==='ovrigt'?.035*Math.sin(t0*1.6):0;a.g.scale.setScalar(1+slag+.07*a.on);const dim=vald&&org[vald]&&!mal?.45:1;a.m.emissiveIntensity=(.22+.55*a.on)*dim+(o.delar?.[id]||0)*.6*(s.rm?1:.7+.3*Math.sin(t0*3+a.c.y*9))*dim}return kvar||mer};
  hem();Object.assign(s.v,s.m);s.lev(!s.rm);s.begar(4);
  return{valj:id=>{if(id!==vald)valj(id)},visa:async()=>{},stang:k.stang,scen:s}}catch(e){k.stang();throw e}};
})();

}catch(e){console.warn("kropp3d: 60-organ.js",e)}
SPKROPP.filer={"fiber.webp": "fiber-1ff75374ab.webp", "kallor.json": "kallor-4ce08a781f.json", "kropp.json": "kropp-ffa710bfb2.json", "kropp_hog.glb": "kropp_hog-glb-d9ba06216e.json", "kropp_lag.glb": "kropp_lag-glb-4022d15d57.json"};SPKROPP.byte={"fiber.webp": 61870, "kallor.json": 1486, "kropp.json": 2401, "kropp_hog.glb": 7372035, "kropp_lag.glb": 1592007};
