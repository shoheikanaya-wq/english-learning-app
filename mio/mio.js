/* 澪の体と声。
   ・静か / うなずく / 首をかしげる は動画(film/)
   ・話す時は、動画から取り出したコマ(fr/)を、せりふごとの順番(path)で出す。声の時計に合わせるので、口と声がずれない
   ・コマを読めない時や、動きを減らす設定の時は、写真の切りかえ(faces, mouth)で動く */
const Mio=(()=>{
const $=i=>document.getElementById(i),rnd=a=>a[Math.floor(Math.random()*a.length)];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const BUILD='540',ver=u=>u+'?b='+BUILD; // 版を変えたら番号も変える(古い読みこみを使わせない)
const get=u=>fetch(ver(u)).then(r=>{if(!r.ok)throw 0;return r.json()});
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const wait=ms=>new Promise(z=>setTimeout(z,ms));
const near=(a,b)=>b-a<=5&&b-a>=-3&&!Frames.cut.some(c=>(a<c)!==(b<c)); // 同じ動画の、となり合うコマか
const PRE=6/24;                     // せりふのコマは24枚/秒。はじめの6枚は口を閉じている
const S={jp:false,lines:{},failed:false,hearing:false,packOf:null}; // 画面側から入れる: 聞き取り中か、声のファイルの場所
let talking=false,run=0;

/* ---- 写真(控え) ---- */
let mood0='calm';
const ok=k=>document.querySelector('#pics [data-k='+k+']:not([data-bad])');
function faces(){const box=$('pics');for(const k of ['calm','smile','think','sleep','va','vi','vu','ve','vo']){const i=new Image();i.className='pic';i.alt='';i.dataset.k=k;i.onerror=()=>{i.dataset.bad=1};i.src=ver('pics/'+k+'.jpg');box.append(i)}mood('calm')}
/* 前の表情を下に残したまま、新しい表情を重ねる(切りかわる時に後ろが透けない) */
const mood=m=>{mood0=m;clearTimeout(mood.r);if(m==='smile')mood.r=setTimeout(function f(){if(mood0!=='smile')return;if(talking)return mood.r=setTimeout(f,900);mood('calm')},2600+Math.random()*1600);
 const on=ok(m)||ok('calm'),old=document.querySelector('#pics .on');if(!on||on===old)return;clearTimeout(mood.t);
 for(const i of $('pics').children)i.classList.toggle('under',i===old);on.classList.remove('wink');old?.classList.remove('on');on.classList.add('on');mood.t=setTimeout(()=>old?.classList.remove('under'),340)};
const blink=()=>{const z=ok('sleep');z?.classList.add('wink');setTimeout(()=>z?.classList.remove('wink'),95+Math.random()*65)};
/* 口: 「開き」と「丸さ」を声に合わせて動かし、近い形どうしを重ねる */
const SHUT={i:[.33,0],e:[.56,0],a:[.92,.1],u:[.26,1],o:[.6,1]},WIDE=[[0,''],[.33,'vi'],[.56,'ve'],[.92,'va']],ROUND=[[0,''],[.26,'vu'],[.6,'vo']];
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};let gape=[0,0];
const mouth=(o,r)=>{gape=[o,r];const w={'':0,vi:0,vu:0,ve:0,vo:0,va:0},put=(L,g)=>{if(g<=0)return;let i=1;while(i<L.length-1&&o>L[i][0])i++;const f=ease((o-L[i-1][0])/(L[i][0]-L[i-1][0]));w[L[i-1][1]]+=g*(1-f);w[L[i][1]]+=g*f};
 const k=ease((r-.2)/.6);put(WIDE,1-k);put(ROUND,k);let sum=w[''];for(const z of $('pics').children){const n=z.dataset.k;if(!(n in w)||z.dataset.bad)continue;sum+=w[n];z.classList.toggle('mouth',o>.004);z.style.opacity=o>.004&&w[n]>.003?(w[n]/sum).toFixed(3):''}};
const close=()=>{const [o,r]=gape,t0=performance.now();if(o<=.004)return mouth(0,0);const f=t=>{if(talking)return;const k=1-(t-t0)/170;mouth(k>0?o*ease(k):0,r);if(k>0)requestAnimationFrame(f)};requestAnimationFrame(f)};
const smooth=(x,h)=>{const o=new Float32Array(x.length),k=[];let s=0;for(let j=-h;j<=h;j++){const c=.5+.5*Math.cos(j/(h+1)*Math.PI);k.push(c);s+=c}for(let i=0;i<x.length;i++){let v=0;for(let j=-h;j<=h;j++)v+=x[Math.max(0,Math.min(x.length-1,i+j))]*k[j+h];o[i]=v/s}return o};
/* 音声の大きさと音の並びから、10ミリ秒ごとの口の開き o・丸さ r・声の強さ h を作る */
function track(b,v,ms){const d=b.getChannelData(0),q=b.sampleRate/100,n=Math.ceil(d.length/q)+12,e=new Float32Array(n);
 for(let i=0;i<n;i++){let s=0;const a=Math.floor(i*q),z=Math.min(d.length,Math.floor((i+2)*q));for(let j=a;j<z;j+=2)s+=d[j]*d[j];e[i]=z>a?Math.sqrt(s/((z-a)/2)):0}
 const top=[...e].sort((a,b)=>a-b)[Math.floor(n*.9)]||1,O=new Float32Array(n),R=new Float32Array(n),P=new Float32Array(n);let at=0,last=0;const lead=5;
 ms.forEach((m,i)=>{const a=Math.max(0,Math.round(at/10)-lead),z=Math.min(n,Math.round((at+m)/10)-lead),g=SHUT[v[i]];at+=m;for(let t=a;t<z;t++){if(g){O[t]=g[0];R[t]=last=g[1]}else{P[t]=1;R[t]=last}}});
 const E2=smooth(e,5),Q=smooth(O,7),T=smooth(R,10),Z=smooth(P,4),H=smooth(e,26);
 for(let t=0;t<n;t++){const l=Math.min(1,E2[Math.min(n-1,t+2)]/top);Q[t]=Q[t]*(.42+.62*Math.sqrt(l))*(1-Math.min(1,Z[t]*1.25))*(t>n-14?Math.max(0,(n-1-t)/13):1);H[t]=Math.min(1,H[t]/top)}
 return {o:smooth(Q,2),r:T,h:H}}

/* ---- 話すコマ ---- */
/* コマの番号は、元の動画の半コマきざみ(0〜478)。pose は、コマごとの頭の位置(横%・縦%・傾きの100倍) */
const Frames={ok:false,cut:[],part:0,src:[],pose:null,w:768,h:1024,bmp:new Map(),use:0,
 async load(note){const m=await get('fr/index.json');Frames.cut=m.cut;Frames.w=m.w;Frames.h=m.h;let n=0,q=[...Array(m.packs).keys()];
  const one=async()=>{while(q.length){const i=q.shift();for(let t=0;;t++)try{const o=await get('fr/'+i+'.json');for(const k in o)Frames.src[+k]=new Blob([bytes(o[k])],{type:'image/webp'});break}catch(e){if(t>1)throw e;await wait(800)}Frames.part=++n/m.packs;note?.(Frames.part)}};
  await Promise.all([one(),one(),one()]);Frames.ok=true},
 /* 絵を持っていない番号は、いちばん近い絵で代用する */
 pick(i){if(Frames.src[i])return i;for(let d=1;d<6;d++){if(Frames.src[i-d])return i-d;if(Frames.src[i+d])return i+d}return i},
 want(i){i=Frames.pick(i);let b=Frames.bmp.get(i);if(!Frames.src[i])return {p:Promise.resolve(),im:null};if(!b){b={use:0,im:null};Frames.bmp.set(i,b);b.p=createImageBitmap(Frames.src[i],{resizeWidth:Film.lite?480:600,resizeHeight:Film.lite?640:800}).then(im=>{b.im=im;if(b.dead)im.close()}).catch(()=>{Frames.bmp.delete(i)})}b.use=++Frames.use;return b},
 /* 使い終わった絵は手ばなす(スマホのメモリーを守る) */
 trim(max=130){const m=Frames.bmp;if(m.size<=max)return;for(const [i,b] of [...m].sort((a,b)=>a[1].use-b[1].use).slice(0,m.size-max)){b.dead=true;b.im?.close();m.delete(i)}}};

/* ---- 動画の澪 ---- */
const Film={ok:false,on:false,mute:false,el:{},cur:null,shown:null,at:0,more:0,since:0,job:null,drawn:0,missed:0,
 async load(){if(still)return;Frames.pose=await get('fr/pose.json');for(const k of ['nod1','nod2','tilt']){const P=Frames.pose[k],z=P[0];Film.far[k]=P.map(q=>Math.hypot((q[0]-z[0])*.061,(q[1]-z[1])*.082,(q[2]-z[2])*.03))}const x=document.createElement('video').canPlayType('video/webm; codecs="vp9"')?'webm':'mp4',box=$('film');
  for(const k of ['rest','nod1','nod2','tilt']){const q=await fetch(ver('film/'+k+'.'+x));if(!q.ok)throw 0;const v=document.createElement('video');v.muted=v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.loop=k==='rest';v.src=URL.createObjectURL(await q.blob());
   v.onerror=()=>{Film.ok=false};v.onended=()=>{if(Film.cur===k)Film.roll(k==='nod1'&&Film.more-->0?'nod2':'rest')};box.append(v);Film.el[k]=v}
  for(const k of ['A','B']){const c=document.createElement('canvas');c.width=600;c.height=800;box.append(c);Film.el[k]=c;c.g=c.getContext('2d',{alpha:false})}
  Film.ok=true},
 /* いま見えている絵の頭の位置 */
 head(k){const e=Film.el[k],P=Frames.pose;if(!e||!P)return null;const p=/^[AB]$/.test(k)?P.talk[e.node|0]:P[k]?.[Math.min(P[k].length-1,Math.round(e.currentTime*10))];return p?p.map((x,i)=>x/100+(e.off?.[i]||0)+(/^[AB]$/.test(k)&&e.off2?.[i]||0)):null},
 /* つなぎ目: 新しい絵の頭を、前の絵の頭の位置に合わせてから、ゆっくり本来の位置へもどす */
 shift(t){for(const k of [Film.shown,Film.prev]){const e=Film.el[k],a=e?.from;if(!a)continue;const d=1-ease((t-a.t)/1200);e.off=d>0?a.d.map(x=>x*d):null;e.style.transform=d>0?`translate(${e.off[0].toFixed(3)}%,${e.off[1].toFixed(3)}%) rotate(${e.off[2].toFixed(3)}deg)`:'';if(d<=0)e.from=null}},
 swap(k,quick){const n=Film.el[k],o=Film.el[Film.shown];if(n===o)return;const was=Film.head(Film.shown);n.from=n.off=null;n.style.transform='';const is=Film.head(k);
  if(was&&is){n.style.transformOrigin=is[0]+'% '+is[1]+'%';n.from={t:performance.now(),d:was.map((x,i)=>x-is[i])}}Film.prev=Film.shown;Film.shown=k;if(n.from)Film.shift(n.from.t);$('film').classList.toggle('quick',!!quick);for(const z of $('film').children){z.classList.toggle('old',z===o);z.classList.toggle('now',z===n)}
  clearTimeout(Film.t);Film.t=setTimeout(()=>{for(const z of $('film').children)if(z!==n){z.classList.remove('old');z.pause?.()}},520)},
 roll(k){const v=Film.el[k];if(!v||Film.cur===k)return;Film.cur=k;v.currentTime=0;v.playbackRate=k[0]==='n'?1.35:1;
  v.play().then(()=>{const f=()=>{if(Film.cur===k)Film.swap(k)};v.requestVideoFrameCallback?v.requestVideoFrameCallback(f):requestAnimationFrame(f)},e=>{if(e.name==='NotAllowedError')Film.ok=false})},
 nod(n=1){const t=performance.now();if(Film.cur!=='rest'||t-Film.at<3600)return;Film.at=t;Film.more=n>1?1:0;Film.roll(Math.random()<.5||n>1?'nod1':'nod2')},
 /* 静かな姿勢からの離れ(0.1秒ごと)。大きな動きの途中で話す時は、もどり道の同じ姿勢へ移り、早めにもどしてから話す */
 far:{},
 async settle(){const k=Film.cur,v=Film.el[k],F=Film.far[k];if(!Film.on||!F||Film.shown!==k)return;const at=()=>Math.min(F.length-1,Math.round(v.currentTime*10)),top=F.indexOf(Math.max(...F));let i=at();if(F[i]<=20)return;
  if(i<top){const P=Frames.pose[k],q=P[i],gap=x=>Math.hypot((P[x][0]-q[0])*.039,(P[x][1]-q[1])*.052);let j=top;for(let x=top;x<F.length;x++)if(gap(x)<gap(j))j=x;if(gap(j)<1.2)v.currentTime=j/10}v.playbackRate=k==='tilt'?2:1.6;for(let n=0;n<24&&Film.cur===k&&F[at()]>20;n++)await wait(40)},
 /* はじめの数枚を用意できたら true */
 async ready(path){if(!Film.ok||!Film.on||!Frames.ok||!path)return false;const N=new Set;for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1];if(near(a,b))for(let k=Math.min(a,b);k<=Math.max(a,b);k++)N.add(k);else for(let k=0;k<6;k++){N.add(Frames.pick(a+k));if(k<3)N.add(Frames.pick(b-k))}}const B=[...new Set([...N].map(Frames.pick))].slice(0,110).map(i=>Frames.want(i));
  Frames.trim();await Promise.race([Promise.all(B.map(b=>b.p)),wait(2500)]);return !!B[0].im},
 /* 画面の更新が遅い端末では、絵を小さくして軽くする */
 lite:(navigator.deviceMemory||8)<=3,gap:16,slim(dt){if(Film.lite||!Film.job)return;Film.gap+=(dt-Film.gap)*.03;if(Film.gap>34){Film.lite=true;for(const k of ['A','B']){const c=Film.el[k];if(Film.job.k!==k){c.width=480;c.height=640}}}},
 say(path,clock,rate){const k=Film.shown==='A'?'B':'A',z=Film.el[k];Film.cur=k;if(Film.lite&&z.width>500){z.width=480;z.height=640}z.node=path[0];Film.job={k,path,clock,rate,last:'',join:-1,t0:0,from:[0,0,0],res(t){const d=Math.exp(-(t-this.t0)/260);return this.from.map(v=>v*d)}};z.off2=null;Film.draw();Film.swap(k,true)},
 draw(){const J=Film.job;if(!J)return;const c=Math.max(0,J.clock()),x=(c<PRE?c:PRE+(c-PRE)*J.rate)*24,n=J.path.length-1;
  if(x>=n+.5){Film.job=null;Frames.trim(4);if(Film.cur===J.k)Film.roll('rest');return}
  /* 1枚分の間は、半コマの絵を順に出す。はなれたコマへ移る時だけ、前の動きを流したまま、0.1秒かけて重ねて移る */
  const step=i=>{const a=J.path[Math.min(n,i)],b=J.path[Math.min(n,i+1)];return [a,b,near(a,b)]},src=k=>Frames.cut.filter(c=>c<=k).length;
  for(let j=0,m=Film.lite?8:14;j<m;j++){const [a,b,go]=step(Math.floor(x)+j);if(go)for(let k=Math.min(a,b);k<=Math.max(a,b);k++)Frames.want(k);else{Frames.want(a);Frames.want(b)}}
  const T=Frames.pose.talk,V=Film.el[J.k],g=V.g,i=Math.floor(x),f=Math.min(1,x-i),[a,b,go]=step(i),now=performance.now();
  let p=go?Math.round(a+(b-a)*f):Math.round(b-2+2*f);if(!go&&(p<0||src(p)!==src(b)))p=b;p=Frames.pick(p);
  if(!go&&J.join!==i){J.join=i;const o=J.res(now);J.t0=now;J.from=T[a].map((v,k)=>(v-T[p][k])/100+o[k]);J.mix=[a,i]}
  let q=0,z=0;if(J.mix){q=1-ease((x-J.mix[1])/2.4);z=Frames.pick(Math.min(T.length-1,Math.round(J.mix[0]+(x-J.mix[1])*2)));if(q<=.02||src(z)!==src(J.mix[0])){q=0;J.mix=null}}
  const key=p+'|'+(q?z+'|'+q.toFixed(1):'');if(key===J.last)return;
  const A=Frames.bmp.get(p)?.im,B=q?Frames.bmp.get(z)?.im:null;if(!A){Film.missed++;Frames.want(p);return}
  const put=(im,c,o,al)=>{g.globalAlpha=al;if(Math.abs(o[0])+Math.abs(o[1])+Math.abs(o[2])<.03)return g.drawImage(im,0,0,V.width,V.height);const cx=T[c][0]/1e4*V.width,cy=T[c][1]/1e4*V.height;g.save();g.translate(cx+o[0]/100*V.width,cy+o[1]/100*V.height);g.rotate(o[2]*Math.PI/180);g.drawImage(im,-cx,-cy,V.width,V.height);g.restore()};
  const o=J.res(now);put(A,p,o,1);if(B)put(B,z,o.map((v,k)=>v+(T[p][k]-T[z][k])/100),q);V.off2=o;V.node=p;J.last=o.some(v=>Math.abs(v)>.03)?'':key;Film.drawn++;Frames.trim()},
 /* 毎コマ: 動画を出すか、写真にもどすかを決める */
 step(t){const w=Film.ok&&!(talking&&Film.mute);if(!w)Film.since=t;
  if(w&&!Film.on&&t-Film.since>260){Film.on=true;Film.cur=null;Film.roll('rest');setTimeout(()=>Film.on&&$('film').classList.add('on'),90)}
  else if(!w&&Film.on){Film.on=false;$('film').classList.remove('on');blink();setTimeout(()=>{if(!Film.on)for(const z of $('film').children)z.pause?.()},450)}
  if(Film.on){Film.draw();Film.shift(t)}}};

