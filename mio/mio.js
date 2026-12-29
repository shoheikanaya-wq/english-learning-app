/* 澪の体と声。
   ・静か / うなずく / 首をかしげる は動画(film/)
   ・話す時は、話す動画(film/talk)を、ほぼ元の速さのまま流す。せりふごとに「どこから流すか」(segs)が決まっている
     動画の速さは、口が声に合うように、ゆるやかに変える(times)。始まりと終わりには、待機の姿とつなぐ短い動きを入れる
     動画が動き出したのを見てから声を出すので、口と声がずれない
   ・動画を読めない時や、動きを減らす設定の時は、写真の切りかえ(faces, mouth)で動く */
const Mio=(()=>{
const $=i=>document.getElementById(i),rnd=a=>a[Math.floor(Math.random()*a.length)];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const BUILD='570',ver=u=>u+'?b='+BUILD; // 版を変えたら番号も変える(古い読みこみを使わせない)
const get=u=>fetch(ver(u)).then(r=>{if(!r.ok)throw 0;return r.json()});
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const wait=ms=>new Promise(z=>setTimeout(z,ms));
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

/* ---- 話す動画 ---- */
/* pose.talk は、話す動画の1枚ごとの頭の位置(横%・縦%・傾きの100倍)。src: もとの動画の枚数, en/ex: 始まり・終わりの動きの置き場所 */
const Frames={ok:false,part:0,pose:null,src:1440,one:240,at:t=>Math.max(0,Math.min(Frames.pose.talk.length-1,Math.floor(t*24)))};

/* ---- 動画の澪 ---- */
const Film={ok:false,on:false,mute:false,el:{},cur:null,shown:null,at:0,more:0,since:0,job:null,log:[],
 async load(note){if(still)return;const c=document.createElement('video'),h264=c.canPlayType('video/mp4; codecs="avc1.640028"'),x=h264?'mp4':'webm',box=$('film');
  const file=async(k,far)=>{const q=await fetch(ver('film/'+k+'.'+x));if(!q.ok)throw 0;if(!far||!q.body)return q.blob();const R=q.body.getReader(),all=+q.headers.get('content-length')||11e6,o=[];let n=0;for(;;){const {done,value}=await R.read();if(done)break;o.push(value);n+=value.length;Frames.part=Math.min(.99,n/all);note?.(Frames.part)}return new Blob(o,{type:'video/'+x})};
  const make=(k,url)=>{const v=document.createElement('video');v.muted=v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.src=url;v.onerror=()=>{Film.ok=false};box.append(v);return Film.el[k]=v};
  Frames.pose=await get('fr/pose.json');for(const k of ['rest','nod1','nod2','tilt']){const P=Frames.pose[k],z=P[0];Film.far[k]=P.map(q=>Math.hypot((q[0]-z[0])*.061,(q[1]-z[1])*.082,(q[2]-z[2])*.03))}
  for(const k of ['rest','nod1','nod2','tilt']){const v=make(k,URL.createObjectURL(await file(k)));v.loop=k==='rest';v.onended=()=>{if(Film.cur===k)Film.roll(k==='nod1'&&Film.more-->0?'nod2':'rest')}}
  {const c=document.createElement('canvas');c.width=768;c.height=1024;box.append(c);Film.cv=c;Film.g=c.getContext('2d',{alpha:false});Film.bg=null}Film.ok=true;let u;for(let t=0;;t++)try{u=URL.createObjectURL(await file('talk',true));break}catch(e){if(t>1)throw e;await wait(800)}
  for(const k of ['A','B','C','D'])make(k,u);await Promise.all(['A','B','C','D'].map(k=>new Promise(z=>{const v=Film.el[k];if(v.readyState>1)return z();v.onloadeddata=()=>z();setTimeout(z,6000);v.load()})));Frames.ok=true;note?.(1)},
 /* いま見えている絵の頭の位置 */
 head(k){const e=Film.el[k],P=Frames.pose;if(!e||!P)return null;const p=/^[A-D]$/.test(k)?P.talk[Frames.at(e.currentTime)]:P[k]?.[Math.min(P[k].length-1,Math.round(e.currentTime*10))];return p?p.map((x,i)=>x/100+(e.off?.[i]||0)):null},
 /* つなぎ目: 新しい絵の頭を、前の絵の頭の位置に合わせてから、ゆっくり本来の位置へもどす */
 shift(t){for(const k of [Film.shown,Film.prev]){const e=Film.el[k],a=e?.from;if(!a)continue;const d=1-ease((t-a.t)/1200);e.off=d>0?a.d.map(x=>x*d):null;if(d<=0)e.from=null}},
 swap(k,quick){const n=Film.el[k],o=Film.el[Film.shown];if(n===o)return;const was=Film.head(Film.shown);n.from=n.off=null;const is=Film.head(k),t=performance.now();
  if(quick==='same'){if(o&&o!==Film.el.rest)o.pause();if(o?.from){n.from=o.from;n.org=o.org}}
  else if(was&&is){n.org=is;n.from={t,d:was.map((x,i)=>x-is[i])}}
  Film.fade=o&&quick!=='same'?{o,t,l:quick?260:450}:null;Film.prev=Film.shown;Film.shown=k;Film.swapAt=t+(quick==='same'?90:quick?290:480);if(n.from)Film.shift(t);
  clearTimeout(Film.t);Film.t=setTimeout(()=>{for(const z of Object.values(Film.el))if(z!==n){const J=Film.job;if(!J||!J.S.some((q,i)=>i>J.i&&Film.el[q.k]===z&&q.go))z.pause()}},520)},
 /* 1枚の画面に、いまの動画の絵だけを描く。動画を重ねて切りかえると、別の動画の絵が一瞬見えることがあるため */
 paint(t){const v=Film.el[Film.shown],c=Film.cv;if(!v||v.readyState<2)return;const F=Film.fade,q=F?Math.min(1,(t-F.t)/F.l):1,key=q>=1&&!v.off?Film.shown+v.currentTime.toFixed(3):'';if(key&&key===Film.key)return;Film.key=key;
  const g=Film.g,w=c.width,h=c.height,put=(e,al)=>{g.globalAlpha=al;const o=e.off;if(!o)return g.drawImage(e,0,0,w,h);const x=e.org[0]*w/100,y=e.org[1]*h/100;g.save();g.translate(x+o[0]*w/100,y+o[1]*h/100);g.rotate(o[2]*Math.PI/180);g.drawImage(e,-x,-y,w,h);g.restore()};
  if(q<1&&F.o.readyState>1){put(F.o,1);put(v,ease(q))}else{if(v.off&&Film.bg)g.drawImage(Film.bg,0,0,w,h);put(v,1);if(q>=1)Film.fade=null}},
 roll(k,how){const v=Film.el[k];if(!v||Film.cur===k)return;Film.cur=k;v.currentTime=0;v.playbackRate=k[0]==='n'?1.35:1;
  v.play().then(()=>{const f=()=>{if(Film.cur===k)Film.swap(k,how)};v.requestVideoFrameCallback?v.requestVideoFrameCallback(f):requestAnimationFrame(f)},e=>{if(e.name==='NotAllowedError')Film.ok=false})},
 nod(n=1){const t=performance.now();if(Film.cur!=='rest'||t-Film.at<3600)return;Film.at=t;Film.more=n>1?1:0;Film.roll(Math.random()<.5||n>1?'nod1':'nod2')},
 /* 静かな姿勢からの離れ(0.1秒ごと)。大きな動きの途中で話す時は、もどり道の同じ姿勢へ移り、早めにもどしてから話す */
 far:{},
 async settle(){const k=Film.cur,v=Film.el[k],F=Film.far[k];if(!Film.on||!F||Film.shown!==k)return;const at=()=>Math.min(F.length-1,Math.round(v.currentTime*10)),i=at();if(F[i]<=5)return;
  /* 首をかしげて止まっている間などは、もどる直前の同じ姿勢まで進める */
  const P=Frames.pose[k],q=P[i],gap=x=>Math.hypot((P[x][0]-q[0])*.039,(P[x][1]-q[1])*.052)+Math.abs(P[x][2]-q[2])*.02;let j=i;if(k!=='rest')for(let x=i+1;x<F.length;x++)if(gap(x)<1.1)j=x;if(j>i+1)v.currentTime=j/10;
  const r=v.playbackRate;v.playbackRate=k==='rest'?1.5:1.9;for(let n=0;n<45&&Film.cur===k&&F[at()]>5;n++)await wait(40);if(k==='rest')v.playbackRate=r},
 /* 動画 v を f 枚目に合わせて、絵が出せるまで待つ */
 seek(v,f){v.pause();const t=(f+.5)/24;return new Promise(z=>{let n=0;const ok=()=>{if(n++)return;v.removeEventListener('seeked',ok);z(v.readyState>1)};if(Math.abs(v.currentTime-t)<.01&&v.readyState>1&&!v.seeking)return ok();v.addEventListener('seeked',ok);v.currentTime=t;setTimeout(ok,2500)})},
 /* 次の場面 q を、見えない所で用意する。場面のつなぎ目の前後は同じ絵なので、少し前から流しておいて、そっと入れかえる */
 lead:q=>q.f<Frames.src?Math.min(6,q.f%Frames.one):4,
 /* あいている動画に、2つ先の場面まで頭出しをしておく */
 prep(J){for(let i=J.i+1;i<Math.min(J.S.length,J.i+3);i++){const q=J.S[i];if(q.k)continue;const k=['A','B','C','D'].find(k=>k!==J.k&&k!==Film.shown&&!J.S.some((z,j)=>j>=J.i&&z.k===k)&&k!==Film.prev);if(!k)return;q.k=k;q.set=q.go=false;Film.seek(Film.el[k],q.f-Film.lead(q)).then(()=>{q.set=true})}},
 async ready(c){const S=c.segs;if(!Film.ok||!Film.on||!Frames.ok||!S)return false;for(const q of S)q.k=null;const k=['A','B','C','D'].find(k=>k!==Film.shown&&k!==Film.prev)||'A';S[0].k=Film.k=k;const J={S,i:0,k};Film.prep(J);const ok=await Film.seek(Film.el[k],S[0].f);for(let i=0;i<40&&S[1]?.k&&!S[1].set;i++)await wait(10);return ok},
 /* 動画を流しはじめ、本当に動き出したら、声を出すまでの残り(秒)を返す */
 async go(c,slow){const k=Film.k,v=Film.el[k],t0=v.currentTime;v.playbackRate=slow;try{await v.play()}catch(e){return null}for(let i=0;i<60&&v.currentTime<=t0+.001;i++)await new Promise(z=>requestAnimationFrame(z));
  if(v.currentTime<=t0)return null;Film.cur=k;Film.swap(k,true);return (-c.times[0]-(v.currentTime-t0))/slow},
 /* clock(): 声の時刻(秒)。times[i]: i枚目を出す時刻 */
 say(c,clock,slow){Film.job={k:Film.cur,S:c.segs,T:c.times,n:c.times.length,i:0,at:0,clock,slow,ending:false}},
 /* いま出すべき枚数と、その時の速さ */
 where(J,t){const T=J.T;t*=J.slow;while(J.at<J.n-2&&T[J.at+1]<=t)J.at++;const i=J.at,d=T[i+1]-T[i];return [i+(t-T[i])/d,J.slow/(24*d)]},
 /* 毎コマ: 声の時計と動画のずれを見て、少しずつ直す。つぎの場面は、先に見えない所で動かしておいてから移る */
 draw(){const J=Film.job;if(!J)return;const [x,rate]=Film.where(J,J.clock()),c=J.S[J.i],v=Film.el[J.k],e=v.currentTime*24-.5-(c.f+x-c.x);
  Film.trim(v,e,rate);if(Film.log.length<4000)Film.log.push([J.i,+x.toFixed(2),+e.toFixed(2)]);
  Film.prep(J);
  for(let i=J.i+1;i<J.S.length&&i<J.i+3;i++){const q=J.S[i],w=q.k&&Film.el[q.k];if(!w||!q.set)continue;if(!q.go&&x>=q.x-Film.lead(q)-1){q.go=true;w.playbackRate=rate;w.play().catch(()=>{})}if(q.go){q.e=w.currentTime*24-.5-(q.f+x-q.x);const z=Math.max(.3,Math.min(3,rate*(1-Math.max(-1.2,Math.min(.7,q.e*.4)))));if(Math.abs(z-w.playbackRate)>.05)w.playbackRate=z}}
  const q=J.S[J.i+1];
  if(q){if(x>=q.x-(q.l<30&&q.f>=Frames.src||c.f>=Frames.src?1.8:3)&&q.go&&!Film.el[q.k].seeking&&(Math.abs(q.e-e)<.6||x>=q.x-.3)){Film.el[q.k].playbackRate=rate;J.k=Film.cur=q.k;J.i++;J.ending=J.i===J.S.length-1;Film.swap(q.k,'same');if(J.ending){const z=Film.el.rest;z.pause();z.currentTime=0}}}
  else if(x>=J.n-3){Film.job=null;v.pause();if(Film.cur===J.k)Film.roll('rest','same')}},
 trim(v,e,rate){const a=Math.abs(e);if(a>7&&!v.seeking){v.currentTime=Math.max(0,v.currentTime-e/24);return}const z=Math.max(.5,Math.min(2,rate*(1-Math.sign(e)*Math.max(0,Math.min(.15,(a-.3)*.09)))));if(Math.abs(z-v.playbackRate)>.03)v.playbackRate=z},
 /* 毎コマ: 動画を出すか、写真にもどすかを決める */
 step(t){const w=Film.ok&&!(talking&&Film.mute);if(!w)Film.since=t;
  if(w&&!Film.on&&t-Film.since>260){Film.on=true;Film.cur=null;Film.roll('rest');setTimeout(()=>Film.on&&$('film').classList.add('on'),90)}
  else if(!w&&Film.on){Film.on=false;$('film').classList.remove('on');blink();setTimeout(()=>{if(!Film.on)for(const z of Object.values(Film.el))z.pause()},450)}
  if(Film.on){Film.draw();Film.shift(t);Film.paint(t)}}};

/* ---- しぐさ: 目標の姿勢へ、ばねのようになめらかに動く。傾き(度)・近さ・横・縦(%) ---- */
const POSE={rest:[0,1,0,0],listen:[-1.1,1.04,-.6,.5],think:[1,1,.9,0],happy:[.7,1.02,0,-.4],care:[-1.5,1.03,.5,.6],lean:[0,1.06,0,.9]};
let pose='rest',now=[...POSE.rest],vel=[0,0,0,0],nods=[],level=0,stress=0;
const pos=(k,ms)=>{pose=k;clearTimeout(pos.t);if(ms)pos.t=setTimeout(()=>pose='rest',ms)};
const nod=(d=1.1,n=1)=>{if(Film.on)return Film.nod(n);for(let i=0;i<n;i++)nods.push([performance.now()+i*640,d*(i?.7:1),620+Math.random()*160])};
if(!still){
 let last=performance.now();const seed=Math.random()*99,wave=(t,f)=>Math.sin(t*f+seed)*.6+Math.sin(t*f*1.71+seed*2)*.4;
 const live=t=>{Film.step(t);const Q=1,dt=Math.min(.05,(t-last)/1000);last=t;const s=t/1000,G=POSE[pose];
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
/* 流す場面: 「始まりのコマ,長さ」の並び。はじめは待機からの動き、おわりは待機への動き。
   times: 声の始まりを0とした、1枚ごとの時刻。数字1つが1枚で、その枚を出す長さ(1/384秒の何倍か)を36進で書いてある */
const unseg=s=>{let x=0;const S=s.split(' ').map((w,i,A)=>{const [f,l]=w.split(',').map(Number),o={f,l,x,k:null};x+=l;return o});return S};
const untime=(t0,s)=>{const o=[t0];let t=t0;for(const c of s){t+=parseInt(c,36)/384;o.push(t)}return o};
/* 高さを変えずに、ゆっくりにする(波形の合う所をさがして重ねる) */
function stretch(b,rate){const x=b.getChannelData(0),sr=b.sampleRate,N=Math.round(sr*.021)*2,H=N>>1,D=Math.round(sr*.009),L=Math.floor(x.length/rate),y=new Float32Array(L+N),w=new Float32Array(N);for(let i=0;i<N;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/N);
 let prev=-1;for(let o=0;o<L;o+=H){let a=Math.round(o*rate);if(prev>=0){const t=prev+H;let best=-2,ba=a;for(let d=-D;d<=D;d+=3){const p=a+d;if(p<0||p+N>=x.length||t+N>=x.length)continue;let c=0,e=1e-6,f=1e-6;for(let i=0;i<N;i+=6){const u=x[p+i],v=x[t+i];c+=u*v;e+=u*u;f+=v*v}c/=Math.sqrt(e*f);if(c>best){best=c;ba=p}}a=ba}
  for(let i=0;i<N&&a+i<x.length;i++)y[o+i]+=x[a+i]*w[i];prev=a}
 const out=ctx.createBuffer(1,L,sr);out.copyToChannel(y.subarray(0,L),0);return out}
/* 音の出だしを、作った時の時刻にそろえる(読みこみ方のちがいで、機種ごとに少しずれるため) */
function lead(b,on){if(on==null)return b;const x=b.getChannelData(0);let m=0;for(const v of x)m=Math.max(m,Math.abs(v));let i=0;while(i<x.length&&Math.abs(x[i])<=m*.05)i++;const cut=Math.round(i-on*b.sampleRate);S.lead=cut/b.sampleRate;if(Math.abs(cut)>b.sampleRate*.15||!cut)return b;const n=x.length-cut,o=ctx.createBuffer(1,n,b.sampleRate);if(cut>0)o.copyToChannel(x.subarray(cut),0);else o.copyToChannel(x,0,-cut);return o}
async function clip(k,slow){const id=k+(slow?'~':'');if(clips.has(id))return clips.get(id);if(!ctx)return null;let d,rate=1,o=await need(S.packOf(k));
 if(slow&&o[k+'s'])d=o[k+'s'];else{d=o[k];if(slow)rate=.74}if(!d)return null;
 try{let buf=lead(await ctx.decodeAudioData(bytes(d[0]).buffer),d[4]);if(rate<1)buf=stretch(buf,rate);const c={buf,rate,segs:d[3]?unseg(d[3]):null,times:d[3]?untime(d[5],d[6]):null,...track(buf,d[1],d[2].map(m=>m/rate))};clips.set(id,c);if(clips.size>60)clips.delete(clips.keys().next().value);return c}catch(e){return null}}
/* keep: すぐ次のせりふを話す時。静かな姿勢にもどさず、その場で待つ */
const hush=keep=>{const said=!talking;run++;try{node?.stop()}catch(e){}node=null;if(stop){stop();stop=null}talking=false;stress=0;close();if(Film.job&&!(keep===true&&(said||Film.job.ending))){Film.job=null;Film.roll('rest')}};
/* 話し終わったら true、途中で止めたら false */
async function speak(k,after='calm',slow=false){
 hush(true);const id=run;if(!still&&!S.failed&&!(Frames.ok&&Film.on)){for(let i=0;i<600&&!S.failed&&!(Frames.ok&&Film.on);i++){await wait(100);if(id!==run)return false}}
 if(S.jp&&k in S.lines)k='J'+k;const c=await clip(k,slow);if(id!==run)return false;if(!c){if(/^[A-D]$/.test(Film.cur||''))Film.roll('rest');return true}
 let F=false;if(!still){await Film.settle();if(id!==run)return false;for(let i=0;i<90&&Film.job;i++){await wait(15);if(id!==run)return false}F=await Film.ready(c);if(id!==run)return false;
  /* 前の切りかわりが終わってから動き出す(顔が二重に見えないように) */
  for(let i=0;F&&i<90&&(Film.job||Film.cur!==Film.shown||performance.now()<Film.swapAt);i++){await wait(15);if(id!==run)return false}}
 Film.mute=!F;mood('calm');if(pose==='think')pose='rest';talking=true;if(ctx.state!=='running')try{await ctx.resume()}catch(e){}if(id!==run)return false;
 let own=0;try{own=(+localStorage.mioSync||0)/1000}catch(e){}
 const lag=(ctx.outputLatency||ctx.baseLatency||0)+own,R=c.rate;let left=.12;
 if(F){const g=await Film.go(c,R);if(id!==run)return false;if(g===null){F=false;Film.mute=true}else left=g}
 const base=Math.max(ctx.currentTime+.01,ctx.currentTime+left-lag),n=ctx.createBufferSource();n.buffer=c.buf;n.connect(ctx.destination);n.start(base);node=n;
 /* 声の時計。細かいきざみは画面の時計で補う */
 let p0=performance.now(),c0=ctx.currentTime;const time=()=>{const p=performance.now(),t=c0+(p-p0)/1000;if(Math.abs(t-ctx.currentTime)>.07){p0=p;c0=ctx.currentTime;return c0}return t};
 if(F)Film.say(c,()=>time()-base-lag,R);S.last={k,film:F,base,lag,left};
 return new Promise(done=>{stop=()=>done(false);const end=c.buf.duration*1000;
  const tick=()=>{if(id!==run)return;const t=(time()-base-lag)*1000;if(t>=end){talking=false;stop=null;stress=0;close();mood(after);return done(true)}
   const x=Math.max(0,t/10),i=Math.min(c.o.length-2,Math.floor(x)),f=x-i,at=A=>A[i]*(1-f)+A[i+1]*f;stress=at(c.h);if(!still&&t>0&&!F)mouth(at(c.o),at(c.r));requestAnimationFrame(tick)};tick()})}
/* 画面にもどってきた時、止まっていた動画を動かす */
document.addEventListener('visibilitychange',()=>{const v=Film.el[Film.cur];if(!document.hidden&&Film.on&&v?.paused&&!v.ended)v.play().catch(()=>{})});
/* 読みこみ: 先に静かな動画、つぎに話すコマ */
const load=async note=>{if(still)return;try{await Film.load(note)}catch(e){S.failed=true;note?.(-1)}};
Object.defineProperty(S,'talking',{get:()=>talking});Object.defineProperty(S,'ctx',{get:()=>ctx});
return Object.assign(S,{ver,speak,hush,nod,pos,mood,faces,need,load,rnd,Film,Frames})})();
