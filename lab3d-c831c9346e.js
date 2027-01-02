try{
/* ===== 3D-uppgifternas scener (window.SPLAB). Rummet, kameran och fingrarna kommer från SPKROPP.scen (src/kropp3d/10-kropp.js) =====
   SPLAB.starta(el,{id,P,niva,rm,onTid,onTal,onKlar}) -> {kor(x),spela(v),sok(0..1),krafter(v),stang}
   Varje scen: L.def[id]=async(h,P)=>({tid(x),bild(t,x),kraft}) där bild ställer ALLT utifrån tiden t och elevens svar x (null = inget svar). Därför går det att spola.
   h är verktygslådan nedan. h.g är världen; mått i scenens egna enheter, h.g.scale ger skalan. */
(()=>{
const L=window.SPLAB=Object.assign(window.SPLAB||{},{filer:null,byte:null,def:{}});
const FG=L.farg={g:0xffc233,n:0x52d6ff,f:0xff6b5c,r:0xffffff,ok:0x62e08f,v:0xc79bff};
L.starta=async(el,o)=>{const T=window.SP3,s=await window.SPKROPP.scen(el,{niva:o.niva,rm:o.rm,namn:o.namn||'3D-uppgift',golv:2.05,bas:'',filer:L.filer});
 try{
  const lager=document.createElement('div');lager.className='lbl3';lager.setAttribute('aria-hidden','true');el.appendChild(lager);
  const h={T,s,rm:s.rm,hog:s.hog,F:FG,V:(x=0,y=0,z=0)=>new T.Vector3(x,y,z)},g=h.g=new T.Group(),V=h.V;s.scene.add(g);
  s.grans.el=[-.05,1.35];s.grans.zoom=[.6,4];Object.assign(s.m,{az:.35,el:.2,av:9.2,y:1.15,zoom:1});
  /* ---- ljus och skugga ---- */
  if(s.bloom){s.bloom.threshold=.95;s.bloom.strength=.26} // solen här är starkare än i gymmet, annars glöder allt ljust
  s.renderer.toneMappingExposure=1.18;s.renderer.shadowMap.enabled=true;s.renderer.shadowMap.type=T.PCFShadowMap;const sol=h.sol=new T.DirectionalLight(0xfff0dc,3.4),c=sol.shadow.camera;sol.position.set(-3,7,4);sol.castShadow=true;sol.shadow.mapSize.setScalar(s.hog?2048:1024);c.left=c.bottom=-3.6;c.right=c.top=3.6;c.near=1;c.far=16;sol.shadow.bias=-.0008;sol.shadow.normalBias=.02;s.scene.add(sol,new T.HemisphereLight(0xbcd4ff,0x2a3444,1.7));
  /* ---- material och former ---- */
  const mats=new Map();h.mat=(farg,x={})=>{const k=farg+JSON.stringify(x);if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:farg,roughness:.7,metalness:0,...x}));return mats.get(k)};
  h.glas=(farg=0x9fd8ff,op=.22,x={})=>new T.MeshPhysicalMaterial({color:farg,transparent:true,opacity:op,roughness:.06,metalness:0,clearcoat:1,side:2,depthWrite:false,...x});
  h.sken=(farg,op=1,x={})=>new T.MeshBasicMaterial({color:farg,transparent:op<1||!!x.blending,opacity:op,toneMapped:false,...x});
  h.nat=(geo,m,x=0,y=0,z=0,p=g)=>{const q=new T.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=!m.transparent&&!m.isMeshBasicMaterial;p.add(q);return q};
  h.lada=(w,H,d,m,x,y,z,p)=>h.nat(new T.BoxGeometry(w,H,d),m,x,y,z,p);
  // låda med fasade kanter: fångar ljuset, ser gjuten ut
  h.fas=(w,H,d,m,x,y,z,p,b=.04)=>{b=Math.min(b,w/3,H/3,d/3);const k=new T.Shape(),X=w/2-b,Y=H/2-b;k.moveTo(-X,-Y);k.lineTo(X,-Y);k.lineTo(X,Y);k.lineTo(-X,Y);const e=new T.ExtrudeGeometry(k,{depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:2});e.translate(0,0,-d/2+b);return h.nat(e,m,x,y,z,p)};
  h.cyl=(r1,r2,H,m,x,y,z,p,n=28)=>h.nat(new T.CylinderGeometry(r1,r2,H,n),m,x,y,z,p);
  h.klot=(r,m,x,y,z,p,n=24)=>h.nat(new T.SphereGeometry(r,n,n*.6|0),m,x,y,z,p);
  h.grupp=(p=g,x=0,y=0,z=0)=>{const q=new T.Group();q.position.set(x,y,z);p.add(q);return q};
  h.ror=(pts,r,m,p=g,n=8)=>h.nat(new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(8,pts.length*2),r,n),m,0,0,0,p);
  // extrudera en profil i xy längs z, mitt på z=0
  h.profil=(pts,d,m,p=g)=>{const k=new T.Shape();pts.forEach(([x,y],i)=>i?k.lineTo(x,y):k.moveTo(x,y));const e=new T.ExtrudeGeometry(k,{depth:d,bevelEnabled:false});e.translate(0,0,-d/2);return h.nat(e,m,0,0,0,p)};
  h.manga=(geo,m,n,p=g)=>{const q=new T.InstancedMesh(geo,m,n);q.castShadow=q.receiveShadow=true;q.frustumCulled=false;p.add(q);const M=new T.Object3D();q.satt=(i,x,y,z,sk=1,ry=0)=>{M.position.set(x,y,z);Array.isArray(sk)?M.scale.set(...sk):M.scale.setScalar(sk);M.rotation.set(0,ry,0);M.updateMatrix();q.setMatrixAt(i,M.matrix);q.instanceMatrix.needsUpdate=true};q.farg=(i,f)=>{q.setColorAt(i,q.userData.c=(q.userData.c||new T.Color()).set(f));q.instanceColor.needsUpdate=true};return q};
  h.slump=(a=>()=>(a=a*16807%2147483647)/2147483647)(4711);
  /* ---- skyltar: html ovanpå bilden, alltid skarpa ---- */
  const skyltar=[];h.skylt=(txt,farg,p=g,x=0,y=0,z=0,kl='')=>{const d=document.createElement('span'),q=new T.Object3D();d.className=kl;if(farg!=null)d.style.setProperty('--f','#'+new T.Color(farg).getHexString());d.textContent=txt;lager.appendChild(d);q.position.set(x,y,z);p.add(q);
    const k={q,d,pa:true,text:t=>{if(d.textContent!==t){d.textContent=t;k.w=0}},vis:v=>{k.pa=v}};skyltar.push(k);return k};
  /* ---- kraftpilar: syns genom allt, längden är storleken ---- */
  const pilar=[];h.pil=(farg,txt,p=s.scene,o2={})=>{const q=new T.Group(),m=h.sken(farg,o2.op||.96,{depthTest:false,transparent:true}),r=o2.r||.022,sk=new T.Mesh(new T.CylinderGeometry(r,r,1,12),m),sp=new T.Mesh(new T.ConeGeometry(r*3.1,r*7.5,18),m);sk.renderOrder=sp.renderOrder=30;q.add(sk,sp);p.add(q);const l=txt?h.skylt(txt,farg,q,0,0,0,'kraft'):null,upp=V(0,1,0),d=V();
    const k={q,l,on:true,extra:!!o2.extra,satt:(x,y,z,dx,dy,dz)=>{d.set(dx,dy,dz);const n=d.length();k.on=n>.03;if(!k.on)return;q.position.set(x,y,z);q.quaternion.setFromUnitVectors(upp,d.divideScalar(n));const hv=Math.min(r*7.5,n*.6);sp.scale.set(hv/(r*7.5),hv/(r*7.5),hv/(r*7.5));sp.position.y=n-hv/2;sk.scale.y=Math.max(.001,n-hv);sk.position.y=(n-hv)/2;if(l){l.q.position.y=n;l.fran=q;l.vis(n>.1)}},av:()=>{k.on=false}};pilar.push(k);return k};
  /* ---- fordon och folk ur stadens fil: nosen mot +x, hjulen på y=0, i meter ---- */
  let ford=null;h.fordon=async(namn,lack=0xc02626,p=g)=>{ford||=s.glb('fordon.glb');const src=(await ford).scene.getObjectByName('anim_'+namn);if(!src)throw Error('fordon saknar '+namn);const q=src.clone();q.traverse(n=>{if(!n.isMesh)return;n.castShadow=true;const m=n.material;
      if(m.name==='vit')n.material=new T.MeshPhysicalMaterial({color:lack,roughness:.32,metalness:.35,clearcoat:1,clearcoatRoughness:.12});else if(m.name==='glas'){n.material=h.mat(0x0b1118,{roughness:.08,metalness:.6})}else if(m.emissiveIntensity>1.6){n.material=m.clone();n.material.emissiveIntensity=1.6}});const G=h.grupp(p);G.add(q);return G};
  h.graf=(f,x0,x1,n,X,Y,farg,p,r=.018)=>h.ror(Array.from({length:n+1},(_,i)=>{const x=x0+(x1-x0)*i/n;return V(X(x),Y(f(x)),0)}),r,h.sken(farg),p);
  h.mjuk=v=>(v=Math.max(0,Math.min(1,v)))*v*(3-2*v);h.tal=(v,d=1)=>v.toLocaleString('sv-SE',{minimumFractionDigits:d,maximumFractionDigits:d}).replace('-','−');h.mix=(a,b,k)=>a+(b-a)*k;
  if(!L.def[o.id])throw Error('ingen scen: '+o.id);
  const D=await L.def[o.id](h,o.P);if(s.stangd)throw Error('stängd');
  /* ---- tid ---- */
  let x=null,t=0,spel=false,visaK=true;const dur=()=>D.tid(x);
  const visa=()=>{const r=D.bild(t,x)||[];for(const k of pilar)k.q.visible=k.on&&(visaK||!D.kraft);o.onTal?.(r);o.onTid?.(t/dur(),spel)};
  s.rorelse=dt=>{if(!spel)return false;t=Math.min(dur(),t+dt);if(t>=dur()){spel=false;visa();o.onKlar?.(x)}else visa();return spel};
  // skyltarna: räkna fram platsen på skärmen och flytta isär dem som krockar
  const w=V(),w0=V();s.efter=()=>{const W=el.clientWidth,H=el.clientHeight,U=[];for(const k of skyltar){let syns=k.pa,q=k.q;for(let n=q;n&&syns;n=n.parent)syns=n.visible;if(syns){q.getWorldPosition(w).project(s.camera);syns=w.z<1&&Math.abs(w.x)<1.02&&Math.abs(w.y)<1.05}if(k.sist!==syns){k.sist=syns;k.d.hidden=!syns}if(!syns)continue;if(!k.w){k.w=k.d.offsetWidth;k.h=k.d.offsetHeight}
      let X=(w.x*.5+.5)*W,Y=(.5-w.y*.5)*H;
      if(k.fran){k.fran.getWorldPosition(w0).project(s.camera);let a=X-(w0.x*.5+.5)*W,b=Y-(.5-w0.y*.5)*H;const n=Math.hypot(a,b)||1;a/=n;b/=n;const u=Math.min(k.w/2/Math.max(.01,Math.abs(a)),k.h/2/Math.max(.01,Math.abs(b)))+4;X+=a*u;Y+=b*u} // skylten hamnar utanför pilspetsen, åt det håll pilen pekar
      U.push({k,x:Math.max(k.w/2+4,Math.min(W-k.w/2-4,X)),y:Math.max(k.h/2+3,Math.min(H-k.h/2-3,Y))})}
    U.sort((a,b)=>a.y-b.y);for(let i=0;i<U.length;i++)for(let j=0;j<i;j++){const a=U[j],b=U[i],hx=(a.k.w+b.k.w)/2+3-Math.abs(a.x-b.x),hy=(a.k.h+b.k.h)/2+2-(b.y-a.y);if(hx>0&&hy>0)b.y+=hy}
    for(const u of U)u.k.d.style.transform=`translate(${(u.x-u.k.w/2).toFixed(1)}px,${(u.y-u.k.h/2).toFixed(1)}px)`};
  visa();s.v={...s.m};s.begar(3);
  return{s,kor:v=>{x=v;t=0;spel=!s.rm;if(s.rm)t=dur();visa();s.begar(2);if(s.rm)o.onKlar?.(x)},spela:v=>{if(v&&t>=dur()-1e-3)t=0;spel=v;visa();s.begar(2)},sok:k=>{spel=false;t=k*dur();visa();s.begar(2)},krafter:v=>{visaK=v;visa();s.begar(2)},harKraft:!!D.kraft,stang:()=>{s.stang();lager.remove()}}
 }catch(e){s.stang();el.replaceChildren();throw e}}
})();

}catch(e){console.warn("lab3d: 10-lab.js",e)}
try{
/* Fysik: broms, krock, kurva, loop. Bilen står still mitt i bilden och världen flyttas under den. */
(()=>{const L=window.SPLAB,G=9.82,RAD=Math.PI/180;
// väg längs x med kantlinjer, streck, räcke och träd. Överkant på y=0.
const vag=(h,p,x0,x1,o={})=>{const w=x1-x0,m=(x0+x1)/2;h.lada(w,.5,8,h.mat(0x23272e,{roughness:.92}),m,-.25,0,p);h.lada(w,.42,9,h.mat(0x2c4a34,{roughness:1}),m,-.3,-8.4,p);if(!o.oppen)h.lada(w,.42,3.4,h.mat(0x2c4a34,{roughness:1}),m,-.3,5.6,p);
  const vit=h.mat(0xe9edf2,{roughness:.6});for(const z of[-3.6,3.6])h.lada(w,.02,.14,vit,m,.01,z,p);const n=Math.floor(w/6),S=h.manga(new h.T.BoxGeometry(2.6,.02,.16),vit,n,p);for(let i=0;i<n;i++)S.satt(i,x0+3+i*6,.012,0);
  const st=h.manga(new h.T.BoxGeometry(.1,.8,.1),h.mat(0xd8dde4,{metalness:.6,roughness:.4}),n,p);for(let i=0;i<n;i++)st.satt(i,x0+3+i*6,.4,-4.6);h.lada(w,.22,.05,h.mat(0xc9ced6,{metalness:.7,roughness:.35}),m,.68,-4.5,p);
  const k=Math.floor(w/5),kr=h.manga(new h.T.ConeGeometry(1,1,7),h.mat(0x1f5a3a,{roughness:1,flatShading:true}),k*2,p),sm=h.manga(new h.T.CylinderGeometry(.16,.2,1,6),h.mat(0x4a3526),k,p);
  for(let i=0;i<k;i++){const x=x0+2+i*5+h.slump()*2,z=-7.5-h.slump()*4,H=3.4+h.slump()*2.6;sm.satt(i,x,.4,z);kr.satt(i*2,x,1+H*.32,z,[H*.3,H*.62,H*.3]);kr.satt(i*2+1,x,1+H*.66,z,[H*.21,H*.5,H*.21])}};
const spar=(h,p)=>{const m=h.mat(0x07080a,{roughness:1}),q=[-.78,.78].map(z=>h.lada(1,.012,.2,m,0,.018,z,p));return(a,b)=>q.forEach(s=>{const l=Math.max(.001,b-a);s.scale.x=l;s.position.x=(a+b)/2;s.visible=b-a>.05})};
const gnistor=(h,p,n=46)=>{const q=h.manga(new h.T.BoxGeometry(.09,.04,.04),h.sken(0xffc46b),n,p),D=Array.from({length:n},()=>[h.slump()*6-3,h.slump()*5,h.slump()*7-3.5]);q.castShadow=false;return(t,x,y)=>{q.visible=t>0&&t<.9;if(q.visible)D.forEach(([a,b,c],i)=>q.satt(i,x+a*t,Math.max(.03,y+b*t-4.9*t*t),c*t,1-t))}};

L.def.broms=async(h,P)=>{const{s,g,F}=h,al=P.al*RAD,k=.25,N=P.m*G*Math.cos(al),a=G*(P.mu*Math.cos(al)-Math.sin(al)),lut=h.grupp(),v=h.grupp(lut);g.scale.setScalar(k);g.position.y=1.12;lut.rotation.z=-al;vag(h,v,-46,P.d+34);
  const bil=await h.fordon('bil1',0xb3202a,lut);bil.position.y=.04;const sp=spar(h,v),X=P.d+2.33; // nosen är 2,33 m fram: d räknas från nosen
  const tr=h.grupp(v,X+.35,0,0),bark=h.mat(0x5a4030,{roughness:1});const st=h.cyl(.34,.42,9.5,bark,0,.42,0,tr,12);st.rotation.x=Math.PI/2;for(let i=0;i<9;i++){const q=h.nat(new h.T.ConeGeometry(.75,1.5,6),h.mat(0x27683f,{roughness:1,flatShading:true}),(i%3-1)*.55,.75+(i%2)*.35,-4.2+i*.42,tr);q.rotation.z=(i%3-1)*.9}
  h.skylt('Trädet',0xffc233,tr,0,2.1,0);h.lada(.16,.02,7.2,h.sken(0xffc233,.8),2.33,.02,0,v);const hb=h.skylt('Här tar bromsarna',null,v,2.33,2.6,-4.4);
  const bl=[-.7,.7].map(z=>h.klot(.13,h.sken(0xff3326),-2.3,.72,z,bil,10)),gn=gnistor(h,lut),pg=h.pil(F.g,'Tyngdkraft'),pn=h.pil(F.n,'Normalkraft'),pf=h.pil(F.f,'Friktion'),k1=h.pil(F.g,null,s.scene,{op:.5,r:.012}),k2=h.pil(F.g,null,s.scene,{op:.5,r:.012}),E=1.25,c=Math.cos(al),n=Math.sin(al);
  Object.assign(s.m,{az:-.28,el:.13,av:7.9,y:1.32});h.sol.position.set(-2,7,5);
  const LEDA=1.1,data=x=>{const v0=(x??30)/3.6,sm=v0*v0/2/a,tr=sm>P.d?(v0-Math.sqrt(v0*v0-2*a*P.d))/a:v0/a;return{v0,tr,small:sm>P.d*1.0005}};
  return{kraft:true,tid:x=>LEDA+data(x).tr+1.3,bild(t,x){const{v0,tr,small}=data(x),b=t-LEDA,q=Math.min(Math.max(b,0),tr),sx=b<0?v0*b:v0*q-a*q*q/2,fart=b<0?v0:small&&b>=tr?0:Math.max(0,v0-a*q),slut=b>=tr;
    v.position.x=-sx;const sk=small&&slut?Math.exp(-(b-tr)*7)*.12:0;bil.position.x=Math.sin((b-tr)*60)*sk;bil.rotation.z=b>0&&!slut?-.022:sk*.3;sp(-1.4,b>0?sx+1.4:-1.4);hb.vis(sx<4);bl.forEach(m=>m.visible=b>0);gn(small?b-tr:-1,2.3,.7);
    const Ff=b<=0?0:slut?P.m*G*n:P.mu*N,y=g.position.y+.62*k,W=P.m*G;pg.satt(0,y,0,0,-E,0);pn.satt(0,y,0,n*E*c,c*E*c,0);pf.satt(0,g.position.y+.04,0,-c*E*Ff/W,n*E*Ff/W,0);k1.satt(0,y,0,c*E*n,-n*E*n,0);k2.satt(0,y,0,-n*E*c,-c*E*c,0);
    return[['Fart',h.tal(fart*3.6,0)+' km/h'],['Kvar till trädet',h.tal(Math.max(0,P.d-sx),1)+' m'],['Tid efter broms',h.tal(Math.max(0,q),1)+' s']]}}};

L.def.krock=async(h,P)=>{const{s,g,F}=h,k=.2,M=P.m1+P.m2,am=P.mu*G,v=h.grupp();g.scale.setScalar(k);g.position.y=.55;vag(h,v,-60,60);
  const A=await h.fordon('bil1',0x2257a8,v),B=await h.fordon('bil2',0x9aa3ad,v),sp=spar(h,v),gn=gnistor(h,v);A.position.y=B.position.y=.04;
  const kon=(x)=>{const q=h.grupp(v,x,0,2.9);h.nat(new h.T.ConeGeometry(.24,.75,16),h.mat(0xff6a1f),0,.4,0,q);h.cyl(.17,.2,.14,h.mat(0xffffff),0,.36,0,q);h.lada(.6,.06,.6,h.mat(0xff6a1f),0,.03,0,q)};kon(2.3);kon(2.3+P.s);h.lada(P.s,.03,.09,h.sken(0xffc233),2.3+P.s/2,.03,2.9,v);h.skylt(`Uppmätt: ${P.s} m`,0xffc233,v,2.3+P.s/2,-.1,5.2);
  const pa=h.pil(F.v,'Rörelsemängd'),pf=h.pil(F.f,'Friktion');Object.assign(s.m,{az:-.2,el:.24,av:9.2,y:.9});h.sol.position.set(-2,7,5);
  const data=x=>{const v0=(x??30)/3.6,u=v0*P.m1/M;return{v0,u,ts:u/am,tk:Math.min(1.8,15/v0)}};
  return{kraft:true,tid:x=>{const d=data(x);return d.tk+d.ts+1.2},bild(t,x){const{v0,u,ts,tk}=data(x),b=t-tk,q=Math.min(Math.max(b,0),ts),sx=u*q-am*q*q/2,xa=b<0?v0*b:sx,fart=b<0?v0:Math.max(0,u-am*q);
    A.position.x=xa-2.33;B.position.x=sx+2.3;const d=b>0?.10*(1-Math.exp(-b*22)):0;A.scale.x=B.scale.x=1-d;A.position.x+=d*2.3;B.position.x-=d*2.3;A.rotation.y=b>0?-.05*h.mjuk(q/ts):0;B.rotation.y=b>0?.07*h.mjuk(q/ts):0;sp(1,b>0?1+sx:1);gn(b,.1,.7);
    v.position.x=-(b<0?xa*.5:sx)-1.2;const wx=(b<0?xa-2.33:sx)+v.position.x,p0=P.m1*v0,pn=b<0?p0:M*fart;pa.satt(wx*k,g.position.y+2.35*k,0,1.7*pn/(P.m1*30),0,0);pf.satt(wx*k,g.position.y+.06,.1,b>0&&b<ts?-.9:0,0,0);
    return[[b<0?'Bilens fart':'Gemensam fart',h.tal(fart*3.6,0)+' km/h'],['Glidsträcka',h.tal(sx,1)+' m'],['Uppmätt spår',h.tal(P.s,0)+' m']]}}};

L.def.kurva=async(h,P)=>{const{s,g,T,F}=h,k=.17,v=P.v/3.6,r=P.r,ac=v*v/r;g.scale.setScalar(k);g.position.y=.95;const varld=h.grupp(),bana=h.grupp(varld),asf=h.mat(0x6f8799,{roughness:.22,metalness:.15,side:2}),jord=h.mat(0x34414e,{roughness:.95,side:2}),vit=h.mat(0xf4f7fa,{side:2}),rod=h.mat(0xd3372c,{side:2});
  const bil=await h.fordon('bil1',0xd99a1c,g);let gammal=null;
  // vägbanan som ett band runt kurvans mitt. ro = avstånd från mitten, höjden följer lutningen b.
  const band=(r0,r1,b,m,y0=0)=>{const n=120,p=[],ix=[];for(let i=0;i<=n;i++){const f=(-1.25+2.7*i/n);for(const q of[r0,r1])p.push(Math.sin(f)*q,(q-r)*Math.tan(b)+y0,Math.cos(f)*q)}for(let i=0;i<n;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(p,3));e.setIndex(ix);e.computeVertexNormals();const q=h.nat(e,m,0,0,0,bana);q.castShadow=false;return q};
  const sida=(q,b,m)=>{const n=120,p=[],ix=[],y=(q-r)*Math.tan(b);for(let i=0;i<=n;i++){const f=-1.25+2.7*i/n;p.push(Math.sin(f)*q,y,Math.cos(f)*q,Math.sin(f)*q,-5*Math.tan(b)-1.2,Math.cos(f)*q)}for(let i=0;i<n;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(p,3));e.setIndex(ix);e.computeVertexNormals();h.nat(e,m,0,0,0,bana)};
  const bygg=b=>{if(gammal===b)return;gammal=b;[...bana.children].forEach(q=>{q.geometry.dispose();bana.remove(q)});band(r-5,r+5,b,asf);band(r-4.7,r-4.5,b,vit,.02);band(r+4.5,r+4.7,b,vit,.02);sida(r+5,b,jord);sida(r-5,b,jord);
    for(let i=0;i<54;i++){const f=-1.22+i*.05,q=h.lada(.5,.9,.12,i%2?vit:rod,Math.sin(f)*(r+5),5*Math.tan(b)+.4,Math.cos(f)*(r+5),bana);q.rotation.y=f}
    for(let i=0;i<33;i++){const f=-1.2+i*.08;const q=h.lada(1.8,.02,.14,vit,Math.sin(f)*r,.02,Math.cos(f)*r,bana);q.rotation.y=f;q.rotation.order='YXZ';q.rotation.x=-b}};
  const pg=h.pil(F.g,'Tyngdkraft'),pn=h.pil(F.n,'Normalkraft'),pr=h.pil(F.r,'Resultant');Object.assign(s.m,{az:2.55,el:.3,av:7.6,y:1.2});h.sol.position.set(3,7,-4);
  const TT=4.2;return{kraft:true,tid:()=>TT,bild(t,x){const b=(x??4)*RAD,as=G*Math.sin(b)-ac*Math.cos(b),sl=as*t*t/2,gr=4.6;let u=sl,ute=false;if(Math.abs(sl)>gr){u=Math.sign(sl)*gr;ute=true}
    // u>0 = glider inåt längs lutningen
    bygg(Math.max(-.2,Math.min(1.2,b)));const te=Math.sqrt(2*gr/Math.max(1e-6,Math.abs(as))),tt=ute?te:t,f=-.55+v*tt/r,ro=r-u*Math.cos(b),y=(ro-r)*Math.tan(b);
    varld.rotation.y=-f;varld.position.set(0,-y,-ro);bil.rotation.order='YXZ';bil.rotation.set(-b*0,0,0);bil.rotation.x=-b;bil.position.y=.05;bil.rotation.y=-Math.atan2(-as*tt*Math.cos(b),v)*(Math.abs(as)<.05?0:1);
    const E=.95,Y=g.position.y+.6*k,N=Math.cos(b)+ac/G*Math.sin(b),nz=-Math.sin(b)*N,ny=Math.cos(b)*N;pg.satt(0,Y,0,0,-E,0);pn.satt(0,Y,0,0,ny*E,nz*E);pr.satt(0,Y,0,0,(ny-1)*E,nz*E);
    return[['Fart',P.v+' km/h'],['Vägens lutning',h.tal(b/RAD,1)+'°'],['Glider',Math.abs(u)<.06?'inte':h.tal(Math.abs(u),1)+' m '+(u>0?'inåt':'utåt')]]}}};

L.def.loop=async(h,P)=>{const{s,g,T,F,V}=h,r=P.r,Hm=3.6*r,B=2.2*r,k=3.5/Hm;g.scale.setScalar(k);g.position.set(.42*r*k,.12,0);
  // spåret: backe (cosinus) ner till x=0, ett varv, utrullning. z sär loopens in- och utfart.
  const pts=[],z=q=>(q-.5)*r*.42;for(let i=0;i<=90;i++){const q=i/90;pts.push(V(-B-r*.6+(B+r*.6)*q,Hm*(1+Math.cos(Math.PI*Math.min(1,q*1.12)))/2,z(0)))}const n0=pts.length;for(let i=1;i<=120;i++){const f=i/120*2*Math.PI;pts.push(V(Math.sin(f)*r,r*(1-Math.cos(f)),z(i/120)))}const n1=pts.length;for(let i=1;i<=30;i++)pts.push(V(i/30*1.7*r,0,z(1)));
  const S=[0];for(let i=1;i<pts.length;i++)S.push(S[i-1]+pts[i].distanceTo(pts[i-1]));const vid=q=>{let a=0,b=S.length-1;while(b-a>1){const m=a+b>>1;S[m]<=q?a=m:b=m}const f=(q-S[a])/(S[b]-S[a]||1);return{i:a,p:pts[a].clone().lerp(pts[b],f),d:pts[b].clone().sub(pts[a]).normalize()}};
  const stal=h.mat(0xd9402f,{metalness:.55,roughness:.35}),mork=h.mat(0x5b6673,{metalness:.7,roughness:.4}),w=.09*r;for(const e of[-w,w])h.ror(pts.map(p=>p.clone().add(V(0,0,e))),.022*r,stal,g,8);const nb=pts.length/3|0,slip=h.manga(new T.BoxGeometry(.03*r,.03*r,w*2.5),mork,nb);for(let i=0;i<nb;i++)slip.satt(i,pts[i*3].x,pts[i*3].y-.02*r,pts[i*3].z);
  for(let i=0;i<n0;i+=9){const p=pts[i];if(p.y>.3*r){const c=h.cyl(.03*r,.045*r,p.y,mork,p.x,p.y/2-.03*r,p.z,g,8);c.castShadow=true}}for(const e of[-1,1]){const c=h.cyl(.04*r,.06*r,2.25*r,mork,e*1.22*r,1.1*r,-.75*r,g,8);c.rotation.z=e*.14}h.lada(1.8*r,.05*r,.05*r,mork,0,2.14*r,-.75*r,g);h.lada(.05*r,.05*r,.75*r,mork,0,2.1*r,-.38*r,g);
  const vagn=h.grupp(),vs=vagn.scale.setScalar(1.35),inr=h.grupp(vagn,0,.1*r,0),gul=h.mat(0xffc233,{roughness:.3,metalness:.4});h.fas(.42*r,.13*r,.24*r,gul,0,.03*r,0,inr,.03*r);h.fas(.09*r,.17*r,.24*r,gul,-.17*r,.14*r,0,inr,.02*r);for(const x of[-.13,.13])for(const q of[-1,1]){const c=h.cyl(.045*r,.045*r,.03*r,h.mat(0x15181d),x*r,-.055*r,q*w,inr,14);c.rotation.x=Math.PI/2}h.klot(.065*r,h.mat(0x52d6ff,{roughness:.25}),0,.2*r,0,inr);h.cyl(.05*r,.06*r,.1*r,h.mat(0x26323f),0,.12*r,0,inr);
  const nolla=h.lada(B*.16,.012*r,.5*r,h.sken(0xffc233),0,0,0,g),hs=h.skylt('',0xffc233,nolla,0,.12*r,0);const pg=h.pil(F.g,'mg'),pn=h.pil(F.n,'Fɴ');Object.assign(s.m,{az:-.2,el:.1,av:9.4,y:1.72});s.minAsp=1.12;
  const mem=new Map(),kor=x=>{if(mem.has(x))return mem.get(x);const h0=Math.max(.02*r,Math.min(Hm,x??1.7*r)),U=[];let i=0;while(i<n0-1&&pts[i+1].y>h0)i++;let q=S[i]+(i<n0-1?(pts[i].y-h0)/(pts[i].y-pts[i+1].y||1)*(S[i+1]-S[i]):0)+.001,v=0,t=0,lagge='spar',p=null,u=null;const dt=.004;
    for(let n=0;n<9000;n++){if(lagge==='spar'){const o=vid(q),f=Math.atan2(o.p.x,r-o.p.y),iL=o.i>=n0-1&&o.i<n1-1;v=Math.sqrt(Math.max(0,2*G*(h0-o.p.y)));let N=G*Math.abs(o.d.x);if(iL)N=v*v/r+G*(r-o.p.y)/r;else if(o.i>2&&o.i<n0-3){const a=pts[o.i-2],b=pts[o.i],c=pts[o.i+2],d1=Math.atan2(b.y-a.y,b.x-a.x),d2=Math.atan2(c.y-b.y,c.x-b.x);N+=v*v*(d2-d1)/b.distanceTo(a)}
        if(n%4===0)U.push({t,p:o.p,d:o.d,v,N:Math.max(0,N),iL,lage:lagge});if(iL&&N<-1e-3){lagge='fall';p=o.p.clone();u=o.d.clone().multiplyScalar(v);continue}if(v<.02&&n>40&&iL){lagge='vand';break}q+=Math.max(v,.12+.9*G*dt*(n<40?1:0))*dt;if(q>=S[S.length-1]-.05*r)break}
      else{u.y-=G*dt;p.addScaledVector(u,dt);if(n%4===0)U.push({t,p:p.clone(),d:U[U.length-1].d,v:u.length(),N:0,lage:'fall'});if(p.y<.12*r||Math.hypot(p.x,p.y-r)>r*1.001&&t-U.length*0>0&&n>0&&p.y<r*1.5){U.push({t:t+dt,p:p.clone(),d:U[U.length-1].d,v:0,N:0,lage:'slut'});break}}t+=dt}
    if(lagge==='vand'){const m=U.length;for(let j=m-1;j>=0&&U[m-1].t-U[j].t<2.2;j--)U.push({...U[j],t:2*U[m-1].t-U[j].t})}
    const R0={U,h0,T:U[U.length-1].t};mem.set(x,R0);return R0};
  const tk=1.25;return{kraft:true,tid:x=>kor(x).T*tk+1.4,bild(t,x){const{U,h0}=kor(x),q=Math.max(0,t-.5)/tk;let a=0,b=U.length-1;while(b-a>1){const m=a+b>>1;U[m].t<=q?a=m:b=m}const o=U[q>=U[b].t?b:a],fall=o.lage==='fall'||o.lage==='slut';vagn.position.copy(o.p);vagn.rotation.z=Math.atan2(o.d.y,o.d.x)-(fall?(q-U.find(e=>e.lage==='fall').t)*1.6:0);nolla.position.set(-B-r*.6,h0,z(0));hs.text(x==null?`Exempel: ${h.tal(h0,1)} m`:`Din starthöjd: ${h.tal(h0,1)} m`);
    const w=V().copy(o.p).multiplyScalar(k).add(g.position),E=.62,cx=-o.d.y,cy=o.d.x;w.x+=cx*.12*r*k;w.y+=cy*.12*r*k;pg.satt(w.x,w.y,w.z,0,-E,0);const n=Math.min(o.N/G,3.4)*E;pn.satt(w.x,w.y,w.z,fall?0:cx*n,fall?0:cy*n,0);
    return[['Fart',h.tal(o.v,1)+' m/s'],['Höjd',h.tal(Math.max(0,o.p.y),1)+' m'],['Normalkraft',fall||o.N<.02?'0':h.tal(o.N/G,1)+' × tyngdkraften']]}}};
})();

}catch(e){console.warn("lab3d: 20-fysik.js",e)}
try{
/* Matte: kast, lada, ljus, kon, vas. */
(()=>{const L=window.SPLAB;
L.def.kast=async(h,P)=>{const{s,g,T,V}=h,k=.56,d=P.d,mx=-d/2;g.scale.setScalar(k);g.position.y=.06;const b=h.grupp(g,mx,0,0);
  h.lada(d+3.2,.08,3.6,h.mat(0xa9713f,{roughness:.45}),d/2+.1,-.05,0,b);for(let i=1;i<9;i++)h.lada(d+3.2,.004,.012,h.mat(0x7c4f2a),d/2+.1,-.006,-1.8+i*.4,b);h.lada(.05,.006,3.4,h.mat(0xffffff),0,-.004,0,b);
  const st=h.mat(0x3a4756,{metalness:.7,roughness:.35}),rod=h.mat(0xff5a2a,{metalness:.4,roughness:.35});h.cyl(.07,.09,3.4,st,d+1.15,1.7,0,b);const arm=h.cyl(.045,.045,.75,st,d+.8,3.35,0,b);arm.rotation.z=Math.PI/2-.12;h.fas(.05,1.07,1.8,h.glas(0xd9ecff,.38),d+.42,3.45,0,b,.01);for(const[y,q]of[[3.2,.03],[3.65,.03]])h.lada(.02,q,.6,h.mat(0xffffff),d+.38,y,0,b);for(const z of[-.3,.3])h.lada(.02,.47,.03,h.mat(0xffffff),d+.38,3.42,z,b);
  const ring=h.nat(new T.TorusGeometry(.235,.017,10,36),rod,d,3.05,0,b);ring.rotation.x=Math.PI/2;h.lada(.16,.02,.12,rod,d+.31,3.05,0,b);
  const np=[];for(let i=0;i<12;i++)for(const e of[1,-1]){const q=j=>{const a=(i+e*j*.5)/12*6.283,r=.225-.03*j;return V(d+Math.cos(a)*r,3.04-.14*j,Math.sin(a)*r)};for(let j=0;j<3;j++)np.push(q(j),q(j+1))}const nat=new T.LineSegments(new T.BufferGeometry().setFromPoints(np),new T.LineBasicMaterial({color:0xf2f5fa,transparent:true,opacity:.75}));b.add(nat);
  const sp=await h.fordon('person',0x2457c5,b);sp.position.set(-.32,0,0);sp.scale.setScalar(Math.min(1.06,P.h0/1.95));
  const boll=h.grupp(b),bm=h.mat(0xe0702a,{roughness:.75}),sv=h.mat(0x20140c);h.klot(.12,bm,0,0,0,boll,28);for(const r of[[0,0,0],[Math.PI/2,0,0],[0,Math.PI/2,0]]){const q=h.nat(new T.TorusGeometry(.1205,.003,6,40),sv,0,0,0,boll);q.rotation.set(...r)}
  h.lada(d+.8,.012,.012,h.sken(0xffc233,.7),d/2-.1,P.H,0,b);h.skylt(`Högst ${h.tal(P.H,2)} m`,0xffc233,b,-.1,P.H+.02,0);h.skylt('3,05 m',null,b,d+.55,2.72,0);h.skylt(`${h.tal(d,1)} m`,null,b,d/2,.02,1.75);
  const N=44,pr=h.manga(new T.SphereGeometry(.032,10,8),h.sken(0x52d6ff),N,b);pr.castShadow=false;const topp=h.lada(.012,1,.012,h.sken(0x52d6ff,.8),0,0,0,b),ts=h.skylt('',0x52d6ff,b);
  Object.assign(s.m,{az:-.3,el:.1,av:9.4,y:1.42});s.minAsp=1.2;h.sol.position.set(-3,7,5);
  const G=9.82,data=x=>{const p=Math.max(.15,x??d*.42),a=(P.h0-P.H)/p/p,vx=Math.sqrt(-G/2/a),yf=q=>a*(q-p)**2+P.H,yr=yf(d),mitt=x!=null&&Math.abs(yr-3.05)<.13&&p<d,xt=mitt?d:p+Math.sqrt(-(P.H-.12)/a),bak=!mitt&&xt>d+.28&&yf(d+.28)>2.92&&yf(d+.28)<3.98?d+.28:null,xs=bak??xt;return{p,a,vx,yf,mitt,bak,xs,t1:xs/vx}};
  return{tid:x=>data(x).t1*1.5+1.6,bild(t,x){const D=data(x),q=t/1.5,i=Math.min(q,D.t1),X=D.vx*i;let bx=X,by=D.yf(X);const e=q-D.t1;if(e>0){const y1=by;if(D.mitt){bx=d;by=Math.max(.12,y1-2.4*e-3.2*e*e)}else if(D.bak!=null){bx=D.bak-1.1*e;by=Math.max(.12,y1-4.9*e*e)}else by=.12}
    boll.position.set(bx,by,0);boll.rotation.z=-q*5;nat.scale.set(1,1,1);const n=Math.max(1,Math.ceil(N*Math.min(1,X/D.xs)));for(let j=0;j<N;j++){const u=D.xs*j/(N-1);pr.satt(j,u,j<n?D.yf(u):-50,0)}
    const vt=X>=D.p&&x!=null;topp.visible=vt;topp.scale.y=D.yf(D.p);topp.position.set(D.p,D.yf(D.p)/2,0);ts.vis(vt);ts.q.position.set(D.p,.5,0);ts.text(`x = ${h.tal(D.p,2)} m`);
    return[['Avstånd',h.tal(bx,1)+' m'],['Höjd',h.tal(by,2)+' m'],['Vid ringen',X>=d?h.tal(D.yf(d),2)+' m':'–']]}}};

L.def.lada=async(h,P)=>{const{s,g,T}=h,{a,b}=P,k=2.5/b,kart=h.mat(0xc59a63,{roughness:.92,side:2}),kant=h.mat(0x9a7343,{roughness:1}),V=x=>x*(a-2*x)*(b-2*x),bord=h.grupp();bord.scale.setScalar(k);bord.position.set(0,.1,1.0);
  h.fas(b*1.5,b*.03,a*1.75,h.mat(0x2f3b49,{roughness:.55,metalness:.3}),0,-b*.02,0,bord,b*.01);const tj=b*.006,bot=h.lada(1,tj,1,kart,0,tj/2,0,bord);
  const flik=[0,1,2,3].map(()=>{const p=h.grupp(bord),q=h.lada(1,tj,1,kart,0,0,0,p);return{p,q}}),horn=[0,1,2,3].map(()=>h.lada(1,tj,1,kant,0,0,0,bord));
  const fyll=h.lada(1,1,1,new T.MeshStandardMaterial({color:0xd98a1c,emissive:0xff9a10,emissiveIntensity:.06,transparent:true,opacity:.82,roughness:.3}),0,0,0,bord);
  // grafen V(x) på en glasskiva bakom lådan
  const W=2.9,H=1.45,G=h.grupp(g,-W/2,1.42,-.6),xm=a/2,Vm=V((a+b-Math.sqrt(a*a-a*b+b*b))/6)*1.12,X=x=>x/xm*W,Y=v=>v/Vm*H;const gl=h.lada(W+.3,H+.3,.02,h.glas(0x16324a,.5),W/2,H/2-.02,-.05,G);gl.castShadow=false;
  h.lada(W,.014,.014,h.sken(0x9fb4c8),W/2,0,0,G);h.lada(.014,H,.014,h.sken(0x9fb4c8),0,H/2,0,G);h.graf(V,0,xm,60,X,Y,0x52d6ff,G,.013);h.skylt('Volym',null,G,.06,H+.03,0);h.skylt('x',null,G,W+.04,.02,0);
  const pt=h.klot(.055,h.sken(0xffc233),0,0,.02,G),lod=h.lada(.012,1,.012,h.sken(0xffc233,.6),0,0,.01,G),ps=h.skylt('',0xffc233,G);
  Object.assign(s.m,{az:-.22,el:.34,av:9.6,y:1.3});s.minAsp=1;h.sol.position.set(-3,7,4);
  return{tid:()=>4.2,bild(t,x0){const x=Math.max(.02,Math.min(a/2-.02,x0??a*.08)),B=b-2*x,A=a-2*x,kl=h.mjuk(t/.9),v=h.mjuk((t-.8)/1.5)*Math.PI/2,f=h.mjuk((t-2.4)/1.3);
    bot.scale.set(B,1,A);[[0,1,B],[0,-1,B],[1,0,A],[-1,0,A]].forEach(([i,j,l],n)=>{const{p,q}=flik[n];p.position.set(i*B/2,tj/2,j*A/2);p.rotation.set(j?-j*v:0,0,i?i*v:0);q.scale.set(j?l:x,1,j?x:l);q.position.set(i*x/2,0,j*x/2)});
    horn.forEach((q,n)=>{const i=n&1?1:-1,j=n&2?1:-1,u=kl*b*.16;q.scale.set(x*.98,1,x*.98);q.position.set(i*(B/2+x/2+u),tj/2,j*(A/2+x/2+u*.4))});
    fyll.visible=f>.01;fyll.scale.set(B*.985,Math.max(.001,x*f*.97),A*.985);fyll.position.y=tj+x*f*.97/2;
    const vis=x0!=null&&t>2.2;pt.visible=lod.visible=vis;ps.vis(vis);pt.position.set(X(x),Y(V(x)),.03);lod.scale.y=Math.max(.001,Y(V(x)));lod.position.set(X(x),Y(V(x))/2,.01);ps.q.position.set(X(x),Y(V(x))+.17,.02);ps.text(`${h.tal(V(x),0)} cm³`);
    return[['Snitt x',h.tal(x,2)+' cm'],['Botten',`${h.tal(A,1)} × ${h.tal(B,1)} cm`],['Volym',x0==null||t<2.4?'–':h.tal(V(x)*f,0)+' cm³']]}}};

L.def.ljus=async(h,P)=>{const{s,g,T,V}=h,{k:c,X,c:C}=P,f=x=>C-c*x*x,k=1.72/(X/2+5),Y=C-c*(X*X-P.q*P.q),x0=-27,x1=X+7,mitt=X/2-5,n=90,y0=f(x1)-3;g.scale.setScalar(k);g.position.set(-mitt*k,.62-(f(0)+y0)/2*k,0);const pr=[];for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;pr.push([x,f(x)])}for(let i=n;i>=0;i--){const x=x0+(x1-x0)*i/n;pr.push([x,f(x)-2.4-1.2*Math.sin(i*.9)*(i%3?.3:1)])}
  h.profil(pr,15,h.mat(0x2d5a3b,{roughness:1}));const band=(z,b,m,dy,st)=>{const p=[],ix=[];let q=0;for(let i=0;i<n;i++){if(st&&i%4>1)continue;for(const u of[i,i+1])for(const w of[-b/2,b/2]){const x=x0+(x1-x0)*u/n;p.push(x,f(x)+dy,z+w)}ix.push(q,q+1,q+2,q+1,q+3,q+2);q+=4}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(p,3));e.setIndex(ix);e.computeVertexNormals();h.nat(e,m).castShadow=false};
  band(0,7,h.mat(0x23272e,{roughness:.9}),.06);band(0,.28,h.mat(0xf1f4f8),.12,1);for(const z of[-3.2,3.2])band(z,.2,h.mat(0xf1f4f8),.12);
  for(let i=0;i<20;i++){const x=x0+3+h.slump()*(x1-x0-6),z=-5.4-h.slump()*1.6,H=3+h.slump()*2.4;h.cyl(.16,.2,1,h.mat(0x4a3526),x,f(x)+.4,z,g,6);h.nat(new T.ConeGeometry(H*.28,H*.8,7),h.mat(0x1f6a42,{roughness:1,flatShading:true}),x,f(x)+.8+H*.4,z)}
  const bil=await h.fordon('bil2',0xc8ced8);bil.scale.setScalar(2);
  h.cyl(.16,.16,Y-f(X),h.mat(0xaab4c0,{metalness:.7,roughness:.35}),X,(Y+f(X))/2,0);const sk=h.cyl(1.15,1.15,.18,h.mat(0xffc233,{emissive:0xffa200,emissiveIntensity:.05}),X,Y,0,g,30);sk.rotation.z=Math.PI/2;h.skylt(`Skylten: x = ${X}`,0xffc233,g,X,Y+2.4,0);
  const kon=new T.Mesh(new T.ConeGeometry(1,1,28,1,true),h.sken(0xfff0b8,.13,{blending:T.AdditiveBlending,depthWrite:false,side:2}));kon.geometry.translate(0,-.5,0);g.add(kon);const lin=h.lada(1,.16,.16,h.sken(0xfff3c4),0,0,0),upp=V(0,1,0),bs=h.skylt('',0x52d6ff,bil,0,2.6,0);
  Object.assign(s.m,{az:-.16,el:.16,av:8.8,y:1.2});s.minAsp=1.15;h.sol.position.set(-3,7,5);
  return{tid:x=>4.6,bild(t,x){const st=-13,mal=Math.min(X+5,Math.max(x0+4,x??-5)),q=h.mjuk(t/3.4),a=st+(mal-st)*q,v=Math.atan(-2*c*a),y=f(a);bil.position.set(a-2.3*Math.cos(v)*0,y+.1,0);bil.rotation.z=v;
    const lx=a,ly=y,riktn=V(Math.cos(v),Math.sin(v),0);let l=70;const hs=ly+Math.tan(v)*(X-lx),traff=a<X&&Math.abs(hs-Y)<1.1;if(traff)l=(X-lx)/Math.cos(v);kon.position.set(lx,ly+.05,0);kon.quaternion.setFromUnitVectors(upp,riktn.clone().negate());kon.scale.set(l*.035,l,l*.035);lin.scale.x=l;lin.position.set(lx+riktn.x*l/2,ly+.05+riktn.y*l/2,0);lin.rotation.z=v;
    const pr2=traff&&Math.abs(hs-Y)<.2&&t>=3.3;sk.material.emissiveIntensity=traff?pr2?1.6:.7:.05;bs.text(`x = ${h.tal(a,1)}`);
    return[['Bilen är vid',`x = ${h.tal(a,1)}`],['Ljuset',a>=X?'–':Math.abs(hs-Y)<.2?'träffar skylten':hs>Y?'går över skylten':'går under skylten']]}}};

L.def.kon=async(h,P)=>{const{s,g,T}=h,H=P.H,k=2.75/H,kv=P.r/H,A=Math.PI*kv*kv,d=P.q/(A*P.h*P.h),V0=A*P.h**3/3;g.scale.setScalar(k);g.position.y=.62;
  const gl=h.nat(new T.CylinderGeometry(P.r*1.02,.02,H,72,1,true),h.glas(0xbfe6ff,.2),0,H/2,0);gl.renderOrder=5;const st=h.mat(0xc9d2dc,{metalness:.85,roughness:.22});const ri=h.nat(new T.TorusGeometry(P.r*1.02,H*.008,10,72),st,0,H,0);ri.rotation.x=Math.PI/2;for(const q of[.3]){const e=h.nat(new T.TorusGeometry(kv*H*q*1.06,H*.012,10,48),st,0,H*q,0);e.rotation.x=Math.PI/2}h.klot(H*.022,st,0,-.005*H,0);
  for(let i=0;i<3;i++){const f=i*2.094+.5,R=kv*H*.32,p=h.V(Math.cos(f)*R,H*.3,Math.sin(f)*R),q=h.V(Math.cos(f)*R*1.9,-.6/k,Math.sin(f)*R*1.9);h.ror([p,p.clone().lerp(q,.5),q],H*.011,st)}
  const vm=new T.MeshPhysicalMaterial({color:0x1f8fd6,transparent:true,opacity:.78,roughness:.08,clearcoat:1}),vat=h.nat(new T.CylinderGeometry(kv,.0001,1,72),vm);vat.geometry.translate(0,.5,0);vat.castShadow=true;
  h.ror([h.V(-P.r*1.9,H*1.06,0),h.V(-P.r*1.2,H*1.17,0),h.V(-P.r*.3,H*1.17,0),h.V(0,H*1.13,0),h.V(0,H*1.09,0)],H*.026,st);const str=h.cyl(H*.013,H*.010,1,h.mat(0x7cc8f5,{roughness:.1,transparent:true,opacity:.85}),0,0,0);h.skylt(`${P.q} cm³/s`,0x52d6ff,g,-P.r*1.1,H*1.27,0);
  for(let i=0;i<=H;i+=5){h.lada(H*.03,H*.004,H*.004,h.sken(0x9fb4c8),P.r*1.32,i,0);}h.lada(H*.005,H,H*.005,h.sken(0x9fb4c8),P.r*1.32,H/2,0);h.skylt(H+' cm',null,g,P.r*1.32+H*.09,H,0);h.skylt('0',null,g,P.r*1.32+H*.07,0,0);
  const mk=h.nat(new T.TorusGeometry(1,.035,10,72),h.sken(0xffc233));mk.rotation.x=Math.PI/2;const ms=h.skylt('Din fart',0xffc233,g),ys=h.skylt('Vattenytan',0x52d6ff,g);Object.assign(s.m,{az:.25,el:.2,av:9.7,y:1.72});
  // först fylls tratten till höjden h, sedan följer vi några sekunder i verklig fart (eller långsammare när vattnet stiger fort)
  const T0=1.8,sek=Math.min(6,Math.max(1.2,.28*P.h/d)),TT=4;return{tid:()=>T0+TT,bild(t,x){const u=Math.max(0,t-T0)/TT*sek,hh=t<T0?Math.cbrt(Math.max(1e-4,t/T0))*P.h:Math.cbrt((V0+P.q*u)/(A/3)),y=Math.min(H*.995,hh);vat.scale.set(y,y,y);str.scale.y=Math.max(.01,H*1.09-y);str.position.y=(H*1.09+y)/2;
    const m=x!=null&&t>=T0,my=Math.max(.01*H,Math.min(H,P.h+(x||0)*u));mk.visible=m;ms.vis(m);mk.position.y=my;mk.scale.set(kv*my*1.09,kv*my*1.09,1);ms.q.position.set(-kv*my-H*.16,my,0);ys.q.position.set(kv*y+H*.17,y,0);
    return[['Vattnets höjd',h.tal(y,1)+' cm'],['Tid sedan '+P.h+' cm',h.tal(u,1)+' s'],['Inflöde',P.q+' cm³/s']]}}};

L.def.vas=async(h,P)=>{const{s,g,T}=h,{c,L:H}=P,k=2.75/H,R=y=>c*Math.sqrt(Math.max(0,y));g.scale.setScalar(k);g.position.y=.22;const n=20,sk=[],fa=[0xffc233,0xffa62e];h.cyl(R(H)*.6,R(H)*.75,H*.04,h.mat(0x2f3b49,{metalness:.5,roughness:.4}),0,-H*.022,0);
  for(let i=0;i<n;i++){const y=(i+.5)*H/n;sk.push(h.cyl(R(y),R(y),H/n*.94,h.mat(fa[i%2],{roughness:.45}),0,y,0,g,56))}
  const pr=[];for(let i=0;i<=60;i++)pr.push(new T.Vector2(R(H*i/60)+.0001,H*i/60));const gl=h.nat(new T.LatheGeometry(pr,80),h.glas(0xc8ecff,.24));gl.renderOrder=5;const kr=h.graf(x=>x,0,1,50,q=>R(q*H)*1.01,q=>q*H,0x52d6ff,g,H*.006);h.skylt(`r = ${h.tal(c,1)}·√y`,0x52d6ff,g,R(H*.8)*1.02,H*.8,0);
  const vm=new T.MeshPhysicalMaterial({color:0x1f8fd6,transparent:true,opacity:.8,roughness:.08,clearcoat:1,side:2}),vat=h.grupp(),vk=h.nat(new T.LatheGeometry(pr.map(p=>new T.Vector2(p.x*.985,p.y)),80),vm,0,0,0,vat),yt=h.cyl(1,1,.004*H,vm,0,0,0,g,72);
  const lod=h.lada(H*.006,H,H*.006,h.sken(0x9fb4c8),-R(H)*1.22,H/2,0);h.skylt(H+' cm',null,g,-R(H)*1.22,H*1.03,0);h.skylt('0',null,g,-R(H)*1.22,-.02*H,0);const mk=h.lada(H*.09,H*.009,H*.009,h.sken(0xffc233),0,0,0),ms=h.skylt('',0xffc233,g);
  Object.assign(s.m,{az:.2,el:.24,av:9.4,y:1.55});return{tid:x=>5.6,bild(t,x){const a=Math.min(1,t/1.8),glid=h.mjuk((t-2)/.9);sk.forEach((q,i)=>{const u=h.mjuk(a*(n*1.12)-i);q.visible=u>.01&&glid<.98;q.position.y=(i+.5)*H/n+(1-u)*H*.35;const v=u*(1-glid*.02);q.scale.set(v,1-glid,v)});gl.visible=glid>.02;
    const mal=Math.max(0,Math.min(H,x??H*.35)),y=Math.max(.001,mal*h.mjuk((t-2.8)/2)),q=y/H;vat.visible=yt.visible=t>2.8;vat.scale.set(Math.sqrt(q),q,Math.sqrt(q));yt.scale.set(R(y)*.985,1,R(y)*.985);yt.position.y=y;const m=t>2.8;mk.visible=m;ms.vis(m);mk.position.set(-R(H)*1.22,y,0);ms.q.position.set(-R(H)*1.22-H*.02,y+.07*H,0);ms.text(h.tal(y,1)+' cm');
    return[['Vattnets höjd',t>2.8?h.tal(y,1)+' cm':'–'],['Fylld andel',x!=null&&t>2.8?h.tal(q*q*100,0)+' %':'–'],['Skivor',t<2.9?String(sk.filter(q=>q.visible).length):'oändligt många']]}}};
})();

}catch(e){console.warn("lab3d: 30-matte.js",e)}
try{
/* Teknik: balk (momentjämvikt) och vinsch (utväxling). */
(()=>{const L=window.SPLAB,G=9.82;
L.def.balk=async(h,P)=>{const{s,g,F}=h,{L:LL,b}=P,k=4.1/LL,yb=8,tip=P.mb*(b-LL/2)/P.mt;g.scale.setScalar(k);g.position.set(-LL/2*k,.18,0);
  const berg=h.mat(0x4b545e,{roughness:1,flatShading:true}),gras=h.mat(0x3a6b46,{roughness:1}),bet=h.mat(0x9aa4ae,{roughness:.85});h.profil([[-6,0],[-6,yb-.6],[.9,yb-.6],[1.6,yb*.55],[2.6,0]],11,berg);h.lada(6.9,.25,11,gras,-2.55,yb-.55,0);h.profil([[LL+6,0],[LL+6,yb-.6],[LL+2.2,yb-.6],[LL+1.6,yb*.5],[LL+.6,0]],11,berg);h.lada(3.8,.25,11,gras,LL+4.1,yb-.55,0);
  const vat=h.lada(LL+3,.5,10.6,h.mat(0x155e86,{roughness:.12,metalness:.3}),LL/2,.8,0);vat.castShadow=false;h.lada(1.5,yb-1.1,4.4,bet,b,(yb-1.1)/2,0);h.lada(2.1,.4,5,bet,b,yb-1.15,0);
  const stod=x=>{const q=h.nat(new h.T.CylinderGeometry(.01,.62,.75,4),h.mat(0xffc233,{roughness:.4,metalness:.3}),x,yb-.62,0);q.rotation.y=Math.PI/4;q.scale.z=2.6};stod(.35);stod(b);h.skylt('A',0xffc233,g,.35,yb-1.9,3);h.skylt('B',0xffc233,g,b,yb-2.6,3);
  const bro=h.grupp(g,b,yb-.24,0),stal=h.mat(0xb9442f,{metalness:.5,roughness:.45});h.lada(LL,.3,4.6,h.mat(0x3b424b,{roughness:.9}),LL/2-b,.72,0,bro);for(const z of[-2.1,2.1]){h.lada(LL,.12,.5,stal,LL/2-b,.06,z,bro);h.lada(LL,.5,.1,stal,LL/2-b,.32,z,bro);h.lada(LL,.09,.09,stal,LL/2-b,1.75,z*1.05,bro);const m=Math.round(LL/2);for(let i=0;i<=m;i++)h.lada(.09,.95,.09,stal,-b+i*LL/m,1.3,z*1.05,bro)}
  h.lada(.22,1.1,4.4,h.mat(0xffc233),LL-b-.1,1.35,0,bro);const bil=await h.fordon('lastbil',0x2b6cb0,bro);bil.scale.setScalar(.62);
  const pA=h.pil(F.n,'F i A'),pB=h.pil(F.n,'F i B'),pm=h.pil(F.g,'Balkens tyngd'),pl=h.pil(F.g,'Bilens tyngd');Object.assign(s.m,{az:-.2,el:.13,av:9.7,y:1.4});s.minAsp=1.2;h.sol.position.set(-2,7,5);
  const RA=x=>(P.mb*(b-LL/2)-P.mt*x)*G/b;return{kraft:true,tid:x=>x!=null&&x>tip*1.004?6:4.6,bild(t,x){const mal=Math.max(-b+2,Math.min(LL-b-.4,x??-b*.4)),tipp=mal>tip*1.004,q=h.mjuk(t/3.6),st=-b+1.5,X=st+(mal-st)*q;let v=0,sl=0;if(tipp&&t>3.4){const e=t-3.4;v=Math.min(.42,.10*e*e);sl=Math.max(0,e-1)**2*1.4}
    bro.rotation.z=-v;bil.position.set(X+Math.min(sl,LL-b-X-1.6),.89,0);const E=1.15/(P.mb+P.mt)/G,ra=v>0?0:Math.max(0,RA(X)),rb=(P.mb+P.mt)*G-ra,W=(x,y)=>[g.position.x+(b+x*Math.cos(v)+y*Math.sin(v))*k,g.position.y+(yb-.24-x*Math.sin(v)+y*Math.cos(v))*k];
    const[ax,ay]=W(-b+.35,.1),[bx,by]=W(0,.1),[mx,my]=W(LL/2-b,.7),[lx,ly]=W(X,1.6);pA.satt(ax,ay,.62,0,ra*E,0);pB.satt(bx,by,.62,0,rb*E,0);pm.satt(mx,my,.62,0,-P.mb*G*E,0);pl.satt(lx,ly,.62,0,-P.mt*G*E,0);
    return[['Lastbilen',X<=0?h.tal(-X,1)+' m före B':h.tal(X,1)+' m förbi B'],['Kraften i A',ra>P.mb*.25?'trycker uppåt':ra>0?'nästan noll':'noll'],['Bron',v>0?'tippar':'ligger still']]}}};

L.def.vinsch=async(h,P)=>{const{s,g,T,F}=h,i1=P.z2/P.z1,i2=P.z4/P.z3,i=i1*i2,mx=P.M*i*P.e/100/(P.r/1e3)/G,m=.021;g.position.set(.12,.1,0);
  const hjul=(z,farg,x,y,zz,br)=>{const r=z*m/2*1.9,q=h.grupp(g,x,y,zz),k=new T.Shape(),a=m*.95,n=z*4;for(let j=0;j<=n;j++){const f=j/n*6.28318,e=j%4<2?r+a:r-a*1.15,p=[Math.cos(f)*e,Math.sin(f)*e];j?k.lineTo(...p):k.moveTo(...p)}if(z>24)for(let j=0;j<5;j++){const f=j*1.2566,o=new T.Path();o.absarc(Math.cos(f)*r*.58,Math.sin(f)*r*.58,r*.2,0,Math.PI*2,false);k.holes.push(o)}
    const e=new T.ExtrudeGeometry(k,{depth:br,bevelEnabled:true,bevelSize:.004,bevelThickness:.006,bevelSegments:1,curveSegments:14});e.translate(0,0,-br/2);h.nat(e,h.mat(farg,{metalness:.75,roughness:.32}),0,0,0,q);const c=h.cyl(r*.22,r*.22,br*1.5,h.mat(0x2a333e,{metalness:.7,roughness:.35}),0,0,0,q);c.rotation.x=Math.PI/2;h.klot(.016,h.sken(0xffffff),r*.82,0,br/2+.008,q,8);return{q,r,z}};
  const R=z=>z*m/2*1.9,yA=2.2,x4=.55,x2=x4-(R(P.z3)+R(P.z4))*.86,y2=yA-(R(P.z3)+R(P.z4))*.51,d1=R(P.z1)+R(P.z2),x1=x2-d1*.62,y1=y2-d1*.785;
  const g1=hjul(P.z1,0xe0a92e,x1,y1,.02,.16),g2=hjul(P.z2,0x9fb0c2,x2,y2,.02,.14),g3=hjul(P.z3,0xe0a92e,x2,y2,.24,.18),g4=hjul(P.z4,0x7f95ad,x4,yA,.24,.12);[[g1,P.z1,1],[g2,P.z2,2],[g3,P.z3,3],[g4,P.z4,4]].forEach(([o,z,n])=>h.skylt(z+' kuggar',null,g,o.q.position.x+(n===1?-.25:n===3?.12:0),o.q.position.y+(n===4?o.r+.1:n===2?o.r+.08:n===3?-.12:-o.r-.12),n<3?.12:.4));
  const mot=h.grupp(g,x1,y1,-.4),mm=h.mat(0x2a63b8,{metalness:.4,roughness:.4});const c0=h.cyl(.21,.21,.6,mm,0,0,0,mot);c0.rotation.x=Math.PI/2;for(let j=0;j<10;j++){const q=h.lada(.03,.03,.5,mm,Math.cos(j*.628)*.215,Math.sin(j*.628)*.215,0,mot);q.rotation.z=j*.628}h.fas(.5,.06,.6,h.mat(0x2a333e),0,-.24,0,mot);
  const ram=h.mat(0x3d4854,{metalness:.5,roughness:.5});h.fas(2.6,.1,1.5,ram,-.05,.05,0);h.fas(.14,2.35,.12,ram,x4+.02,1.2,-.42);h.fas(.12,Math.max(.2,y2),.12,ram,x2,y2/2,-.42);const ax=h.cyl(.045,.045,.95,ram,x4,yA,-.25);ax.rotation.x=Math.PI/2;const ax2=h.cyl(.035,.035,.95,ram,x2,y2,-.05);ax2.rotation.x=Math.PI/2;h.fas(.3,Math.max(.1,y1-.3),.4,ram,x1,(y1-.24)/2,-.12);
  const tr=P.r/1e3*2.6,trum=h.grupp(g,x4,yA,.66),tc=h.cyl(tr,tr,.5,h.mat(0xb9442f,{metalness:.4,roughness:.4}),0,0,0,trum);tc.rotation.x=Math.PI/2;for(const z of[-.27,.27]){const q=h.cyl(tr*1.35,tr*1.35,.04,h.mat(0x7c2c1f),0,0,z,trum);q.rotation.x=Math.PI/2}for(let j=0;j<7;j++)h.nat(new T.TorusGeometry(tr+.008,.012,6,40),h.mat(0xd8c9a0),0,0,-.18+j*.06,trum);h.klot(.02,h.sken(0xffffff),tr*1.1,0,.295,trum,8);
  const lina=h.cyl(.011,.011,1,h.mat(0xd8c9a0),x4+tr,1,.66),last=h.grupp(g,x4+tr,0,.66),krok=h.cyl(.03,.03,.1,ram,0,.06,0,last);const lada=h.grupp(last);h.fas(.62,.5,.62,h.mat(0x9a6b3c,{roughness:.9}),0,-.27,0,lada);for(const y of[-.08,-.27,-.46])h.fas(.65,.05,.65,h.mat(0x6f4a27),0,y,0,lada,.01);const ls=h.skylt('',0xffc233,lada,0,-.72,.3);
  const pl=h.pil(F.g,'Tyngdkraft'),ps=h.pil(F.n,'Linkraft');Object.assign(s.m,{az:-.3,el:.12,av:8.6,y:1.35});s.minAsp=1;h.sol.position.set(-2,7,5);
  return{kraft:true,tid:()=>5.5,bild(t,x){const mv=Math.max(1,x??60),ok=mv<=mx*1.008,q=Math.max(0,t-.6),H=.95*h.mjuk(q/4.6),f=ok?H/tr:Math.min(.05,q*.1)+Math.sin(q*34)*.012*Math.min(1,q),a4=f,a3=-f*i2,a1=f*i;g4.q.rotation.z=a4;trum.rotation.z=a4;g3.q.rotation.z=a3+Math.PI/P.z3*(P.z4%2?0:1);g2.q.rotation.z=a3;g1.q.rotation.z=a1+Math.PI/P.z1;
    const y=.78+(ok?H:0),sk=.62+.38*Math.min(1.6,Math.cbrt(mv/mx));last.position.y=y;lada.scale.setScalar(sk*.8);lina.scale.y=yA-y-.1;lina.position.y=(yA+y+.1)/2;ls.text(h.tal(mv,0)+' kg');const w=[g.position.x+x4+tr,g.position.y+y-.2,1.0];pl.satt(...w,0,-.62*Math.min(1.7,mv/mx),0);ps.satt(w[0],g.position.y+y+.12,.7,0,.62*Math.min(1,mv/mx),0);
    return[['Last',h.tal(mv,0)+' kg'],['Trumman',ok?'snurrar':'står still'],['Lyfthöjd',ok?h.tal(H/2.6,2)+' m':'0 m']]}}};
})();

}catch(e){console.warn("lab3d: 40-teknik.js",e)}
try{
/* Samhällskunskap: riksdag (mandat), elpris (utbud och efterfrågan), inkomst (skatt och Gini). */
(()=>{const L=window.SPLAB;
L.def.riksdag=async(h,P)=>{const{s,g,T}=h,N=349,rad=9,r0=.82,dr=.145,stol=[],tr=h.mat(0x5a4636,{roughness:.75}),sum=P.s.reduce((a,b)=>a+b,0);g.position.set(0,.1,.75);
  let S=0;for(let i=0;i<rad;i++)S+=r0+i*dr;let kvar=N;for(let i=0;i<rad;i++){const r=r0+i*dr,n=i===rad-1?kvar:Math.round(N*r/S);kvar-=n;for(let j=0;j<n;j++)stol.push({v:Math.PI*(1-(j+.5)/n),r,y:.05+i*.085})}stol.sort((a,b)=>b.v-a.v||a.r-b.r);
  // läktarens trappsteg
  for(let i=0;i<rad;i++){const r=r0+i*dr-dr*.5,k=new T.Shape();k.absarc(0,0,r+dr,0,Math.PI,false);k.absarc(0,0,r,Math.PI,0,true);const e=new T.ExtrudeGeometry(k,{depth:.05+i*.085,bevelEnabled:false,curveSegments:40});e.rotateX(-Math.PI/2);h.nat(e,tr)}
  const pr=new T.Shape();[[-.045,0],[.045,0],[.045,.04],[-.02,.05],[-.035,.135],[-.055,.135]].forEach(([x,y],i)=>i?pr.lineTo(x,y):pr.moveTo(x,y));const e=new T.ExtrudeGeometry(pr,{depth:.085,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:1});e.translate(0,0,-.0425);const st=h.manga(e,h.mat(0xffffff,{roughness:.55}),N),FA=[0x3f7fd8,0xd8574a,0x3fa66b,0xb07be0,0xe08a3a];
  h.fas(.5,.2,.2,h.mat(0x7a5a3a),0,.1,-.1);h.fas(.16,.3,.14,h.mat(0x8d6a45),0,.15,.16);
  // partiernas platser i ordning från vänster
  const gr=[];let a=0;P.s.forEach((p,i)=>{const b=i===P.s.length-1?N:Math.round(P.s.slice(0,i+1).reduce((x,y)=>x+y,0)/sum*N);gr.push([a,b]);a=b});const parti=i=>gr.findIndex(([p,q])=>i>=p&&i<q),rt=r0+rad*dr;
  gr.forEach(([p,q],i)=>{const v=stol[(p+q)>>1].v;h.skylt('ABCDE'[i],FA[i],g,Math.cos(v)*(rt+.1),1.0,-Math.sin(v)*(rt+.1))});
  const mitt=h.lada(.012,1.35,rt-.35,h.sken(0xffc233,.22,{depthWrite:false}),0,.68,-(rt+.35)/2),ms=h.skylt('Hälften av platserna',0xffc233,g,0,1.62,-rt);
  const ut=h.grupp(g,0,0,.55),nk=Math.round((P.w+P.o)/100*N),rk=h.manga(new T.BoxGeometry(.05,.05,.05),h.mat(0x7b8794),nk,ut),us=h.skylt(`Under 4 %: ${h.tal(P.w+P.o,1)} % av rösterna`,0xff6b5c,ut,0,.02,.2);
  const vit=new T.Color(0xffffff),mork=new T.Color(0x222b36),c=new T.Color();Object.assign(s.m,{az:0,el:.5,av:8.6,y:.7});s.minAsp=1.24;h.sol.position.set(-3,7,4);
  const T1=2.2;return{tid:()=>5.2,bild(t,x){const n=Math.max(0,Math.min(N,Math.round((x??0)/sum*N))),reg=h.mjuk((t-T1-.5)/2)*n;
    stol.forEach((o,i)=>{const u=h.mjuk(t/T1*1.7-i/N*.7),lyft=x!=null&&i<reg;st.satt(i,Math.cos(o.v)*o.r,o.y+(1-u)*.5+(lyft?.055:0),-Math.sin(o.v)*o.r,Math.max(.001,u)*(lyft?1.12:1),o.v);c.set(FA[parti(i)]);if(x!=null&&t>T1+.4)lyft?c.lerp(vit,.28):c.lerp(mork,.72*h.mjuk((t-T1-.4)*2));st.farg(i,c)});
    for(let i=0;i<nk;i++){const u=h.mjuk(t*1.2-i/nk);rk.satt(i,(i%14-6.5)*.07,.03+(1-u)*.9+(i/14|0)*.052,0,Math.max(.001,u))}us.vis(t>1.2);const v=t>T1;mitt.visible=v;ms.vis(v);
    return[['Regeringen',x==null?'–':h.tal(x,1)+' % av rösterna'],['Platser',x==null?'–':String(Math.round(reg))],['Majoritet',x==null||t<T1+2.4?'–':n>=175?'ja':'nej']]}}};

L.def.elpris=async(h,P)=>{const{s,g,T}=h,k=P.k,sx=3.7/(k.vind[0]+k.vatten+k.karna+k.varme+k.gas),sy=2.15/P.c.gas,X0=-1.85;g.position.set(0,.1,0);
  const def=[['Vind',2,0xdfe7ef],['Vatten',P.c.vatten,0x2f86d6],['Kärnkraft',P.c.karna,0x57b98a],['Kraftvärme',P.c.varme,0xd9863b],['Gas',P.c.gas,0xc9473f]];h.fas(4.1,.1,1.5,h.mat(0x25303c,{roughness:.6}),0,-.05,0);
  const torn=def.map(([n,c,f],i)=>{const q=h.grupp(),H=Math.max(.06,c*sy),m=new T.MeshStandardMaterial({color:f,roughness:.4,metalness:.1,emissive:f,emissiveIntensity:0}),b=h.lada(1,H,.95,m,0,H/2,0,q),topp=h.grupp(q,0,H,0);return{q,b,m,H,f,topp,sk:h.skylt(n,f,topp,0,[1.12,.5,.5,.52,.42][i],i%2?.1:0)}});
  const vit=h.mat(0xf2f5f8,{roughness:.4}),grå=h.mat(0xb8c0c9,{roughness:.8}),blad=[];
  for(const dx of[-.18,.18]){const p=torn[0].topp;h.cyl(.012,.02,.72,vit,dx,.36,0,p,10);const b=h.grupp(p,dx,.72,.03);h.klot(.024,vit,0,0,0,b,10);for(let i=0;i<3;i++){const a=h.grupp(b);a.rotation.z=i*2.094;h.lada(.022,.27,.008,vit,0,.14,0,a)}blad.push(b)}
  {const p=torn[1].topp;h.profil([[-.3,0],[-.3,.3],[-.22,.3],[.02,0]],.8,grå,p);h.lada(.02,.26,.8,h.mat(0x3aa0e8,{roughness:.15}),-.31,.13,0,p)}
  {const p=torn[2].topp,q=[];for(let i=0;i<=12;i++){const y=i/12;q.push(new T.Vector2(.12+.07*(y-.7)**2*2,y*.38))}h.nat(new T.LatheGeometry(q,28),h.mat(0xe4e8ec,{roughness:.7,side:2}),0,0,0,p)}
  {const p=torn[3].topp;h.fas(.24,.16,.4,h.mat(0x8b3f2f),0,.08,0,p,.01);h.cyl(.03,.04,.42,grå,.05,.21,-.08,p,12)}
  const lag=h.klot(.07,h.sken(0xffb02e),0,.1,0,torn[4].topp,14);lag.scale.set(.8,1.7,.8);h.cyl(.09,.11,.06,grå,0,.03,0,torn[4].topp,16);
  const plan=h.lada(.018,2.75,1.25,h.sken(0x52d6ff,.26,{depthWrite:false}),0,1.37,0),ps=h.skylt('',0x52d6ff,plan,0,1.42,0),pris=h.lada(1,.016,.016,h.sken(0xffc233),0,0,.62),pp=h.skylt('Priset',0xffc233,g);
  Object.assign(s.m,{az:-.3,el:.2,av:9.2,y:1.42});s.minAsp=1.12;h.sol.position.set(-3,7,5);
  return{tid:x=>x?6:4.2,bild(t,x){const u=h.mjuk((t-1.3)/1.5),v=h.mix(k.vind[0],k.vind[1],u),br=[v,k.vatten,k.karna,k.varme,k.gas],D=P.D-(x||0)*h.mjuk((t-3.6)/1.6);let a=0,mi=0;torn.forEach((o,i)=>{const w=Math.max(.02,br[i])*sx;o.q.position.x=X0+a+w/2;o.b.scale.x=w*.97;const pa=a/sx<D-.015;if(pa&&br[i]>.01)mi=i;o.m.emissiveIntensity=pa?.42:0;o.m.color.set(o.f).multiplyScalar(pa?1:.35);const sk=Math.min(1,w/.5);o.topp.scale.setScalar(i?Math.max(.45,sk):Math.max(.35,sk));a+=w});
    blad.forEach((b,i)=>b.rotation.z=-(t*7-Math.max(0,t-1.3)*5*u)-i);lag.visible=mi===4;lag.scale.y=1.6+Math.sin(t*19)*.25;plan.position.x=X0+Math.max(0,D)*sx;ps.text(`Behov ${h.tal(D,1)} GW`);const px=plan.position.x-X0;pris.scale.x=Math.max(.01,px);pris.position.set(X0+px/2,torn[mi].H+.012,.62);pp.q.position.set(X0+.02,torn[mi].H+.12,.62);
    return[['Vind',h.tal(v,1)+' GW'],['Förbrukning',h.tal(D,1)+' GW'],['Gas behövs',mi===4?'ja':'nej']]}}};

L.def.inkomst=async(h,P)=>{const{s,g,T}=h,y=P.y,S=y.reduce((a,b)=>a+b,0),me=S/5,en=S/170,ch=2.05/Math.max(...y)*en,kx=i=>-1.5+i*.75,FA=[0xff8a5c,0xffb04a,0xffd24a,0xa7d95c,0x57c98a];g.position.set(0,.1,.35);
  h.fas(4.1,.1,1.5,h.mat(0x25303c,{roughness:.6}),0,-.05,.1);for(let i=0;i<5;i++)h.cyl(.29,.31,.05,h.mat(0x3a4756,{metalness:.5,roughness:.4}),kx(i),.025,0,g,36);
  // ett mynt = en 170-del av alla inkomster
  const n=y.map(v=>Math.round(v/en)),N=n.reduce((a,b)=>a+b,0),my=h.manga(new T.CylinderGeometry(.235,.235,ch*.86,26),h.mat(0xffffff,{metalness:.55,roughness:.32}),N);
  for(const i of[0,1,2,3,4]){const p=await h.fordon('person',FA[i]);p.position.set(kx(i)+.02,0,.52);p.scale.setScalar(.21);p.rotation.y=-Math.PI/2}h.skylt('Fattigaste femtedelen',FA[0],g,kx(0)+.2,-.12,.75);h.skylt('Rikaste femtedelen',FA[4],g,kx(4)-.1,-.12,.75);
  const G=h.grupp(g,-1.72,.95,-.75),W=1.5,gl=h.lada(W+.24,W+.24,.02,h.glas(0x16324a,.55),W/2,W/2,-.04,G);gl.castShadow=false;h.lada(W,.012,.012,h.sken(0x9fb4c8),W/2,0,0,G);h.lada(.012,W,.012,h.sken(0x9fb4c8),0,W/2,0,G);h.ror([h.V(0,0,0),h.V(W,W,0)],.007,h.sken(0xffffff,.55),G);h.skylt('Lika för alla',null,G,W*.42,W*.74,.02);const ls=h.skylt('Så är det nu',0x52d6ff,G,W*.78,W*.2,.02);
  const kn=Array.from({length:6},()=>h.klot(.026,h.sken(0x52d6ff),0,0,.01,G,10)),str=Array.from({length:5},()=>{const q=h.lada(1,.018,.018,h.sken(0x52d6ff),0,0,.01,G);return q});
  const lor=v=>{let a=0;const r=[0];v.forEach(q=>r.push((a+=q)/S));return r},gini=v=>{const l=lor(v);return .8-.4*(l[1]+l[2]+l[3]+l[4])},pott=h.cyl(.34,.26,.2,h.glas(0x9fd8ff,.3),0,1.0,.62,g,36),pk=h.skylt('Skatten',0xffc233,g,0,1.28,.62);
  Object.assign(s.m,{az:-.16,el:.2,av:9.1,y:1.3});s.minAsp=1.12;h.sol.position.set(-2,7,5);const cache={};
  const plan=x=>{if(cache.x===x)return cache;const q=Math.max(0,Math.min(100,x||0))/100,ta=n.map(v=>Math.round(v*q)),tot=ta.reduce((a,b)=>a+b,0),ut=[0,1,2,3,4].map(i=>Math.round((i+1)*tot/5)-Math.round(i*tot/5)),M=[];let p=0;for(let i=0;i<5;i++)for(let j=0;j<n[i];j++){const tx=j>=n[i]-ta[i];M.push({i,j,tx,p:tx?p++:0})}const till=[];for(let j=0;till.length<tot;j++)for(let i=0;i<5;i++)if(j<ut[i])till.push([i,n[i]-ta[i]+j]);return Object.assign(cache,{x,q,M,till,tot,efter:y.map(v=>v*(1-q)+me*q)})};
  return{tid:x=>x?5.2:2,bild(t,x){const{M,till,q,efter,tot}=plan(x),b=h.mjuk((t-3.9)/.9),nu=y.map((v,i)=>h.mix(v,efter[i],b));M.forEach((m,c)=>{let X=kx(m.i),Y=.06+ch*(m.j+.5),Z=0,sk=h.mjuk(t*2.4-m.j/90);if(m.tx){const a=h.mjuk((t-1.1-m.p/tot*.7)/.8),d=h.mjuk((t-2.9-m.p/tot*.9)/.9),pv=m.p*2.4,pr=.17*Math.sqrt((m.p%23)/23),py=.96+ch*.5*(m.p/9|0),[ti,tj]=till[m.p],bx=Math.cos(pv)*pr,bz=.62+Math.sin(pv)*pr;X=h.mix(h.mix(X,bx,a),kx(ti),d);Z=h.mix(h.mix(0,bz,a),0,d);Y=h.mix(h.mix(Y,py,a),.06+ch*(tj+.5),d)+Math.sin(a*Math.PI)*.25+Math.sin(d*Math.PI)*.2;const l=Math.max(0,a-d);sk=[1-.55*l,1,1-.55*l];if(d===1)m.i2=ti}my.satt(c,X,Y,Z,sk);my.farg(c,m.tx&&t>1.1?0xffd76a:FA[m.i])});
    const l=lor(nu);kn.forEach((k,i)=>k.position.set(i/5*W,l[i]*W,.01));str.forEach((k,i)=>{const dy=(l[i+1]-l[i])*W,dx=W/5;k.scale.x=Math.hypot(dx,dy);k.rotation.z=Math.atan2(dy,dx);k.position.set((i+.5)/5*W,(l[i]+l[i+1])/2*W,.01)});const vis=q>0&&t>1.1&&t<4.2;pott.visible=vis;pk.vis(vis);ls.text(q>0&&b>.5?'Efter skatten':'Så är det nu');
    return[['Skatt',h.tal((x||0),1)+' %'],['Fattigaste gruppen',h.tal(nu[0],1)+' tkr'],['Ginikoefficient',q>0&&b>.98?h.tal(gini(nu),2):'–']]}}};
})();

}catch(e){console.warn("lab3d: 50-samhalle.js",e)}
try{
/* Kemi och naturkunskap: knallgas (molekyler) och aker (energi i näringskedjan). */
(()=>{const L=window.SPLAB;
L.def.knallgas=async(h,P)=>{const{s,g,T}=h,nO=P.o/32,O2=9,R=1.12,H=2.35,tau=Math.PI*2;g.position.y=.32;
  const gl=h.cyl(R*1.08,R*1.08,H+.2,h.glas(0xbfe6ff,.13),0,H/2,0,g,64);gl.renderOrder=6;for(const y of[-.12,H+.12])h.cyl(R*1.16,R*1.16,.1,h.mat(0x4a5868,{metalness:.8,roughness:.28}),0,y,0,g,56);for(let i=0;i<4;i++){const a=i*tau/4+.6;h.cyl(.025,.025,H+.2,h.mat(0x8593a3,{metalness:.8,roughness:.3}),Math.cos(a)*R*1.12,H/2,Math.sin(a)*R*1.12,g,10)}
  h.ror([h.V(R*1.6,.55,0),h.V(R*1.25,.6,0),h.V(R*.95,.62,0)],.03,h.mat(0xc98a3a,{metalness:.7,roughness:.3}));const gn=h.klot(.05,h.sken(0xfff2c0),R*.9,.62,0,g,12),fl=h.klot(1,h.sken(0xffa63d,.6,{blending:T.AdditiveBlending,depthWrite:false}),0,H/2,0,g,24),lj=new T.PointLight(0xffa050,0,8);lj.position.set(0,H/2,0);g.add(lj);
  const max=60,mO=h.mat(0xe2463a,{roughness:.28}),mH=h.mat(0xf4f7fb,{roughness:.28}),iO=h.manga(new T.SphereGeometry(.125,20,14),mO,O2*2),iH=h.manga(new T.SphereGeometry(.08,18,12),mH,max*2);
  // platser: jämnt spridda i cylindern med gyllene vinkeln, vandrar mjukt med tiden
  const pl=(i,n,t,y0,y1,sd)=>{const v=i*2.39996+sd,r=R*.82*Math.sqrt((i+.5)/n),f=(i*.61803+sd*.37)%1;return[Math.cos(v)*r+Math.sin(t*(.9+f)+i*2.1)*.1,y0+(y1-y0)*f+Math.sin(t*(1.1+f*.7)+i)*.12,Math.sin(v)*r+Math.cos(t*(1+f*.5)+i*1.3)*.1]},T0=2.1,TR=1.0;
  Object.assign(s.m,{az:.3,el:.14,av:8.4,y:1.5});s.minAsp=.95;h.sol.position.set(-3,7,4);h.klot(.1,mO,-R*1.72,H*.9,0);h.skylt('Syre',0xe2463a,g,-R*1.4,H*.9,0);h.klot(.07,mH,-R*1.72,H*.76,0);h.skylt('Väte',0xf4f7fb,g,-R*1.4,H*.76,0);
  const fot=h.skylt('',0xffc233,g,0,-.42,R);return{tid:()=>5.2,bild(t,x){const nH=Math.max(0,x??0)/2.02,kv=nH/nO/2,pa=Math.abs(kv-1)<.02?O2:Math.max(0,Math.round(O2*kv)+(Math.round(O2*kv)===O2?Math.sign(kv-1):0)),H2=Math.min(max,pa*2),rea=Math.min(O2,H2/2),nr=Math.floor(rea),u=h.mjuk((t-T0)/TR),e=t-T0,nv=nr*2,sj=h.mjuk((t-T0-.6)/1.8);
    const vatt=j=>{const p=pl(j,Math.max(1,nv),t,.15,H-.2,1.3);p[1]=h.mix(p[1],.12+(p[1]/H)*.75,sj);return p},vv=j=>j*1.7+t*.8;
    for(let i=0;i<O2;i++){const c=pl(i,O2,t*1.2,.2,H-.2,0),a=i*1.9+t*1.5,re=i<nr;for(const k of[0,1]){const d=k?.085:-.085,p=[c[0]+Math.cos(a)*d,c[1]+Math.sin(a*.7)*d,c[2]+Math.sin(a)*d];if(re){const w=vatt(i*2+k);for(let q=0;q<3;q++)p[q]=h.mix(p[q],w[q],u)}iO.satt(i*2+k,...p)}}
    for(let i=0;i<max;i++){const fin=i<H2;if(!fin){iH.satt(i*2,0,-50,0);iH.satt(i*2+1,0,-50,0);continue}const c=pl(i,H2,t*1.6,.15,H-.15,2.7),a=i*2.3+t*2.2,re=i<nr*2;for(const k of[0,1]){const d=k?.055:-.055,p=[c[0]+Math.cos(a)*d,c[1]+Math.sin(a*.8)*d,c[2]+Math.sin(a)*d];if(re){const w=vatt(i),f=vv(i)+(k?1.82:0);w[0]+=Math.cos(f)*.125;w[1]+=Math.sin(f)*.125;for(let q=0;q<3;q++)p[q]=h.mix(p[q],w[q],u)}iH.satt(i*2+k,...p)}}
    gn.visible=t>T0-.35&&t<T0+.1;const b=e>0&&nr?Math.max(0,1-e/.75):0;fl.visible=b>0;fl.scale.setScalar(.25+Math.min(1,e*3.4)*.95);fl.material.opacity=b*.65;lj.intensity=b*26;
    const kH=H2-nr*2,kO=O2-nr,kl=t>T0+TR;fot.vis(kl&&x!=null);fot.text(kH>0?'Vätgas blev över':kO>0?'Syrgas blev över':'Bara vatten kvar');
    return[['Vätgas i',x==null?'–':h.tal(x,2)+' g'],['Syrgas i',h.tal(P.o,0)+' g'],['Kvar efteråt',!kl?'–':kH>0?'vätgas':kO>0?'syrgas':'inget']]}}};

L.def.aker=async(h,P)=>{const{s,g,T}=h,W=3.9,DJ=1.75,kol=26,rk=10;g.position.set(0,.1,0);h.fas(W+.2,.16,DJ+.1,h.mat(0x5b3f2a,{roughness:1}),0,-.04,-.75);h.fas(W+.2,.1,1.25,h.mat(0x3a6b46,{roughness:1}),0,-.05,.86);
  // grödan: varje strå är tre korsade blad, ihopslagna till en form
  const sp=new T.ConeGeometry(.045,.3,5);sp.translate(0,.15,0);const gr=h.manga(sp,h.mat(0xffffff,{roughness:.9,flatShading:true}),kol*rk),pos=[];for(let i=0;i<kol;i++)for(let j=0;j<rk;j++)pos.push([-W/2+.1+i*(W-.2)/(kol-1),-.75-DJ/2+.14+j*(DJ-.28)/(rk-1),i/(kol-1)]);
  const kor=[],vit=h.mat(0xf3efe6,{roughness:.9}),svart=h.mat(0x2a2623,{roughness:.9}),ros=h.mat(0xe0a79b);for(let i=0;i<6;i++){const k=h.grupp(g,0,0,0),b=h.grupp(k,0,.2,0);h.fas(.34,.17,.16,vit,0,0,0,b,.05);h.fas(.12,.175,.165,svart,.03,.004,0,b,.05);h.fas(.12,.11,.1,vit,.22,.06,0,b,.03);h.fas(.05,.07,.09,ros,.285,.04,0,b,.02);for(const z of[-.07,.07])h.lada(.02,.02,.05,svart,.2,.12,z,b);for(const x of[-.12,.12])for(const z of[-.055,.055])h.lada(.035,.14,.035,vit,x,-.13,z,b);h.lada(.012,.13,.012,svart,-.175,-.02,0,b);kor.push(k)}
  const kr=new T.CapsuleGeometry(.036,.075,4,10),hu=new T.SphereGeometry(.032,12,9),pk=h.manga(kr,h.mat(0xffffff,{roughness:.6}),100),ph=h.manga(hu,h.mat(0xf0c8a8,{roughness:.7}),100),pp=i=>[-W/2+.16+(i%25)*(W-.32)/24,.98+(i/25|0)*.13];
  const sv=h.skylt('Mat till människor',0xffd24a,g,0,.62,-.75),sf=h.skylt('Foder till djur',0x7fd06a,g,0,.62,-.75),so=h.skylt('Ledig mark',null,g,0,.35,-.75),sm=h.skylt('',0xffc233,g,0,-.12,1.75);Object.assign(s.m,{az:-.22,el:.36,av:8.6,y:.42});s.minAsp=1.12;h.sol.position.set(-3,6,4);
  return{tid:()=>5,bild(t,x){const m=Math.max(0,Math.min(100,x??0))/100,beh=P.e*(1+9*m)*100,matta=Math.min(100,Math.floor(P.E/(P.e*(1+9*m))+1e-6)),anv=Math.min(1,beh/P.E),fo=anv*10*m/(1+9*m),va=anv-fo,vax=h.mjuk(t/1.6);
    gr.count=pos.length;pos.forEach(([X,Z,f],i)=>{const v=f<=va+1e-6,o=f<=anv+1e-6,u=h.mjuk(vax*1.6-f*.6);gr.satt(i,X,.04,Z,[1,Math.max(.02,u*(v?1:o?.72:.12)),1],i*1.7);gr.farg(i,v?0xe9b949:o?0x63b04c:0x6d5a3c)});
    const nk=m>0?Math.max(1,Math.round(m*10)>6?6:Math.round(m*8)):0;kor.forEach((k,i)=>{const u=h.mjuk((t-1.5-i*.12)/.6);k.visible=i<nk&&u>.01;k.scale.setScalar(Math.max(.01,u)*1.15);k.position.set(-1.55+i*.62,Math.abs(Math.sin(t*3+i))*.012,.5);k.rotation.y=i%2?.35:-.25});
    const fram=h.mjuk((t-2.4)/2)*100;let lj=0;for(let i=0;i<100;i++){const [X,Z]=pp(i),pa=i<Math.min(matta,fram);if(pa)lj++;const y=.075+(pa?.02+Math.abs(Math.sin(t*4+i))*.012:0);pk.satt(i,X,y,Z);ph.satt(i,X,y+.1,Z);pk.farg(i,pa?0xffc233:0x4b5765);ph.farg(i,pa?0xf6cfae:0x6d7680)}
    sv.vis(t>1&&va>.06);sf.vis(t>1&&fo>.06);so.vis(t>1&&anv<.86);sv.q.position.x=-W/2+va*W/2;sf.q.position.x=-W/2+(va+fo/2)*W;so.q.position.x=-W/2+(1+anv)/2*W;sm.vis(t>2.5&&x!=null);sm.text(`${lj} av 100 är mätta`);
    return[['Kött i maten',h.tal(m*100,1)+' %'],['Mätta',t<2.4?'–':lj+' av 100'],['Åkern',anv>.995?'helt utnyttjad':'har mark över']]}}};
})();

}catch(e){console.warn("lab3d: 60-natur.js",e)}
SPLAB.filer={"fordon.glb": "city/fordon-glb-977faaca24.json"};SPLAB.byte={"fordon.glb": 228707};