/* ---- しぐさ: 目標の姿勢へ、ばねのようになめらかに動く。傾き(度)・近さ・横・縦(%) ---- */
const POSE={rest:[0,1,0,0],listen:[-1.1,1.04,-.6,.5],think:[1,1,.9,0],happy:[.7,1.02,0,-.4],care:[-1.5,1.03,.5,.6],lean:[0,1.06,0,.9]};
let pose='rest',now=[...POSE.rest],vel=[0,0,0,0],nods=[],level=0,stress=0;
const pos=(k,ms)=>{pose=k;clearTimeout(pos.t);if(ms)pos.t=setTimeout(()=>pose='rest',ms)};
const nod=(d=1.1,n=1)=>{if(Film.on)return Film.nod(n);for(let i=0;i<n;i++)nods.push([performance.now()+i*640,d*(i?.7:1),620+Math.random()*160])};
if(!still){
 let last=performance.now();const seed=Math.random()*99,wave=(t,f)=>Math.sin(t*f+seed)*.6+Math.sin(t*f*1.71+seed*2)*.4;
 const live=t=>{Film.step(t);const Q=1,dt=Math.min(.05,(t-last)/1000);Film.slim(Math.min(120,t-last));last=t;const s=t/1000,G=POSE[pose];
  for(let i=0;i<4;i++){vel[i]+=((G[i]-now[i])*7-vel[i]*5.1)*dt;now[i]+=vel[i]*dt}
  level+=((talking?stress:0)-level)*Math.min(1,dt*3.2);
  let d=0;nods=nods.filter(n=>t<n[0]+n[2]);for(const [a,q,l] of nods)if(t>a)d+=q*Math.sin((t-a)/l*Math.PI)**2;
  if(Film.on)$('body').style.transform=`scale(${(1+(now[1]-1)*.35+Math.sin(s*1.3)*.0012).toFixed(4)})`;
  else $('body').style.transform=`translate(${(now[2]+wave(s,.53)*.34*Q+level*wave(s,1.05)*.4).toFixed(3)}%,${(now[3]+d+level*.6+wave(s,.41)*.12).toFixed(3)}%) rotate(${(now[0]+wave(s,.37)*.42*Q+level*wave(s,.83)*.75+d*.25).toFixed(3)}deg) scale(${(now[1]+Math.sin(s*1.45)*.0032+d*.004).toFixed(4)})`;
  requestAnimationFrame(live)};requestAnimationFrame(live);
 const eye=()=>setTimeout(()=>{if(!Film.on)blink();eye()},2600+Math.random()*3200);eye();
 /* 何もしていない時も、ときどき首をかしげたり、少し近づいたりする */
 const idle=()=>setTimeout(()=>{if(!talking&&!S.hearing&&!document.hidden&&(!Film.on||Film.cur==='rest')){const q=Math.random();if(Film.on&&q<.4)Film.roll('tilt');else if(q<.75)pos(rnd(['listen','care']),5000+Math.random()*3000);else if(!Film.on&&mood0==='calm')mood('smile')}idle()},9000+Math.random()*8000);idle()}

