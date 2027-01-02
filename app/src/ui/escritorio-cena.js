/* v5.39: a sala do escritório da PrintAR em 3D (three.js), usada pela tela Comando.
   Só desenha: recebe os dados prontos (dados()), avisa em que objeto a pessoa clicou (onAbre) e move a câmera (vai()).
   Economia: só redesenha quando algo muda; parada, não gasta processador. */
import { criarFil } from "./fil-3d.js";
import { ISO_SHAPES as FORMAS } from "./comando-pecas.jsx";
let baixando=null;
export const carregarThree=()=>window.THREE?Promise.resolve(window.THREE):baixando||(baixando=new Promise((ok,no)=>{const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";s.onload=()=>window.THREE?ok(window.THREE):no(new Error("3D"));s.onerror=()=>{baixando=null;s.remove();no(new Error("3D"));};document.head.appendChild(s);}));
/* op: canvas, pontos (div), area() -> espaço ocupado pelos painéis, cel() -> é celular?, parado (sem animação), janela()/linha() -> elementos da janelinha,
   mapa() -> {img,caixa}, onAbre(setor,item,ponto), onDica(texto|null,x,y) */
export function criarEscritorio(T,op){
const cel=op.cel,area=op.area,calmo=op.parado; /* como no Comando clássico: não segue o "reduzir movimento" do Windows, só a opção em Configurações → Aparência */
const N=(v,c=0)=>v.toLocaleString("pt-BR",{maximumFractionDigits:c});
let D={fil:[],imp:[],tar:[],cli:[],tv:null,fila:0,espera:null,site:null,humor:"neutro"},W=10,Hh=10,mapaVelho=true,caixasFila=[],morto=false,raf=0,sel={id:"geral",item:null},ancora=null;
const pr=(i)=>D.imp[i]&&D.imp[i].on?D.imp[i]:null;
const rd=new T.WebGLRenderer({canvas:op.canvas,antialias:true,alpha:true});
rd.outputEncoding=T.sRGBEncoding;rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFSoftShadowMap;rd.shadowMap.autoUpdate=false;rd.localClippingEnabled=true;
const cena=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,120);
const cor=(h)=>new T.Color(h).convertSRGBToLinear(),mc={};
const M=(h,r=.7,m=0,o={})=>{const k=h+r+m+JSON.stringify(o);return mc[k]||(mc[k]=new T.MeshStandardMaterial({color:cor(h),roughness:r,metalness:m,...o}));};
const luzC=M("#fff"),gc={};
{const s=new T.Scene();s.background=cor("#9aa5a6");const b=(x,y,z,w,h,d,i)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(i,i,i)}));m.position.set(x,y,z);s.add(m);};b(0,9,0,8,.2,8,5);b(9,3,0,.2,6,8,2);b(0,3,9,8,6,.2,1.6);b(0,-6,0,20,.2,20,.5);const p=new T.PMREMGenerator(rd);cena.environment=p.fromScene(s,.03).texture;}
const G=(w,h,d,r)=>{const k=[w,h,d,r].join();if(gc[k])return gc[k];const g=new T.BoxGeometry(w,h,d,5,5,5),p=g.attributes.position,n=g.attributes.normal,H=[w/2,h/2,d/2],v=[0,0,0];r=Math.min(r,...H.map((x)=>x*.98));
 for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)],o=[0,0,0];q.forEach((c,a)=>{const s=Math.round((c/H[a]+1)*2.5),f=[0,.35,1][Math.min(s,5-s)],sg=s<2.5?-1:1;v[a]=sg*(H[a]-r*f);o[a]=v[a]-sg*Math.min(H[a]-r,Math.abs(v[a]));});
  const l=Math.hypot(...o)||1;p.setXYZ(i,...v.map((c,a)=>c-o[a]+o[a]/l*r));n.setXYZ(i,o[0]/l,o[1]/l,o[2]/l);}
 return gc[k]=g;};