/* ---- 声: [mp3, 口の形の並び, それぞれのミリ秒, コマの順番] ---- */
let ctx=null,node=null,stop=null;const packs={},clips=new Map();
for(const e of['pointerdown','keydown'])addEventListener(e,()=>{try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state!=='running')ctx.resume()}catch(x){}},true);
const need=p=>packs[p]??=get('v/'+p+'.json').catch(()=>{delete packs[p];return {}});
/* コマの順番: 1文字目が始まりの位置、あとは前との差 */
const unpath=s=>{const o=[];let p=0;for(const w of s.split(' ')){p+=parseInt(w,36);o.push(p)}return o};
/* 高さを変えずに、ゆっくりにする(波形の合う所をさがして重ねる) */
function stretch(b,rate){const x=b.getChannelData(0),sr=b.sampleRate,N=Math.round(sr*.021)*2,H=N>>1,D=Math.round(sr*.009),L=Math.floor(x.length/rate),y=new Float32Array(L+N),w=new Float32Array(N);for(let i=0;i<N;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/N);
 let prev=-1;for(let o=0;o<L;o+=H){let a=Math.round(o*rate);if(prev>=0){const t=prev+H;let best=-2,ba=a;for(let d=-D;d<=D;d+=3){const p=a+d;if(p<0||p+N>=x.length||t+N>=x.length)continue;let c=0,e=1e-6,f=1e-6;for(let i=0;i<N;i+=6){const u=x[p+i],v=x[t+i];c+=u*v;e+=u*u;f+=v*v}c/=Math.sqrt(e*f);if(c>best){best=c;ba=p}}a=ba}
  for(let i=0;i<N&&a+i<x.length;i++)y[o+i]+=x[a+i]*w[i];prev=a}
 const out=ctx.createBuffer(1,L,sr);out.copyToChannel(y.subarray(0,L),0);return out}
/* 音の出だしを、作った時の時刻にそろえる(読みこみ方のちがいで、機種ごとに少しずれるため) */
function lead(b,on){if(on==null)return b;const x=b.getChannelData(0);let m=0;for(const v of x)m=Math.max(m,Math.abs(v));let i=0;while(i<x.length&&Math.abs(x[i])<=m*.05)i++;const cut=Math.round(i-on*b.sampleRate);S.lead=cut/b.sampleRate;if(Math.abs(cut)>b.sampleRate*.15||!cut)return b;const n=x.length-cut,o=ctx.createBuffer(1,n,b.sampleRate);if(cut>0)o.copyToChannel(x.subarray(cut),0);else o.copyToChannel(x,0,-cut);return o}
async function clip(k,slow){const id=k+(slow?'~':'');if(clips.has(id))return clips.get(id);if(!ctx)return null;let d,rate=1,o=await need(S.packOf(k));
 if(slow&&o[k+'s'])d=o[k+'s'];else{d=o[k];if(slow)rate=.74}if(!d)return null;
 try{let buf=lead(await ctx.decodeAudioData(bytes(d[0]).buffer),d[4]);if(rate<1)buf=stretch(buf,rate);const c={buf,rate,path:d[3]?unpath(d[3]):null,...track(buf,d[1],d[2].map(m=>m/rate))};clips.set(id,c);if(clips.size>60)clips.delete(clips.keys().next().value);return c}catch(e){return null}}