const add=(p,geo,mat,x,y,z,s=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=!!s;m.receiveShadow=true;p.add(m);return m;};
const B=(p,w,h,d,x,y,z,mat,r=.04,s=1)=>add(p,G(w,h,d,r),mat,x,y,z,s);
const C=(p,r1,r2,h,x,y,z,mat,n=28)=>add(p,new T.CylinderGeometry(r1,r2,h,n),mat,x,y,z);
const picks=[];
const grupo=(id,item,x=0,y=0,z=0,ry=0)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;g.userData={id,item,b:g.position.clone(),sai:0};cena.add(g);picks.push(g);return g;};
const tela=(w,h,fn)=>{const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d"),t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;const o={t,go(){x.clearRect(0,0,w,h);fn(x,w,h);t.needsUpdate=true;suja();}};telas.push(o);return o;};
const telas=[];let ate=0;const suja=(ms=80)=>{ate=Math.max(ate,performance.now()+ms);};
const F=(x,t,px,py,s,c,w=600,al="left",max)=>{x.font=`${w} ${s}px 'Space Grotesk',Inter,sans-serif`;x.fillStyle=c;x.textAlign=al;x.textBaseline="alphabetic";if(max)while(x.measureText(t).width>max&&t.length>3)t=t.slice(0,-2).trimEnd()+"…";x.fillText(t,px,py);};
const RR=(x,a,b,w,h,r,c)=>{x.fillStyle=c;x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.fill();};
const plano=(p,w,h,tex,x,y,z,ry=0,brilha=1)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),brilha?new T.MeshBasicMaterial({map:tex}):new T.MeshStandardMaterial({map:tex,roughness:.8}));m.position.set(x,y,z);m.rotation.y=ry;m.receiveShadow=!brilha;p.add(m);return m;};
/* materiais */
const mPar=M("#E9E8E3",.95,0,{name:"par"}),mChao=M("#DEDEDB",.45,0,{name:"chao"}),mBase=M("#A9A296",.9,0,{name:"base"}),aco=M("#C9CFCF",.35,.6),aco2=M("#8C9799",.4,.6),preto=M("#1D2527",.5,.1),teal=M("#11908D",.5,.1),lar=M("#EE7520",.55),branco=M("#F7F5F0",.6),mad=M("#C9A777",.8),mad2=M("#8E5E33",.7),kraft=M("#C99C66",.9);
/* ---------- sala ---------- */
const sala=new T.Group();cena.add(sala);const H=5.8;
B(sala,14.6,.5,12.6,0,-.25,0,mBase,.12);B(sala,14.1,.06,12.1,0,.01,0,mChao,.02,0);
{const j=tela(1536,1320,(x,w,h)=>{let a=7;const rn=()=>(a=(a*16807)%2147483647)/2147483647;const n=14,q=w/n;for(let i=0;i<n;i++)for(let k=0;k<h/q;k++){x.fillStyle=`rgba(110,116,122,${rn()*.09})`;x.fillRect(i*q,k*q,q,q);x.strokeStyle="rgba(120,126,132,.22)";x.lineWidth=2;for(let m=0;m<3;m++){x.beginPath();let u=i*q+rn()*q,v=k*q+rn()*q;x.moveTo(u,v);for(let c=0;c<4;c++){u=Math.max(i*q,Math.min(i*q+q,u+(rn()-.5)*50));v=Math.max(k*q,Math.min(k*q+q,v+(rn()-.5)*50));x.lineTo(u,v);}x.stroke();}}x.strokeStyle="rgba(95,98,100,.6)";x.lineWidth=4;for(let i=0;i<=n;i++){x.beginPath();x.moveTo(i*q,0);x.lineTo(i*q,h);x.moveTo(0,i*q);x.lineTo(w,i*q);x.stroke();}});const m=new T.Mesh(new T.PlaneGeometry(14.1,12.1),new T.MeshBasicMaterial({map:j.t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.045;sala.add(m);}
B(sala,.25,H,12.35,-7.12,H/2,-.12,mPar,.05);B(sala,14.35,H,.25,.05,H/2,-6.12,mPar,.05);
B(sala,.06,.32,12,-6.97,.2,0,teal,.02,0);B(sala,14,.32,.06,0,.2,-5.97,teal,.02,0);
/* tapete com a marca */
{const im=new Image(),t=tela(1400,560,(x,w,h)=>{RR(x,0,0,w,h,44,"#14A6A4");RR(x,12,12,w-24,h-24,34,"#0B1F22");x.strokeStyle="#EE7520";x.lineWidth=5;x.beginPath();x.rect(38,38,w-76,h-76);x.stroke();if(im.naturalWidth){const lw=w-220,lh=lw*im.naturalHeight/im.naturalWidth;x.imageSmoothingQuality="high";x.drawImage(im,110,(h-lh)/2+8,lw,lh);}});im.onload=()=>{if(!morto)t.go();};im.src=op.logo||"";
const m=new T.Mesh(new T.PlaneGeometry(5.5,2.2),new T.MeshStandardMaterial({map:t.t,transparent:true,roughness:1}));m.rotation.x=-Math.PI/2;m.position.set(-1.15,.06,2.55);m.receiveShadow=true;sala.add(m);}
/* ---------- porta-palete ---------- */
const RX=-5.95,RZ=2.75,RL=5.7,RD=1.7,N1=.55,N2=2.0,N3=4.25,fer=M("#23272C",.5,.35);
const furos=tela(32,512,(x,w,h)=>{x.fillStyle="#23272C";x.fillRect(0,0,w,h);x.fillStyle="#8E949A";for(let i=0;i<17;i++){x.save();x.translate(i%2?21:11,16+i*30);x.rotate(i%2?-.45:.45);x.fillRect(-3,-8,6,16);x.restore();}});
const coluna=(g,x,z,h)=>{B(g,.17,h,.17,x,h/2,z,fer,.015);if(x>0)plano(g,.15,h-.05,furos.t,x+.088,h/2,z,Math.PI/2,0);const p=plano(g,.15,h-.05,furos.t,x,h/2,z+.088,0,0);B(g,.28,.05,.28,x,.05,z,fer,.01);};
const trave=(g,x1,y1,x2,y2,z)=>{const m=B(g,.07,Math.hypot(x2-x1,y2-y1),.05,(x1+x2)/2,(y1+y2)/2,z,fer,.01);m.rotation.z=Math.atan2(x1-x2,y2-y1);};
const tampo=(g,y,L,z=0)=>{for(const x of[-RD/2,RD/2])B(g,.1,.24,L,x,y-.13,z,fer,.015);B(g,RD-.06,.05,L-.1,0,y-.02,z,mad,.01);};
{const g=grupo("mat","rack",RX,0,RZ);for(const z of[-RL/2,RL/2]){for(const x of[-RD/2,RD/2])coluna(g,x,z,N3+.12);[[.75,2.0],[2.0,3.1],[3.1,4.1]].forEach(([a,b],i)=>trave(g,i%2?.75:-.75,a,i%2?-.75:.75,b,z));}
for(const y of[N1,N2,N3])tampo(g,y,RL);
/* coisas do andar de baixo, como na foto */
const cxp=(z,x,w,h,d,y,m)=>{B(g,d,h,w,x,N1+y+h/2,z,m,.02);B(g,.012,h*.45,w*.6,x+d/2+.004,N1+y+h*.55,z,branco,.004,0);};
[[M("#1E2023",.5)],[kraft],[M("#1E2023",.5)],[M("#4B3566",.6)],[kraft]].forEach(([m],i)=>cxp(1.05,.15,.72,.19,.75,i*.195,m));cxp(.12,.2,.62,.62,.7,0,M("#12919E",.6));B(g,.7,.03,.3,.2,N1+.75,-.28,kraft,.01).rotation.x=.9;
B(g,.95,.3,.95,.15,N1+.15,2.05,M("#7FA9D8",.5),.14);cxp(-1.0,.05,.9,.75,1,0,kraft);cxp(-2.05,.05,.8,.55,1,0,branco);cxp(-2.0,.05,.6,.32,.7,.55,kraft);}
/* formatos do Comando clássico: a parte redonda vem com r, a parte quadrada com hw (meia largura) e hd (meia profundidade) */
const secao=(sh,t)=>sh.at(t).map((q)=>({k:q.k,x:q.x||0,z:q.y||0,r:q.k=="b"?q.hw:q.r,d:q.k=="b"?q.hd:q.r}));
/* ---------- impressoras ---------- */
const tubo=(g,ps,m)=>{const t=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ps.map((p)=>new T.Vector3(...p))),24,.016,6),m);g.add(t);return t;};
const gDisco=new T.CircleGeometry(1,26),gQuad=new T.PlaneGeometry(2,2);
const imps=[0,1].map((i)=>{const g=grupo("imp","imp"+i,RX+.02,N2+.01,RZ+(i?.02:1.83),Math.PI/2),cz=M("#ECEDEA",.45,.05),tr=M("#B9BEC0",.4,.4),es=M("#23282B",.45,.2);
B(g,1.3,.2,1.3,0,.11,.05,cz,.09);
const mesa=new T.Group();g.add(mesa);B(mesa,1.02,.045,1.0,0,.33,0,es,.02);B(mesa,.98,.02,.96,0,.36,0,M("#30373A",.75),.01);B(mesa,.3,.02,.1,0,.36,.52,es,.01,0);
for(const s of[-1,1])B(g,.12,1.3,.14,s*.66,.78,-.18,tr,.02);B(g,1.46,.1,.14,0,1.42,-.18,cz,.03);
const port=new T.Group();g.add(port);B(port,1.62,.09,.1,0,0,-.05,tr,.02);for(const s of[-1,1])B(port,.2,.22,.24,s*.72,0,-.08,cz,.04);
const cab=new T.Group();port.add(cab);B(cab,.27,i?.3:.4,.25,0,.03,.1,cz,.05);if(i){const c=C(cab,.08,.08,.03,0,.04,.235,es,20);c.rotation.x=Math.PI/2;}else B(cab,.17,.2,.02,0,.08,.23,es,.01);C(cab,.02,.05,.09,0,-.2,.1,M("#C9A24B",.3,.8),12);
/* visor separado, na frente à direita */
const vd=new T.Group();vd.position.set(.78,.22,.62);vd.rotation.x=-.55;g.add(vd);B(vd,.44,.32,.05,0,0,0,es,.03);const vis=tela(200,130,(x,w,h)=>{const j=pr(i);x.fillStyle="#071E20";x.fillRect(0,0,w,h);F(x,j?Math.floor(j.pct)+"%":(D.imp[i]&&D.imp[i].fila?"NA FILA":"LIVRE"),w/2,h/2+16,j?58:D.imp[i]&&D.imp[i].fila?36:44,j?"#5FE8E3":"#B9D6D4",700,"center");});plano(vd,.38,.26,vis.t,0,0,.03);
const rolos=[],rolo=(p,x,y,z,h)=>{const s=new T.Group();s.position.set(x,y,z);p.add(s);const e=new T.Group();e.rotation.z=Math.PI/2;s.add(e);for(const a of[-1,1]){C(e,.25,.25,.025,0,a*.085,0,es);for(let k=0;k<3;k++)C(e,.055,.055,.03,Math.cos(k*2.094)*.14,a*.087,Math.sin(k*2.094)*.14,cz,12);}const m=new T.MeshStandardMaterial({color:cor(h),roughness:.5});C(e,.2,.2,.15,0,0,0,m);rolos.push({s,m,h});return s;};
const tb=M("#F4F6F5",.4);
const tubos=[],tuboVivo=(ps)=>{const t=tubo(g,ps,tb),q=t.geometry.attributes.position;q.usage=T.DynamicDrawUsage;t.frustumCulled=false;tubos.push({q,b:q.array.slice(),n:7,u:25});};
if(!i){for(const s of[-1,1]){B(g,.09,.42,.09,s*.62,1.62,-.18,cz,.02);}B(g,1.5,.05,.05,0,1.78,-.18,tr,.02);rolo(g,-.52,1.78,-.18,"#14A6A4");rolo(g,.5,1.78,-.18,"#B8672E");rolo(g,-.78,1.78,-.18,"#F2F2EE");rolo(g,.76,1.78,-.18,"#1D2023");
 [-.52,.5,-.78,.76].forEach((x,k)=>tuboVivo([[x,1.98,-.1],[x*.6,2.1,.05],[x*.2+.03*k,1.7,.2],[0,1.15,.1]]));}
else{/* ACE: caixa escura de 4 carretéis, ao lado */const a=new T.Group();a.position.set(1.93,0,0);g.add(a);B(a,1.62,.42,1.2,0,.24,0,M("#2B2F33",.45,.2),.09);B(a,1.6,.4,1.18,0,.62,0,new T.MeshStandardMaterial({color:cor("#4C5560"),roughness:.15,metalness:.1,transparent:true,opacity:.42}),.12,0);["#14A6A4","#6D4AA8","#F2F2EE","#EE7520"].forEach((c,k)=>rolo(a,-.54+k*.36,.55,0,c));B(a,.34,.09,.02,.1,.3,.605,branco,.01,0);tuboVivo([[1.2,.6,-.45],[.85,1.15,-.35],[.4,1.3,0],[0,1.05,.1]]);tuboVivo([[1.2,.55,-.4],[.95,1.0,-.3],[.45,1.2,0],[.03,1.05,.1]]);}
/* peça crescendo camada por camada, com as mesmas formas e cores do Comando clássico (chaveiros, cruz, bola, estátua, vaso) */
const pc=new T.Group();mesa.add(pc);pc.position.set(0,.372,.1);const corte=new T.Plane(new T.Vector3(0,-1,0),0),fant=new T.MeshBasicMaterial({color:cor("#3FD1CE"),transparent:true,opacity:.26,depthWrite:false});
let forma=null,topos=null;const E3=.0059;
const monta=(j)=>{pc.children.slice().forEach((o)=>{pc.remove(o);o.traverse((q)=>{if(q.geometry&&q.geometry!==gDisco&&q.geometry!==gQuad)q.geometry.dispose();if(q.material&&q.material!==fant)q.material.dispose();});});
const sh=FORMAS[j.forma]||FORMAS.vaso,S=Math.min(1.6,132/sh.H)*E3,H=sh.H*S,cs=j.cores&&j.cores.length?j.cores:[j.cor],n=cs.length,P0=[];
const N0=36;secao(sh,.5).forEach((_,k)=>{P0.push(k);for(let c=0;c<=n;c++){const fim=c==n,A=Math.round((fim?0:c/n)*N0),Z=Math.round((fim?1:(c+1)/n)*N0),m=fim?fant:new T.MeshStandardMaterial({color:cor(cs[c]),roughness:.5,emissive:cor(cs[c]),emissiveIntensity:.12,clippingPlanes:[corte],side:T.DoubleSide});
const q=(l)=>secao(sh,(Math.min(N0-1,l)+.5)/N0)[k],poe=(g,o)=>{const a=new T.Mesh(g,m);a.castShadow=!fim;a.position.copy(o);pc.add(a);};
for(let l=A;l<Z;){const a=q(l);if(a.k=="b"){poe(new T.BoxGeometry(2*a.r*S,H/N0*(fim?1:.93),2*a.d*S),new T.Vector3(a.x*S,(l+.5)*H/N0,a.z*S));l++;continue;}
/* trecho redondo inteiro numa malha só, com as camadas marcadas */
const pts=[];let e=l;for(;e<Z&&q(e).k!="b";e++){const u=q(e).r*S;pts.push(new T.Vector2(u,e*H/N0),new T.Vector2(u*(fim?1:.965),(e+.8)*H/N0));}pts.push(new T.Vector2(q(e-1).r*S,e*H/N0));poe(new T.LatheGeometry(pts,26),new T.Vector3(a.x*S,0,a.z*S));l=e;}}});
topos=P0.map(()=>{const o=new T.Mesh(gDisco,new T.MeshStandardMaterial({roughness:.5}));o.rotation.x=-Math.PI/2;pc.add(o);return o;});forma={sh,S,H,cs};};
/* ponto quente do bico */
const bt=tela(64,64,(x)=>{const q=x.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,"rgba(255,255,255,1)");q.addColorStop(.35,"rgba(255,190,90,.85)");q.addColorStop(1,"rgba(255,120,20,0)");x.fillStyle=q;x.fillRect(0,0,64,64);});
const brasa=new T.Sprite(new T.SpriteMaterial({map:bt.t,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));brasa.position.set(0,-.24,.12);brasa.visible=false;cab.add(brasa);
const led=B(g,1.2,.025,.025,0,1.36,-.1,M("#DFFFFD",.4,0,{emissive:cor("#36E0DB"),emissiveIntensity:.0,name:"led"+i}),.01,0);
const leva=(dx,dy)=>{tubos.forEach(({q,b,n,u})=>{const a=q.array;for(let k=0;k<u;k++){const t=k/(u-1),w=t*t*(3-2*t);for(let m=0;m<n;m++){const o=(k*n+m)*3;a[o]=b[o]+dx*w;a[o+1]=b[o+1]+dy*w;}}q.needsUpdate=true;});};
const o={g,cab};let chave="";
/* t em segundos; null = parada na posição certa */
o.mexe=(t)=>{const j=pr(i);if(!j||!forma)return;const{sh,S,H,cs}=forma,p=Math.max(.02,Math.min(1,j.pct/100)),h=H*p,viva=t!=null&&p<1,ps=secao(sh,Math.min(.999,p)),ph=(t||0)*2*Math.PI*.9,xs=ps.map((q)=>q.x*S),rr=Math.max(...ps.map((q)=>q.r*S)),mx=Math.max(...xs),mn=Math.min(...xs);
const dx=p>=1?-.42:(mx+mn)/2+((mx-mn)/2+rr*.85)*Math.cos(ph),bz=viva?-rr*.75*Math.sin(ph*(ps.length>1?3:1)):0;
port.position.y=p>=1?1.34:.61+h;cab.position.x=dx;mesa.position.z=bz;corte.constant=N2+.01+.372+h;
topos.forEach((o,k)=>{const q=ps[Math.min(k,ps.length-1)],r=q.r*S,c=cs[Math.min(cs.length-1,Math.floor(p*cs.length))];o.position.set(q.x*S,h+.002,q.z*S);o.scale.set(r,q.d*S,1);o.geometry=q.k=="b"?gQuad:gDisco;o.material.color.copy(cor(c));o.visible=p<1;});
const k=.75+.25*Math.sin((t||0)*9);brasa.visible=p<1;brasa.scale.setScalar(.24+.1*k);led.material.emissiveIntensity=t==null?1.2:.8+.7*(.5+.5*Math.sin(t*2.6));
if(viva)rolos.forEach((q,n)=>{if(n==Math.min(cs.length-1,Math.floor(p*cs.length)))q.s.rotation.x=t*1.1;});
leva(dx,port.position.y-.95);};
o.par=()=>{const j=pr(i),c=j?(j.forma||"vaso")+(j.cores||[j.cor]).join():"";pc.visible=!!j;if(j&&c!==chave)monta(j);chave=c;rolos.forEach((q,n)=>q.m.color.copy(cor(j&&(j.cores||[])[n]||q.h)));
if(j)o.mexe(null);else{port.position.y=.95;cab.position.x=.3;mesa.position.z=0;brasa.visible=false;led.material.emissiveIntensity=0;leva(.3,0);}vis.go();};return o;});
/* ---------- caixas de filamento (uma por carretel cadastrado) ---------- */
let cxs=[],assina="";
const caixas=()=>{const a=JSON.stringify(D.fil);if(a===assina)return;assina=a;const velho=new Map(cxs.map((g)=>[g.userData.item,g]));
cxs.forEach((g)=>{cena.remove(g);picks.splice(picks.indexOf(g),1);g.userData.tx.dispose();telas.splice(telas.indexOf(g.userData.tl),1);});
/* caixas em pé, como livros: 20 por fileira, até 3 fileiras; com mais de 60 elas afinam */
const nc=Math.max(20,Math.ceil(D.fil.length/3)),lz=5.65/nc,alt=.66;
cxs=D.fil.map((f,i)=>{const c=i%nc,l=Math.floor(i/nc),g=grupo("fil",f.id,RX+.12,N3+.005+alt/2+l*(alt+.015),RZ+RL/2-.17-c*lz);g.userData.nome=f.n+" · "+N(f.g)+" g";
B(g,1.1,alt,lz*.93,0,0,0,c%2?M("#EDE8DE",.85):M("#F6F2EA",.85),.02);
const t=tela(104,264,(x,w,h)=>{x.fillStyle="#FBF9F4";x.fillRect(0,0,w,h);x.fillStyle=f.c;x.fillRect(0,0,w,26);const cx=52,cy=82;x.lineWidth=22;x.strokeStyle=f.c;x.beginPath();x.arc(cx,cy,29,0,7);x.stroke();x.lineWidth=2;x.strokeStyle="rgba(0,0,0,.35)";for(const r of[18,40]){x.beginPath();x.arc(cx,cy,r,0,7);x.stroke();}
x.fillStyle="#D9D2C3";x.fillRect(32,142,40,104);const k=Math.min(1,f.g/Math.max(1,f.q));x.fillStyle=f.low?"#E2650F":"#14A6A4";x.fillRect(32,142+104*(1-k),40,104*k);if(f.low){x.strokeStyle="#E2650F";x.lineWidth=10;x.strokeRect(5,5,w-10,h-10);}});
g.userData.tx=t.t;g.userData.tl=t;plano(g,lz*.88,alt*.96,t.t,.556,0,0,Math.PI/2,0);t.go();const o=velho.get(f.id);if(o)g.userData.sai=o.userData.sai;return g;});luzes();};
const rl=(g,x,y,z,c)=>{const s=new T.Group();s.position.set(x,y,z);s.rotation.z=Math.PI/2;g.add(s);for(const a of[-1,1])C(s,.24,.24,.02,0,a*.07,0,preto);C(s,.18,.18,.12,0,0,0,M(c,.5));};
/* ---------- mesa de trabalho + quadro ---------- */
{const g=grupo("tar","mesa",-5.95,0,-2.55);for(const x of[-RD/2,RD/2])coluna(g,x,-2.05,x>0?1.75:1.9);trave(g,.75,.35,-.75,1.45,-2.05);tampo(g,1.62,4.35,.12);
B(g,.09,.12,1.5,-RD/2+1.7,1.6,0,fer,.01,0);B(g,1.5,.1,.08,0,1.82,-2.05,fer,.01);
/* placa furada na parede, atrás da mesa */
const pf=tela(700,256,(x,w,h)=>{x.fillStyle="#B79C70";x.fillRect(0,0,w,h);x.fillStyle="#5E4B2E";for(let a=10;a<w;a+=17)for(let b=10;b<h;b+=17){x.beginPath();x.arc(a,b,2.4,0,7);x.fill();}});B(g,.05,1.2,3.9,-.98,2.3,.1,M("#A98E62",.9),.01);plano(g,3.86,1.16,pf.t,-.95,2.3,.1,Math.PI/2,0);
for(const[z,c]of[[1.5,lar],[1.15,teal],[.85,aco2]]){B(g,.05,.55,.07,-.9,2.35,z,c,.02);}rl(g,-.82,2.35,-1.35,"#EE7520");rl(g,-.82,2.35,-.75,"#14A6A4");
/* notebook */
B(g,.68,.045,1.0,.12,1.66,-.55,preto,.02);B(g,.3,.01,.86,-.0,1.688,-.55,M("#3A4245",.6),.004,0);const tp=new T.Group();tp.position.set(-.22,1.68,-.55);tp.rotation.z=.28;g.add(tp);B(tp,.035,.68,1.0,0,.34,0,preto,.015);
const t=tela(640,420,(x,w,h)=>{x.fillStyle="#071C1F";x.fillRect(0,0,w,h);F(x,"Gestor PrintAR",28,58,38,"#EAF5F4",700);["#14A6A4","#EE7520","#14A6A4","#6FA0EA"].forEach((c,i)=>{RR(x,28+i*148,90,136,88,10,"#0F3236");RR(x,42+i*148,138,60+i*12,14,6,c);});x.strokeStyle="#36D6D1";x.lineWidth=7;x.beginPath();[350,340,300,318,226,276].forEach((y,i)=>x[i?"lineTo":"moveTo"](40+i*112,y));x.stroke();});plano(tp,.94,.62,t.t,.02,.34,0,Math.PI/2);
B(g,.2,.05,.13,.35,1.66,-1.25,preto,.03);C(g,.1,.1,.24,-.3,1.76,.45,aco2);for(let i=0;i<4;i++)B(g,.02,.34,.02,-.33+i*.02,1.9,.42+i*.02,[lar,teal,preto,aco][i],.005,0);C(g,.06,.06,.42,-.3,1.84,1.4,preto,16);C(g,.09,.09,.13,.15,1.7,1.3,M("#8FD14F",.5),18);B(g,.5,.05,.4,.25,1.66,.75,M("#D7DDE8",.5),.02);
/* cadeira preta */
const k=new T.Group();k.position.set(1.7,0,-.6);k.rotation.y=-.35;g.add(k);const ck=M("#26292C",.75);C(k,.05,.05,.7,0,.5,0,aco2);for(let i=0;i<5;i++){const m=B(k,.55,.06,.08,Math.cos(i*1.257)*.27,.13,-Math.sin(i*1.257)*.27,preto,.02);m.rotation.y=i*1.257;}B(k,.95,.15,.95,0,.95,0,ck,.07);B(k,.13,1.15,.85,.5,1.7,0,ck,.06);for(const z of[-.52,.52]){B(k,.55,.06,.09,.05,1.42,z,ck,.03);B(k,.06,.45,.06,.1,1.2,z,aco2,.02);}}
/* ar-condicionado e cortina, como na foto */
{const g=new T.Group();g.position.set(-6.8,4.55,-5.05);sala.add(g);B(g,.42,.85,1.15,0,0,0,M("#E4DFCB",.6),.05);for(let i=0;i<8;i++)B(g,.02,.03,.68,.215,-.28+i*.08,.17,M("#B9B298",.7),.005,0);B(g,.02,.6,.22,.215,.02,-.38,M("#CFC9B3",.7),.01,0);
const q=new T.Group();q.position.set(-5.62,2.95,-5.8);sala.add(q);const ps=new T.PlaneGeometry(1.5,3.7,48,1),a=ps.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,Math.sin(a.getX(i)*24)*.07);ps.computeVertexNormals();const cm=new T.Mesh(ps,new T.MeshStandardMaterial({color:cor("#4C5F86"),roughness:.85,side:T.DoubleSide}));cm.castShadow=cm.receiveShadow=true;q.add(cm);const v=C(q,.03,.03,1.8,0,1.9,0,preto,12);v.rotation.z=Math.PI/2;}
const quadro=tela(960,560,(x,w,h)=>{x.fillStyle="#FCFBF7";x.fillRect(0,0,w,h);F(x,"A FAZER",36,70,46,"#0C6F6C",700);const ab=D.tar;F(x,ab.length+(ab.length==1?" tarefa":" tarefas"),w-36,68,34,"#B04A05",600,"right");const cs=["#FFE08A","#A9E8E3","#FFC59A","#CFE0FF","#F7C6DA","#D7F0B8"];
if(!ab.length)F(x,"Tudo feito!",w/2,330,70,"#0C6F6C",700,"center");ab.slice(0,6).forEach((t,i)=>{const a=36+(i%3)*302,b=104+Math.floor(i/3)*222;RR(x,a,b,280,204,6,cs[i%6]);F(x,t.k,a+18,b+40,26,"#8A3F07",700);x.font="600 27px Inter";const ps=t.t.split(" ");let l="",y=b+80;x.fillStyle="#20302F";for(const p of ps){if(x.measureText(l+p).width>244){x.fillText(l,a+18,y);l="";y+=33;if(y>b+192)break;}l+=p+" ";}if(y<=b+192)x.fillText(l,a+18,y);});});
{const g=grupo("tar","quadro",-6.9,4.4,-2.3);B(g,.09,2.05,3.4,0,0,0,aco,.03);plano(g,3.24,1.89,quadro.t,.055,0,0,Math.PI/2,0);B(g,.16,.05,1.2,.08,-1.03,0,aco2,.01);}
/* ---------- quadros de clientes ---------- */
{const g=grupo("cli","movel",-2.3,0,-5.45);B(g,4.7,.62,.8,0,.42,0,mad2,.03);B(g,4.86,.08,.92,0,.77,0,mad,.02);for(let k=0;k<4;k++){B(g,1.1,.48,.03,-1.74+k*1.16,.42,.41,M("#A06C3E",.7),.02);B(g,.3,.035,.05,-1.74+k*1.16,.55,.44,aco,.01,0);}B(g,1.16,.2,.62,0,.91,0,M("#14A6A4",.5),.03);}
const qcs=[0,1,2,3,4].map((i)=>{const x=[0,-1.02,1.02,-1.93,1.93][i]-2.3,s=[1.06,.92,.92,.8,.8][i],y=(i?.81:1.01)+s*.56,g=grupo("cli",i,x,y,-5.42);g.rotation.x=-.1;B(g,s,s*1.12,.09,0,0,0,M(["#D9A21B","#AEB9BB","#B8763A","#8E5E33","#8E5E33"][i],.35,i<3?.6:0),.03);
const t=tela(320,360,(c,w,h)=>{const q=D.cli[i];c.fillStyle="#FFFCF5";c.fillRect(0,0,w,h);if(!q){F(c,D.semDinheiro?"PrintAR":"vago",w/2,h/2+12,44,"#7a8a88",600,"center");return;}c.fillStyle=["#C08A12","#6F7F81","#A5622B","#0C7F7C","#0C7F7C"][i];c.beginPath();c.arc(w/2,122,78,0,7);c.fill();F(c,q.n.trim().charAt(0).toUpperCase(),w/2,154,94,"#fff",700,"center");F(c,(i+1)+"º "+q.n.trim().split(/\s+/)[0],w/2,258,42,"#16302F",700,"center",300);F(c,q.v,w/2,318,40,"#B04A05",700,"center",300);});plano(g,s*.88,s,t.t,0,0,.05,0,0);g.userData.t=t;return g;});
/* ---------- estante de produtos ---------- */
/* ---------- monitor da lista de espera ---------- */
const mon=tela(1680,900,(x,w,h)=>{const q=D.espera||{l:[],n:0,imp:0,h:0,atr:0};x.fillStyle="#07191C";x.fillRect(0,0,w,h);x.fillStyle="#0C7F7C";x.fillRect(0,0,w,122);F(x,"LISTA DE ESPERA",46,84,68,"#fff",700);F(x,q.n+(q.n==1?" pedido":" pedidos")+" · "+q.h+" h",w-46,82,54,"#FFD9BD",700,"right");
if(!q.l.length){F(x,"Fila vazia",w/2,h/2+50,110,"#2BBDB9",700,"center");return;}
q.l.slice(0,5).forEach((o,i)=>{const b=142+i*128;RR(x,26,b,w-52,116,16,i%2?"#0B2327":"#0F2D31");RR(x,44,b+18,80,80,40,o.late?"#E2650F":"#14A6A4");F(x,String(i+1),84,b+76,50,"#fff",700,"center");F(x,o.n,152,b+56,50,"#fff",700,"left",1010);F(x,o.sub,152,b+98,34,"#A9C9C7",600,"left",1010);F(x,o.ent,w-52,b+56,46,o.late?"#FFA765":"#5FE8E3",700,"right");F(x,o.tempo,w-52,b+98,34,"#A9C9C7",600,"right");});
const y=h-36;F(x,"Imprimindo agora: "+q.imp,46,y,42,"#5FE8E3",700);if(q.atr)F(x,"Atrasados: "+q.atr,w/2+40,y,42,"#FFA765",700,"center");if(q.n>5)F(x,"+ "+(q.n-5)+" na lista",w-52,y,42,"#EAF5F4",700,"right");});
{const g=grupo("exp","monitor",-2.25,4.05,-5.92);B(g,4.9,2.68,.14,0,0,0,preto,.05);plano(g,4.7,2.5,mon.t,0,0,.076);B(g,4.5,.03,.03,0,-1.36,.05,M("#DFFFFD",.4,0,{emissive:cor("#36E0DB"),emissiveIntensity:1,name:"ledm"}),.01,0);}
/* ---------- vendas: TV + balcão ---------- */
const tv=tela(1024,560,(x,w,h)=>{x.fillStyle="#07191C";x.fillRect(0,0,w,h);const q=D.tv;if(!q){F(x,"PrintAR 3D",w/2,h/2+30,110,"#2BBDB9",700,"center");return;}F(x,q.titulo,44,68,38,"#A9C9C7",600);F(x,q.total,44,150,82,"#fff",700);F(x,q.sub,w-44,146,42,"#FFA765",700,"right");const mx=Math.max(1,...q.meses.map((m)=>m.v)),by=h-66;q.meses.forEach((m,i)=>{const a=70+i*156,hh=Math.max(4,m.v/mx*270);RR(x,a,by-hh,96,hh,Math.min(10,hh/2),i==q.meses.length-1?"#F47A20":"#2BBDB9");F(x,m.m,a+48,h-22,32,"#A9C9C7",600,"center");if(m.v)F(x,N(m.v),a+48,by-hh-14,32,"#EAF5F4",700,"center");});});
{const g=grupo("ven","tv",3.35,3.95,-5.92);B(g,4.3,2.42,.14,0,0,0,preto,.05);plano(g,4.1,2.24,tv.t,0,0,.076);}
{const g=grupo("ven","balcao",2.9,0,-3.55);B(g,3.5,1.3,1,0,.68,0,branco,.05);B(g,3.7,.1,1.2,0,1.38,0,mad,.03);for(let i=0;i<9;i++)B(g,.07,1.1,.04,-1.5+i*.375,.68,.51,teal,.01,0);
B(g,.75,.2,.6,-1,1.53,0,preto,.04);const m=B(g,.75,.5,.06,-1,1.95,-.05,preto,.03);m.rotation.x=-.25;const v=tela(256,170,(x,w,h)=>{x.fillStyle="#0C7F7C";x.fillRect(0,0,w,h);F(x,"CAIXA",w/2,74,44,"#fff",700,"center");F(x,"ABERTO",w/2,128,40,"#FFD9BD",700,"center");});const pp=plano(g,.66,.42,v.t,-1,1.955,-.012);pp.rotation.x=-.25;
for(const[a,c,s]of[[.35,lar,1],[.85,teal,.8],[1.3,kraft,.95]]){B(g,.4*s,.52*s,.22,a,1.43+.26*s,.05,c,.02);const al=add(g,new T.TorusGeometry(.09,.012,6,14,Math.PI),branco,a,1.43+.52*s,.05);}}
/* ---------- totem do site (v5.46): D.site = {aviso|null, hoje, d7, d30, barras[14], pecas, tipos[{n,nome,cor}], n, fotos[{id,n}]}; null = a pessoa não tem acesso à área Site ---------- */
const gSite=grupo("site","totem",5.55,0,4.55,Math.PI/4);gSite.visible=false;
const totem=(()=>{const g=gSite,cinza="#A9C9C7";
B(g,2.2,.16,1.1,0,.08,0,preto,.05);B(g,2.06,.03,.96,0,.17,0,M("#DFFFFD",.4,0,{emissive:cor("#36E0DB"),emissiveIntensity:.8,name:"aroSite"}),.01,0);B(g,1.96,.06,.86,0,.18,0,preto,.03);
B(g,1.9,4.5,.42,0,2.4,0,M("#F1F0EB",.5),.08);for(const q of[-1,1])B(g,.06,4.3,.44,q*.96,2.4,0,M("#FFE3CC",.4,0,{emissive:cor("#F47A20"),emissiveIntensity:1,name:"fitaSite"}),.02,0);
/* logo */
const im=new Image(),lg=tela(880,250,(x,w,h)=>{x.fillStyle="#0B1F22";x.fillRect(0,0,w,h);if(im.naturalWidth){const lh=170,lw=lh*im.naturalWidth/im.naturalHeight,k=Math.min(1,780/lw);x.drawImage(im,(w-lw*k)/2,(h-lh*k)/2,lw*k,lh*k);}});im.onload=()=>{if(!morto)lg.go();};im.src=op.logo||"";B(g,1.78,.56,.06,0,4.3,.2,preto,.02);plano(g,1.72,.49,lg.t,0,4.3,.234);
/* vitrine: duas fotos, uma na frente da outra; a da frente aparece aos poucos */
B(g,1.78,1.5,.06,0,3.2,.2,preto,.02);let qual=0,frente=0,troca=0,prox=0,lista=[],pedido=0;
const ft=[0,1].map((i)=>{const o={im:null,n:""};o.t=tela(850,710,(x,w,h)=>{x.fillStyle="#0F2D31";x.fillRect(0,0,w,h);if(!o.im){F(x,"Catálogo",w/2,h/2-10,104,"#fff",700,"center");F(x,"PrintAR 3D",w/2,h/2+78,62,"#5FE8E3",700,"center");return;}
const k=Math.max(w/o.im.width,h/o.im.height);x.drawImage(o.im,(w-o.im.width*k)/2,(h-o.im.height*k)/2,o.im.width*k,o.im.height*k);x.fillStyle="rgba(7,25,28,.82)";x.fillRect(0,h-120,w,120);const n=lista.length,lp=n>1?n*22+20:0;F(x,o.n,34,h-42,54,"#fff",700,"left",w-60-lp);if(n>1)for(let c=0;c<n;c++){x.fillStyle=c==o.i?"#F47A20":"rgba(255,255,255,.6)";x.beginPath();x.arc(w-28-(n-1-c)*22,h-60,7,0,7);x.fill();}});
o.m=plano(g,1.7,1.42,o.t.t,0,3.2,.234+i*.004);return o;});ft[1].m.material.transparent=true;ft[1].m.material.opacity=0;
/* duas: a foto nova entra na que está escondida e a da frente some ou aparece */
const mostra=(k)=>{const q=lista[k],url=q&&op.fotoSite(q.id),vez=++pedido;if(!url)return;const n=new Image();n.crossOrigin="anonymous";n.onload=()=>{if(morto||vez!=pedido)return;const o=ft[1-frente];o.im=n;o.n=q.n;o.i=k;o.t.go();frente=1-frente;troca=calmo?0:performance.now();if(calmo)ft[1].m.material.opacity=frente;suja(700);};n.onerror=()=>{if(!morto&&vez==pedido&&k+1<lista.length)mostra(qual=k+1);};n.src=url;};
/* números */
const st=tela(1000,1260,(x,w,h)=>{const s=D.site;x.fillStyle="#07191C";x.fillRect(0,0,w,h);if(!s)return;if(s.aviso){const ps=s.aviso.split(" ");let l="",y=h/2-60;for(const p of ps){x.font="700 74px 'Space Grotesk',Inter,sans-serif";if(l&&x.measureText(l+p).width>w-120){F(x,l.trim(),w/2,y,74,"#EAF5F4",700,"center");l="";y+=92;}l+=p+" ";}F(x,l.trim(),w/2,y,74,"#EAF5F4",700,"center");return;}
[["Hoje",s.hoje],["7 dias",s.d7],["30 dias",s.d30]].forEach(([n,q],i)=>{const a=40+i*312;RR(x,a,40,296,240,24,"#0F2D31");F(x,n,a+28,104,50,cinza,600);const t=q==null?"–":N(q);F(x,t,a+28,236,t.length>4?t.length>6?68:88:126,i?"#fff":"#FFA765",700);});
F(x,"visitas",46,352,52,"#5FE8E3",700);F(x,N(s.pecas)+(s.pecas==1?" peça no catálogo":" peças no catálogo"),w-46,352,52,"#EAF5F4",700,"right");
const mx=Math.max(1,...s.barras),p=(w-78)/s.barras.length;s.barras.forEach((q,i)=>{const hh=Math.max(6,q/mx*230);RR(x,46+i*p,618-hh,p*.68,hh,Math.min(8,hh/2),i==s.barras.length-1?"#F47A20":"#2BBDB9");});
F(x,"Para responder",46,712,52,cinza,600);if(!s.tipos.length){RR(x,40,746,w-80,150,30,"#0F2D31");F(x,"Tudo respondido",w/2,842,60,"#8FF0A8",700,"center");}
s.tipos.forEach((q,i)=>{const y=746+i*168;RR(x,40,y,w-80,150,30,"#0F2D31");RR(x,70,y+27,96,96,48,q.cor);F(x,q.n>99?"99+":String(q.n),118,y+98,q.n>99?42:66,"#fff",700,"center");F(x,q.nome,202,y+96,60,"#fff",700,"left",w-270);});});
B(g,1.78,2.2,.06,0,1.32,.2,preto,.02);plano(g,1.7,2.14,st.t,0,1.32,.234);
/* selo com a quantidade de avisos */
const sl=tela(160,160,(x)=>{const n=D.site?D.site.n:0;x.fillStyle="#fff";x.beginPath();x.arc(80,80,80,0,7);x.fill();x.fillStyle="#E2650F";x.beginPath();x.arc(80,80,70,0,7);x.fill();const t=n>99?"99+":String(n);F(x,t,80,t.length>2?102:114,t.length>2?62:98,"#fff",700,"center");}),selo=new T.Sprite(new T.SpriteMaterial({map:sl.t,transparent:true}));selo.position.set(1.0,4.68,.25);selo.scale.setScalar(.8);g.add(selo);
let assF="";
return{fotos:()=>lista.length,qual:()=>ft[frente].n,
dados(){const s=D.site;gSite.visible=!!s;PT.forEach((p)=>{if(p.id=="site")p.b.lastChild.textContent=s&&s.n?"Site · "+s.n+(s.n==1?" aviso":" avisos"):"Site";});if(!s)return;selo.visible=s.n>0;st.go();sl.go();const a=JSON.stringify(s.fotos);if(a!==assF){assF=a;lista=s.fotos;qual=0;prox=performance.now()+6000;pedido++;if(lista.length)mostra(0);else{ft.forEach((o)=>{o.im=null;o.t.go();});}}},
/* troca de foto a cada 6 s e o selo respirando */
mexe(t){if(!gSite.visible)return;if(selo.visible)selo.scale.setScalar(.8+.045*Math.sin(t/330));if(lista.length>1&&performance.now()>prox){prox=performance.now()+6000;qual=(qual+1)%lista.length;mostra(qual);}
if(troca){const k=Math.min(1,(performance.now()-troca)/600);ft[1].m.material.opacity=frente?k:1-k;if(k==1)troca=0;}}};})();
/* ---------- cofre ---------- */
{const g=grupo("cxa","cofre",6.05,0,-4.95);B(g,1.45,1.75,1.25,0,.95,0,M("#2F4A4D",.4,.4),.09);B(g,1.2,1.48,.08,0,.95,.63,M("#3B5D60",.35,.5),.05);const r=add(g,new T.TorusGeometry(.22,.035,10,28),aco,-.12,1.0,.74);for(let i=0;i<3;i++){const m=B(g,.42,.04,.04,-.12,1,.74,aco,.015);m.rotation.z=i*1.047;}B(g,.07,.32,.08,.4,.95,.72,aco,.02);for(const x of[-.55,.55])B(g,.2,.12,1,x,.07,0,preto,.02);for(let i=0;i<5;i++)C(g,.13,.13,.05,.35+(i%2)*.02,1.85+i*.052,.1,M("#D9A21B",.3,.8),24);for(let i=0;i<3;i++)C(g,.13,.13,.05,.0,1.85+i*.052,.25,M("#D9A21B",.3,.8),24);}
/* ---------- expedição ---------- */
{const g=grupo("exp","mesa",5.65,0,.35);const cx=[];for(let i=0;i<5;i++)B(g,.34,.07,1.9,-.85+i*.42,.3,0,mad,.01);for(const z of[-.8,0,.8])B(g,2.05,.2,.16,0,.16,z,mad2,.01);
[[-.55,.35,.95,.8,.85],[.45,.35,.85,.65,.8],[-.5,-.55,.9,.6,.75],[.5,-.5,.95,.9,.8]].forEach(([x,z,w,h,d],i)=>{const base=g,g2=new T.Group();base.add(g2);cx.push(g2);{const g=g2;B(g,w,h,d,x,.34+h/2,z,kraft,.03);B(g,w+.01,.012,.11,x,.345+h,z,M("#E7CFA5",.6),.004,0);B(g,.3,.2,.012,x+.1,.34+h*.6,z+d/2+.004,branco,.004,0);}});{const t=new T.Group();g.add(t);cx.push(t);B(t,.6,.45,.55,-.5,1.38,.33,M("#DDB27C",.9),.03);B(t,.61,.46,.09,-.5,1.38,.33,lar,.01,0);}caixasFila=cx;
/* carrinho */
}
/* ---------- Fil ---------- */
/* onde ele não pode pisar [x1,z1,x2,z2] e onde ele gosta de parar */
const OBST=[[-7,-6,-5,6],[-5,-3.9,-3.6,-2.4],[-4.6,-6,-.5,-4.95],[1,-4.25,4.85,-2.9],[5.2,-6,7,-4.2],[4.55,-.75,6.75,1.45],[4.4,3.5,6.9,5.8]];
const livre=(x1,z1,x2,z2)=>{for(let i=0;i<=24;i++){const x=x1+(x2-x1)*i/24,z=z1+(z2-z1)*i/24;if(x>6||z>5)return false;if(OBST.some((o)=>x>o[0]-.85&&x<o[2]+.85&&z>o[1]-.85&&z<o[3]+.85))return false;}return true;};
let azV=45;const fil=criarFil(T,{cor,livre,azCam:()=>azV,lugares:[{x:-3.7,z:4.1,olha:[-6,4.6]},{x:-3.7,z:2,olha:[-6,2.6]},{x:-3.4,z:-.9,olha:[-6.9,-2.3],faz:"aponta"},{x:-2.3,z:-3.6,olha:[-2.5,-6]},{x:0,z:-3,olha:[-1.5,-6],faz:"aponta"},{x:.2,z:1.3},{x:-1.75,z:.2},{x:3,z:-1.7,olha:[2.9,-4]},{x:5.85,z:-2.7,olha:[6,-5],faz:"comemora"},{x:5.8,z:-1.83},{x:3.4,z:-1.8},{x:3.3,z:.4,olha:[5.6,.35]},{x:3.1,z:3.4,olha:[5.5,4.5],faz:"aponta"},{x:-.8,z:4.2}]});
const gFil=grupo("fil0","fil",0,.04,0);fil.raiz.scale.setScalar(.8);gFil.add(fil.raiz);
/* ---------- luz e tema ---------- */
const amb=new T.HemisphereLight(0xffffff,0xcfc6b8,.5),sol=new T.DirectionalLight(0xffffff,1);sol.position.set(7,15,9.5);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);Object.assign(sol.shadow.camera,{left:-13,right:13,top:12,bottom:-11,near:1,far:40});sol.shadow.bias=-.0006;sol.shadow.normalBias=.03;sol.shadow.radius=3;cena.add(amb,sol);
const lampadas=[[-5.6,3.2,-1.6,"#FFB070"],[-4.2,3.4,2.8,"#5FF0EA"],[2.9,3.2,-3.6,"#FFB070"]].map(([x,y,z,c])=>{const l=new T.PointLight(cor(c),0,9,2);l.position.set(x,y,z);cena.add(l);return l;});
let noite=false;const poeTema=(n)=>{noite=n;fil.luz(n);
mPar.color.copy(cor(n?"#2A4B4F":"#E9E8E3"));mChao.color.copy(cor(n?"#2A4246":"#DEDEDB"));mBase.color.copy(cor(n?"#0F2325":"#A9A296"));amb.intensity=n?.16:.2;sol.intensity=n?.34:.66;sol.color.copy(cor(n?"#BFE6FF":"#FFF1DC"));lampadas.forEach((l)=>l.intensity=n?2.2:0);cena.traverse((o)=>{if(o.material&&o.material.isMeshStandardMaterial)o.material.envMapIntensity=n?.2:.34;});rd.shadowMap.needsUpdate=true;suja(200);mapaVelho=true;};
const luzes=()=>{cena.traverse((o)=>{if(o.material&&o.material.isMeshStandardMaterial)o.material.envMapIntensity=noite?.2:.34;});rd.shadowMap.needsUpdate=true;suja(200);};
const S=[["geral","Visão geral",[0,1.15,-.1],19.2,14.6],["imp","Impressoras",[-5.6,3.0,2.75],6.8,4.3,66,13],["fil","Filamentos",[-5.4,4.8,2.75],6.6,3.6,62,22],["tar","Tarefas",[-6.2,3.1,-2.4],6,5.4,58,24],["cli","Clientes",[-2.3,1.25,-5.5],5.6,2.8,32,16],["ven","Vendas",[3.1,2.9,-5],6.2,5.4,24,22],["cxa","Caixa",[5.9,1.1,-4.8],4.4,3.6],["pro","Produtos",[0,1.15,-.1],19.2,14.6],["exp","Lista de espera",[-2.25,4,-5.9],5.5,3.3,18,12],["site","Site",[5.55,2.5,4.55],4.2,5.2,45,11]];
const v={x:0,y:1.15,z:0,u:.03,az:45,el:33},alvo={...v};let upp0=.02;
const uDe=(s)=>{const a=area();return Math.max(s[3]/(W-a.l-a.r),s[4]/(Hh-a.t-a.b));};
const eixo=(az,eg)=>{const a=az*Math.PI/180,el=eg*Math.PI/180;return{d:new T.Vector3(Math.cos(el)*Math.sin(a),Math.sin(el),Math.cos(el)*Math.cos(a)),r:new T.Vector3(Math.cos(a),0,-Math.sin(a)),f:new T.Vector3(-Math.sin(a),0,-Math.cos(a))};};
const off={x:0,y:0};
const poeCam=()=>{azV=v.az;const e=eixo(v.az,v.el),a=area(),ox=(a.l-a.r)/2,oy=(a.b-a.t)/2;off.x+=(ox-off.x)*.16;off.y+=(oy-off.y)*.16;if(Math.abs(oy-off.y)+Math.abs(ox-off.x)>.5)suja();else{off.x=ox;off.y=oy;}
cam.left=(-W/2-off.x)*v.u;cam.right=(W/2-off.x)*v.u;cam.top=(Hh/2-off.y)*v.u;cam.bottom=(-Hh/2-off.y)*v.u;cam.position.set(v.x,v.y,v.z).addScaledVector(e.d,45);cam.lookAt(v.x,v.y,v.z);cam.updateProjectionMatrix();cam.updateMatrixWorld();};
const voa=(id)=>{const s=S.find((q)=>q[0]==id);[alvo.x,alvo.y,alvo.z]=s[2];alvo.u=uDe(s);alvo.az=s[5]||45;alvo.el=s[6]||33;suja();};
/* ---------- pontos clicáveis ---------- */
const PT=[["imp","imp0","PrintAR 1",[-5.2,3.0,4.6]],["imp","imp1","PrintAR 2",[-5.2,3.0,2.8]],["fil",null,"Filamentos",[-5.3,5.3,2.75]],["tar",null,"Tarefas",[-6.85,4.5,-2.3]],["cli",null,"Melhores clientes",[-3.3,.4,-5]],["ven",null,"Vendas",[3.35,3.9,-5.8]],["cxa",null,"A receber",[6,1.5,-4.3]],["exp",null,"Lista de espera",[-2.25,5.35,-5.8]],["site",null,"Site",[6,0,5.95]],["mat",null,"Embalagens",[-5.1,.85,2.2]],["fil0",null,"Fil, assistente",[-1.75,2.25,.15]]].map(([id,it,n,p])=>{const b=document.createElement("button");b.type="button";b.dataset.ponto=it||id;b.className="esc-pt"+(["imp","mat","fil0","cli"].includes(id)?" sec":"");b.innerHTML="<i></i><span></span>";b.lastChild.textContent=n;b.setAttribute("aria-label","Abrir "+n);b.onclick=()=>op.onAbre(id,it?idReal({id,item:it}):null,new T.Vector3(...p));op.pontos.append(b);return{id,it,b,p:new T.Vector3(...p)};});
const proj=(p)=>{const q=p.clone().project(cam);return[(q.x+1)/2*W,(1-q.y)/2*Hh];};
const idReal=(u)=>u.id=="imp"?(D.imp[+u.item.slice(3)]||{}).id:u.id=="fil"||u.id=="cli"&&u.item!="movel"?u.item:null;
const clica=(u,p)=>{if(op.tem(u.id))op.onAbre(u.id,idReal(u),p);};
const TITULO={mat:"Embalagens",tar:"Tarefas",cli:"Melhores clientes",ven:"Vendas",cxa:"A receber",exp:"Lista de espera",site:"Site",fil0:"Fil, assistente"};
const nome=(u)=>u.id=="imp"?(D.imp[+u.item.slice(3)]||{}).n:u.id=="cli"&&u.item!="movel"?(D.cli[u.item]||{n:"Quadro vago"}).n:u.nome||TITULO[u.id];
fil.raiz.position.set(-1.75,0,.2);const pFil=PT.find((p)=>p.id=="fil0").p;
/* mouse: arrastar move, rodinha aproxima (no ponto do cursor), botão direito gira. Celular: um dedo move, dois aproximam */
/* ---------- câmera vai até o setor ---------- */
const vai=(id,item,ponto)=>{sel={id,item};if(falando&&id!="geral"){falando=false;proxFala=performance.now()+20000;op.onFala(false);if(id!="fil0")fil.faz("joinha");}fil.segura(id=="fil0"&&!calmo);const q=PT.find((x)=>x.id==id&&(id!="imp"||item==null||(D.imp[+x.it.slice(3)]||{}).id===item));ancora=id=="geral"?null:ponto||(q&&q.p.clone());if(id=="fil"&&item!=null&&!ponto){const g=cxs.find((c)=>c.userData.item===item);if(g)ancora=g.userData.b.clone().add(new T.Vector3(.98,0,0));}
if(S.find((x)=>x[0]==id))voa(id);else if(id=="mat"){voa("imp");alvo.y=1.4;}else{alvo.az=45;alvo.el=24;[alvo.x,alvo.y,alvo.z]=[fil.raiz.position.x,1.2,fil.raiz.position.z];alvo.u=uDe([0,0,0,6,4.6]);}
if(id=="imp"&&item!=null){const s=D.imp.findIndex((x)=>x.id===item)==1;alvo.z=s?2.1:4.5;alvo.y=3;alvo.u=uDe([0,0,0,s?4.4:3.4,3]);}
if(id=="fil"&&item!=null){const g=cxs.find((c)=>c.userData.item===item);if(g){alvo.z=g.userData.b.z;alvo.y=g.userData.b.y;alvo.u=uDe([0,0,0,4.2,3.2]);}}
cxs.forEach((g)=>g.userData.sai=id=="fil"&&g.userData.item===item?.42:0);suja(900);};
const cv=op.canvas,lim=(u)=>Math.max(upp0*.16,Math.min(upp0*1.15,u)),ray=new T.Raycaster(),dedos=new Map();let mv=0,dist=0,hov=null;
/* o raio também acerta objeto escondido: aqui só vale o que aparece */
const aVista=(o)=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
const acha=(x,y)=>{ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/Hh*2),cam);const h=ray.intersectObjects(cena.children,true).find((q)=>!q.object.material.transparent&&aVista(q.object));if(!h)return null;let o=h.object;while(o&&!o.userData.id)o=o.parent;return o&&{g:o,p:h.point};};
let girando=false;cv.oncontextmenu=(e)=>e.preventDefault();
cv.onpointerdown=(e)=>{girando=e.pointerType=="mouse"&&(e.button==2||e.shiftKey);cv.setPointerCapture(e.pointerId);dedos.set(e.pointerId,[X(e),Y(e)]);mv=dedos.size>1?99:0;dist=0;};
cv.onpointermove=(e)=>{const a=dedos.get(e.pointerId);if(!a){if(e.pointerType=="mouse")sobre(X(e),Y(e));return;}const dx=X(e)-a[0],dy=Y(e)-a[1];dedos.set(e.pointerId,[X(e),Y(e)]);mv+=Math.abs(dx)+Math.abs(dy);
if(dedos.size==2){const[p,q]=[...dedos.values()],n=Math.hypot(p[0]-q[0],p[1]-q[1]);if(dist)alvo.u=v.u=lim(v.u*dist/n);dist=n;}
if(girando){if(mv>5){op.onMexeu&&op.onMexeu();cv.classList.add("pega");alvo.az=v.az=Math.max(6,Math.min(84,v.az-dx*.28));alvo.el=v.el=Math.max(12,Math.min(68,v.el+dy*.22));suja();}return;}
if(mv>5){op.onMexeu&&op.onMexeu();cv.classList.add("pega");const x=eixo(v.az,v.el),k=1/dedos.size,el=v.el*Math.PI/180;for(const o of[alvo]){o.x+=(-x.r.x*dx+x.f.x*dy/Math.sin(el))*v.u*k;o.z+=(-x.r.z*dx+x.f.z*dy/Math.sin(el))*v.u*k;o.x=Math.max(-8,Math.min(8,o.x));o.z=Math.max(-8,Math.min(8,o.z));}v.x=alvo.x;v.z=alvo.z;suja();}};
cv.onpointerup=cv.onpointercancel=(e)=>{dedos.delete(e.pointerId);cv.classList.remove("pega");dist=0;if(mv<=6&&e.type=="pointerup"&&!girando){const h=acha(X(e),Y(e));if(h){const u=h.g.userData;clica(u,h.p);}else op.onAbre("geral",null,null);}};
cv.addEventListener("wheel",(e)=>{e.preventDefault();op.onMexeu&&op.onMexeu();const u0=alvo.u,u1=lim(u0*Math.exp(Math.max(-160,Math.min(160,e.deltaY*(e.deltaMode==1?33:1)))*.0016)),x=eixo(alvo.az,alvo.el),sx=(X(e)-W/2-off.x)*(u0-u1),sy=(Hh/2-off.y-Y(e))*(u0-u1)/Math.sin(alvo.el*Math.PI/180);alvo.u=u1;
if(u1>=upp0*.98){[alvo.x,alvo.y,alvo.z]=S[0][2];}else{alvo.x=Math.max(-8,Math.min(8,alvo.x+x.r.x*sx+x.f.x*sy));alvo.z=Math.max(-8,Math.min(8,alvo.z+x.r.z*sx+x.f.z*sy));}suja();},{passive:false});
const sobre=(x,y)=>{const h=acha(x,y),g=h&&h.g;if(g!==hov){hov=g;suja(400);cv.classList.toggle("mao",!!g);}if(!g){op.onDica(null);return;}op.onDica(nome(g.userData),x,y);};cv.onpointerleave=()=>{hov=null;op.onDica(null);suja(300);};
const X=(e)=>e.clientX-cv.getBoundingClientRect().left,Y=(e)=>e.clientY-cv.getBoundingClientRect().top;
/* ---------- mapinha ---------- */
let mini=null;const MW=200,MH=112;
const minimapa=()=>{const mp=op.mapa();if(!mp||!mp.img||cel())return;mapaVelho=false;const s=S[0],u=Math.max(s[3]/MW,s[4]/MH)*1.02,p0=rd.getPixelRatio();rd.setPixelRatio(1);rd.setSize(MW*2,MH*2,false);const e=eixo(45,33);cam.left=-MW/2*u;cam.right=-cam.left;cam.top=MH/2*u;cam.bottom=-cam.top;cam.position.set(...s[2]).addScaledVector(e.d,45);cam.lookAt(...s[2]);cam.updateProjectionMatrix();gFil.visible=false;rd.render(cena,cam);gFil.visible=true;mp.img.src=cv.toDataURL("image/webp",.85);rd.setPixelRatio(p0);rd.setSize(W,Hh,false);mini=u;suja(200);};
const caixaMapa=()=>{const mp=op.mapa();if(!mini||!mp||!mp.img||cel())return;const e=eixo(45,33),up=new T.Vector3().crossVectors(e.d,e.r),s=new T.Vector3(v.x-S[0][2][0],v.y-S[0][2][1],v.z-S[0][2][2]),a=area(),w=(W-a.l-a.r)*v.u/mini,h=(Hh-a.t-a.b)*v.u/mini,m=mp.img,kx=m.clientWidth/MW,ky=m.clientHeight/MH,x=MW/2+s.dot(e.r)/mini,y=MH/2-s.dot(up)/mini,i=mp.caixa.style;const x0=Math.max(1,x-w/2),y0=Math.max(1,y-h/2),x1=Math.min(MW-1,x+w/2),y1=Math.min(MH-1,y+h/2);i.left=x0*kx+"px";i.top=y0*ky+"px";i.width=Math.max(8,(x1-x0)*kx)+"px";i.height=Math.max(8,(y1-y0)*ky)+"px";};
/* ---------- laço: só desenha quando algo muda ---------- */
let falando=false,proxFala=performance.now()+5000,filVivo=true,gente=performance.now();const filVivoDorme=()=>fil.modo()=="dorme",viu=()=>{gente=performance.now();if(!calmo&&filVivoDorme()){fil.acorda();filVivo=true;}};addEventListener("pointermove",viu);addEventListener("pointerdown",viu);addEventListener("keydown",viu);
let ult=0,uImp=0,uMapa=0,lento=0,dpr=1,quadros=0;
const medir=()=>{const r=cv.parentElement.getBoundingClientRect();if(r.width<10)return;W=r.width;Hh=r.height;dpr=Math.min(devicePixelRatio||1,cel()?1.75:2);rd.setPixelRatio(dpr);rd.setSize(W,Hh,false);upp0=uDe(S[0]);vai(sel.id,sel.item,ancora);suja(300);};
const laco=(t)=>{if(morto)return;raf=requestAnimationFrame(laco);const dt=Math.min(.05,(t-ult)/1000),quieto=op.pausa&&op.pausa(),vivo=!quieto&&(filVivo||!filVivoDorme()&&D.imp.some((j)=>j&&j.on))&&!calmo&&!document.hidden;if(!calmo){if(performance.now()-gente>180000&&sel.id!="fil0"&&!filVivoDorme()){fil.dorme();}}if(t>ate&&!(vivo&&t-ult>30))return;const bruto=t-ult;ult=t;quadros++;
if(mapaVelho&&t-uMapa>400){uMapa=t;minimapa();}
const k=calmo?1:1-Math.exp(-dt*5.5);let d=0;for(const a in v){const q=alvo[a]-v[a];d=Math.max(d,Math.abs(q)/(a=="u"?upp0*.05:a=="az"||a=="el"?1:.05));v[a]+=q*k;}if(d>.02)suja();
poeCam();
picks.forEach((g)=>{const u=g.userData,on=g===hov,x=u.b.x+(u.id=="fil"?(u.sai||(on?.2:0)):0),s=on&&["cli","fil0"].includes(u.id)&&u.item!="movel"?1.07:1;if(Math.abs(g.position.x-x)>.002||Math.abs(g.scale.x-s)>.002){g.position.x+=(x-g.position.x)*Math.min(1,dt*10);g.scale.setScalar(g.scale.x+(s-g.scale.x)*Math.min(1,dt*10));suja();}});
if(!calmo&&!quieto)D.imp.slice(0,2).forEach((j,i)=>{if(j&&j.on)imps[i].mexe(t/1000);});if(!calmo&&!quieto)totem.mexe(t);
if(calmo)fil.posa();else if(!quieto)filVivo=fil.anda(dt);if(!calmo&&!quieto){const m=fil.modo();if(falando&&m!="recado"){falando=false;proxFala=t+28000;op.onFala(false);}else if(falando&&op.falaPresa())fil.prende();if(!falando&&sel.id=="geral"&&m!="dorme"&&t>proxFala){if(op.temFala()){falando=true;fil.faz("recado");op.onFala(true);}else proxFala=t+10000;}}
pFil.set(fil.raiz.position.x,2.75,fil.raiz.position.z);
rd.render(cena,cam);
const ge=sel.id=="geral",ar=area();PT.forEach((p)=>{const tem=op.tem(p.id)&&!(falando&&p.id=="fil0")&&(p.id!="imp"||D.imp[+p.it.slice(3)]);const[x,y]=proj(p.p),on=p.id==sel.id&&(sel.item==null||p.id!="imp"||idReal({id:"imp",item:p.it})===sel.item),vis=tem&&(ge||on&&sel.item==null&&p.id!="site")&&x>ar.l&&x<W-ar.r&&y>ar.t-10&&y<Hh-ar.b+30;p.b.style.transform=`translate(${x}px,${y}px)`;p.b.style.opacity=vis?1:0;p.b.style.pointerEvents=vis?"auto":"none";p.b.tabIndex=vis?0:-1;p.b.classList.toggle("on",on);p.b.classList.toggle("vira",x>W-ar.r-p.b.offsetWidth-6);});
const l=op.linha(),jn=op.janela();if(l&&jn){if(ancora&&jn.dataset.v&&!cel()){const[x,y]=proj(ancora),h=jn.offsetHeight,jl=jn.offsetWidth;let jx=x+70;if(jx+jl>W-ar.r)jx=x-jl-70;if(jx<ar.l)jx=x+70;jx=Math.max(ar.l,Math.min(W-ar.r-jl-6,jx));const jy=Math.max(ar.t,Math.min(Hh-ar.b-h,y-h-46));jn.style.left=jx+"px";jn.style.top=jy+"px";l.setAttribute("x1",x);l.setAttribute("y1",y);l.setAttribute("x2",x<jx?jx+4:jx+jl-4);l.setAttribute("y2",Math.max(jy+20,Math.min(jy+h-10,y)));l.style.opacity=1;}else l.style.opacity=0;}
{const bl=op.balao();if(bl&&falando){const[x,y]=proj(pFil),w=bl.offsetWidth,h=bl.offsetHeight,bx=Math.max(ar.l,Math.min(W-ar.r-w,x-w*.3)),by=Math.max(ar.t,y-h-6);bl.style.transform=`translate(${bx}px,${by}px)`;bl.style.setProperty("--bico",Math.max(18,Math.min(w-34,x-bx-8))+"px");}}
caixaMapa();
/* aparelho fraco: diminui a nitidez para continuar fluido */
if(bruto>45&&bruto<400){if(++lento>25&&dpr>1){dpr=1;rd.setPixelRatio(1);rd.setSize(W,Hh,false);lento=0;}}else lento=Math.max(0,lento-1);};
let ant={};
const dados=(n)=>{D=n;const mudou=(k,x)=>{const s=JSON.stringify(x);if(ant[k]===s)return false;ant[k]=s;return true;};
caixas();if(mudou("tar",D.tar))quadro.go();if(mudou("cli",[D.cli,D.semDinheiro]))qcs.forEach((g)=>g.userData.t.go());if(mudou("tv",D.tv))tv.go();if(mudou("espera",D.espera))mon.go();if(mudou("site",D.site)){totem.dados();rd.shadowMap.needsUpdate=true;}if(mudou("fila",D.fila)){caixasFila.forEach((g,i)=>g.visible=i<D.fila);rd.shadowMap.needsUpdate=true;}
if(mudou("imp",D.imp)){imps.forEach((o,i)=>{o.g.visible=!!D.imp[i];if(D.imp[i])o.par();});PT.forEach((p)=>{if(p.id=="imp"&&D.imp[+p.it.slice(3)])p.b.lastChild.textContent=D.imp[+p.it.slice(3)].n;});rd.shadowMap.needsUpdate=true;}
fil.humor(D.humor);mapaVelho=true;suja(200);};
const ro=new ResizeObserver(()=>medir());
medir();telas.forEach((t)=>t.go());Object.assign(v,alvo);if(!calmo){v.u*=1.4;v.az=60;}{const a=area();off.x=(a.l-a.r)/2;off.y=(a.b-a.t)/2;}ro.observe(cv.parentElement);
if(document.fonts&&document.fonts.load)Promise.all(["700 40px 'Space Grotesk'","600 40px 'Space Grotesk'","600 27px Inter"].map((f)=>document.fonts.load(f))).then(()=>{if(!morto)telas.forEach((t)=>t.go());}).catch(()=>{});
raf=requestAnimationFrame(laco);
/* teste: imprime cada formato do começo ao fim e devolve o que ficou com posição inválida */
const confere=()=>{const ruim=[],era=D.imp;for(const forma of Object.keys(FORMAS))for(const pct of[0,1,6,13,28,50,66,74,90,99,100]){D.imp=[0,1].map((i)=>({id:i,n:"t",on:true,pct,cor:"#14A6A4",cores:i?["#14A6A4"]:["#ff0000","#00ff00","#0000ff"],forma}));imps.forEach((o,i)=>{o.par();o.mexe(1.3);o.g.traverse((q)=>{const p=q.geometry&&q.geometry.attributes.position;if([...q.position.toArray(),...q.scale.toArray()].some((x)=>!isFinite(x))||p&&p.array.some((x)=>!isFinite(x)))ruim.push(forma+" "+pct+"%");});});}D.imp=era;imps.forEach((o)=>o.par());return[...new Set(ruim)];};
return{confere,dados,vai,tema:poeTema,mexe:()=>suja(700),refaz:medir,info:()=>({quadros,sel,alvo:{...alvo},triangulos:rd.info.render.triangles,caixas:cxs.length,totem:{ve:gSite.visible,fotos:totem.fotos(),foto:totem.qual()},bicos:imps.map((o)=>o.cab.position.x),fil:{modo:fil.modo(),x:fil.raiz.position.x,z:fil.raiz.position.z},vista:{...v}}),fil,onde:(id,item)=>{const g=picks.find((q)=>q.userData.id==id&&(item==null||idReal(q.userData)===item));return g&&proj(id=="fil0"?fil.raiz.position.clone().add(new T.Vector3(0,1.4,0)):g.position.clone().add(new T.Vector3(id=="fil"?.55:0,id=="site"?1.5:0,0)));},
fim:()=>{morto=true;["pointermove","pointerdown","keydown"].forEach((n)=>removeEventListener(n,viu));cancelAnimationFrame(raf);ro.disconnect();op.pontos.textContent="";cena.traverse((o)=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});if(cena.environment)cena.environment.dispose();rd.dispose();rd.forceContextLoss();}};
}