/* keep: すぐ次のせりふを話す時。静かな姿勢にもどさず、その場で待つ */
const hush=keep=>{run++;try{node?.stop()}catch(e){}node=null;if(stop){stop();stop=null}talking=false;stress=0;close();if(Film.job){Film.job=null;if(keep!==true)Film.roll('rest')}};
/* 話し終わったら true、途中で止めたら false */
async function speak(k,after='calm',slow=false){
 hush(true);const id=run;if(!still&&!S.failed&&!(Frames.ok&&Film.on)){for(let i=0;i<600&&!S.failed&&!(Frames.ok&&Film.on);i++){await wait(100);if(id!==run)return false}}
 if(S.jp&&k in S.lines)k='J'+k;const c=await clip(k,slow);if(id!==run)return false;if(!c){if(/^[AB]$/.test(Film.cur||''))Film.roll('rest');return true}
 let F=false;if(!still){await Film.settle();if(id!==run)return false;F=await Film.ready(c.path);if(id!==run)return false}
 Film.mute=!F;mood('calm');if(pose==='think')pose='rest';talking=true;if(ctx.state!=='running')try{await ctx.resume()}catch(e){}if(id!==run)return false;
 let own=0;try{own=(+localStorage.mioSync||0)/1000}catch(e){}
 const lag=(ctx.outputLatency||ctx.baseLatency||0)+own,base=ctx.currentTime+(F?PRE:.12),n=ctx.createBufferSource();n.buffer=c.buf;n.connect(ctx.destination);n.start(base);node=n;
 /* 声の時計。細かいきざみは画面の時計で補う */
 let p0=performance.now(),c0=ctx.currentTime;const time=()=>{const p=performance.now(),t=c0+(p-p0)/1000;if(Math.abs(t-ctx.currentTime)>.07){p0=p;c0=ctx.currentTime;return c0}return t};
 if(F)Film.say(c.path,()=>time()-base-lag+PRE,c.rate);S.last={k,film:F,base,lag};
 return new Promise(done=>{stop=()=>done(false);const end=c.buf.duration*1000;
  const tick=()=>{if(id!==run)return;const t=(time()-base-lag)*1000;if(t>=end){talking=false;stop=null;stress=0;close();mood(after);return done(true)}
   const x=Math.max(0,t/10),i=Math.min(c.o.length-2,Math.floor(x)),f=x-i,at=A=>A[i]*(1-f)+A[i+1]*f;stress=at(c.h);if(!still&&t>0&&!F)mouth(at(c.o),at(c.r));requestAnimationFrame(tick)};tick()})}
/* 画面にもどってきた時、止まっていた動画を動かす */
document.addEventListener('visibilitychange',()=>{const v=Film.el[Film.cur];if(!document.hidden&&Film.on&&v?.paused&&!v.ended)v.play().catch(()=>{})});
/* 読みこみ: 先に静かな動画、つぎに話すコマ */
const load=async note=>{if(still)return;try{await Film.load();await Frames.load(note)}catch(e){S.failed=true;note?.(-1)}};
Object.defineProperty(S,'talking',{get:()=>talking});Object.defineProperty(S,'ctx',{get:()=>ctx});
return Object.assign(S,{ver,speak,hush,nod,pos,mood,faces,need,load,rnd,Film,Frames})})();
