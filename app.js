{
// 澪と英会話。会話の決まりは data.js。「返事を決める所」(follow・guess)と「顔と声を出す所」(say)は分けてある
const VER='1.16.0',MEDIA='mio-media-1',AGAIN=8;
const $=i=>document.getElementById(i),V={};let step=-1,run=0;
const wait=ms=>new Promise(r=>setTimeout(r,ms)),limit=(p,ms,v)=>Promise.race([p,wait(ms).then(()=>{if(v===undefined)throw{code:'time'};return v})]);

// ---- 映像 ----
// 待ち姿(idle)は、HOLD の時刻で必ず「基準の姿」を通る。せりふの動画は、どれも基準の姿で始まり、話したあと待ち姿の途中へもどる所まで
// 1本に作ってある(l番号)。すぐ次のせりふへ続く時用(r番号)は、基準の姿で終わる。j番号は日本語で話す動画
// だから切りかえは、いつも2つの画面が同じ絵になっている時に行う。重ねたり、ずれを直したりはしない
// CLIP: 動画の名前:[話し始め, 言い終わり, もどり始め, その時の待ち姿の時刻](秒)。作り方は道具の build.py
let cur=null,homing=null;
const face1=(k,on)=>{const v=V[k]?.v;if(v){v.style.zIndex=on?2:1;v.style.opacity=on?1:.01}};
function cut(k){const o=cur;if(k===o)return;cur=k;face1(k,1);if(o)requestAnimationFrame(()=>{if(cur!==o){face1(o,0);V[o]?.v?.pause()}})}
// 動画が t 秒まで進むのを待つ。3秒止まったままなら、あきらめて先へ進む
const reach=(v,t,ok=()=>true)=>new Promise(end=>{let was=-1,at=performance.now();const f=()=>{if(!ok())return end(false);const n=performance.now();if(v.currentTime!==was){was=v.currentTime;at=n}else if(n-at>3000)return end(true);if(v.currentTime>=t||v.ended)return end(true);tick(f)};f()});
// 言い終わったら、裏で待ち姿を同じ所から流し始め、同じ絵になった所で替わる
function home(k){const v=V[k].v,[,e,o,q]=CLIP[k],w=V.idle.v;
 const p=(async()=>{await reach(v,e);w.pause();w.loop=true;await seek(w,q+.01);await reach(v,o);await w.play().catch(()=>{});await reach(v,o+36/24);if(cur===k)cut('idle')})().finally(()=>{if(homing===p)homing=null});return homing=p}
// 待ち姿が基準の姿を通るまで待つ
const atBase=async()=>{const w=V.idle.v;if(w.paused)await w.play().catch(()=>{});for(const end=performance.now()+3000;performance.now()<end;await new Promise(r=>tick(r))){const t=w.currentTime;if(HOLD.some(h=>t>=h-.01&&t<h+.07))return}};

// ---- 動画の読みこみ ----  話す動画を映す画面(video)は3つだけを使い回す
const B={},POOL=[];let hold='',next='';// これから映す動画。横取りしない
const blob=k=>{if(!B[k]){const old=Object.keys(B).filter(x=>x!=='idle'&&!V[x]);if(old.length>10)delete B[old[0]];
 B[k]=fetch(`m/${k}.mp4`).then(r=>{if(!r.ok)throw Error(k);return r.blob()}).catch(e=>{delete B[k];throw e})}return B[k]};
const load=k=>{if(V[k])return V[k].p;const h=V[k]={};return h.p=(async()=>{const b=await blob(k),q=k==='idle';let v;
 const s=q||POOL.length<3?null:POOL.find(s=>s.k!==cur&&s.k!==hold&&s.k!==next);
 if(s){POOL.splice(POOL.indexOf(s),1);v=s.v;v.pause();delete V[s.k];URL.revokeObjectURL(v.src)}
 else{v=document.createElement('video');v.playsInline=true;v.preload='auto';v.muted=q;$('s').prepend(v)}
 if(!q)POOL.push({v,k});h.v=v;v.src=URL.createObjectURL(b);
 await new Promise((ok,ng)=>{v.onloadeddata=ok;v.onerror=ng;v.load()});return v})().catch(e=>{if(V[k]===h)delete V[k];throw e})};
const seek=(v,t)=>Math.abs(v.currentTime-t)<.03?Promise.resolve():new Promise(ok=>{const f=()=>{clearTimeout(q);v.removeEventListener('seeked',f);ok()},q=setTimeout(f,1500);v.addEventListener('seeked',f);v.currentTime=t});
const tick=f=>{let d=0;const g=()=>{if(!d){d=1;f(performance.now())}};requestAnimationFrame(g);setTimeout(g,80)};
// 返答例の次に出る動画を、1本ずつ先に取っておく
let aheadId=0;async function ahead(){const me=++aheadId,ks=new Set;if(scene){const n=scene.s.turns[scene.k+1];if(n!==undefined)for(const i of turn(n).ids)ks.add(name(i,n!==undefined&&turn(n).ids.length>1&&i===turn(n).ids[0]))}else for(const e of shown()){const [q,l]=parse(e[4]||'pick');for(const n of l.split('/'))if(TALK[n]&&!gone.has(n)){if(q)ks.add(name(q,1));ks.add(name(lineOf(n,q)))}}
 for(const k of ks){if(me!==aheadId)return;await blob(k).catch(()=>{})}}

// ---- 声 ----  日本語訳(n番号)と返答例(e番号_番号)の読み上げ
const PHONE=matchMedia('(pointer:coarse)').matches,A=new Audio(),hush=()=>A.pause(),
 speak=f=>new Promise(ok=>{A.onended=A.onerror=A.onpause=()=>ok();A.src=`v/${REDO[f]||f}.mp3`;A.play().catch(()=>ok())}),
 sample1=x=>limit(speak(x[3]),15000,false);
// ex: 今のせりふの返答例ぜんぶ。画面には PER 個ずつ見せる(page 番目)
const PER=3;let page=0;const shown=()=>ex.slice(page*PER,page*PER+PER);
let now=null,ex=[],scene=null;const seen=[];
// node: 今いる話題の流れ(TALK の名前) lastR: 直前の反応 visits: 通った回数
let node=null,lastR=0,asked=false;const visits={};

// ---- 採点 ----  聞き取られた文字を、言おうとした文と単語ごとに比べる(声の音そのものは調べていない)
let goal=null,drill=false,card=false;
const SHORT={"i'm":'i am',"i'll":'i will',"i'd":'i would',"i've":'i have',"it's":'it is',"that's":'that is',"don't":'do not',"haven't":'have not',"you're":'you are',"can't":'can not',"cannot":'can not',"what's":'what is',"wanna":'want to',"gonna":'going to',"its":'it is',"im":'i am',"ive":'i have',"dont":'do not',"havent":'have not',"thats":'that is',"cant":'can not',"ok":'okay',"1":'one',"2":'two',"3":'three',"4":'four',"5":'five',"6":'six',"7":'seven',"8":'eight',"9":'nine',"10":'ten'};
const words=t=>t.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9' ]/g,' ').split(/\s+/).filter(Boolean);
const flat=t=>words(t).flatMap(w=>(SHORT[w]||w).split(' '));
function near(a,b){const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const q=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]!==b[j-1]));p=q}}return 1-d[b.length]/Math.max(a.length,b.length,1)}
// 言おうとした文 a と聞こえた文 b をならべて、点数と、ちがって聞こえた単語を出す
function compare(a,b){const A=flat(a),B=flat(b),n=A.length,m=B.length,c=Array.from({length:n+1},()=>Array(m+1).fill(0));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--){const e=A[i]===B[j]?1:near(A[i],B[j])*.5;c[i][j]=Math.max(e+c[i+1][j+1],c[i+1][j],c[i][j+1])}
 const miss=[];let i=0,j=0;while(i<n){if(j<m){const e=A[i]===B[j]?1:near(A[i],B[j])*.5;if(c[i][j]===e+c[i+1][j+1]){if(e<1)miss.push([A[i],B[j]]);i++;j++;continue}if(c[i][j]===c[i][j+1]){j++;continue}}miss.push([A[i],'']);i++}
 return{score:Math.max(0,Math.min(100,Math.round(100*c[0][0]/Math.max(n,1)-Math.max(0,m-n)*4))),miss}}
const TIPS=[[/^th(ank|ing|ink|ree|ird)|th$/,/th/,'th は、舌の先を上の歯に軽く当てて、息だけを出します。「ス」にしないのがコツ。'],[/th/,/th/,'th は、舌の先を上の歯に軽く当てて、声を出しながらふるわせます。「ザ」「ダ」にしないのがコツ。'],
 [/^r|[bcdfgkpt]r/,/r/,'r は、舌をどこにも付けず、くちびるを少し丸めてから言います。'],[/l/,/l/,'l は、舌の先を上の前歯のうらに付けて言います。'],[/v/,/v/,'v は、上の歯を下くちびるに軽く当てて、声をふるわせます。「ブ」にしないのがコツ。'],[/^f|ph/,/f|ph/,'f は、上の歯を下くちびるに軽く当てて、息だけを出します。'],[/^w/,/^w/,'w は、くちびるをしっかり丸めて、前に出してから言います。'],[/r[a-z]?$/,/r/,'最後の r は、口をあまり開けず、舌を少しうしろへ引いて伸ばします。']];
function tip([w,h]){if(w===h+'s'||w===h+'es')return'最後の s(ス・ズ)を、小さく短く付けます。';const t=TIPS.find(([a,b])=>a.test(w)&&!b.test(h));if(t)return t[2];
 if(/[^aeiouy]e?$/.test(w)&&w.length>2)return'最後の音のあとに「ウ」や「オ」を足さず、短く止めます。';return h?'母音(ア・イ・ウ・エ・オの音)を、少し長めにはっきり言います。':'小さくなって聞こえなかったようです。前の単語に続けて、少し強めに言います。'}
const praise=n=>n>=95?'ばっちり伝わりました！':n>=80?'よく伝わりました':n>=60?'だいたい伝わりました':'もう一度やってみよう';
function put(id,label,text){const e=$(id);e.textContent='';if(!text)return;const b=document.createElement('b');b.textContent=label+' ';e.append(b,text)}
function show(score,note,miss,fix,advice,foot){card=true;const [n,p]=$('gs').children;n.textContent=score==null?'…':score+'点';p.textContent=note;
 const g=$('gt'),bad=new Set(miss);g.textContent='';for(const w of (goal?.[0]||'').split(' ')){if(g.childNodes.length)g.append(' ');const m=flat(w).some(x=>bad.has(x));if(m){const k=document.createElement('mark');k.textContent=w;g.append(k)}else g.append(w)}
 put('gf','直すところ',fix);put('gp','発音のコツ',advice);$('gn').textContent=foot;$('gl').hidden=!goal;$('gr').hidden=!goal;$('g').scrollTop=0;$('chip').textContent=score==null?note:`${score}点 ${note} ›`;$('chip').disabled=score==null;if(drill)wantG=true;set(mode)}
const tagged=(i,k)=>[...X[i][k],`e${i}_${k}`];
function judge(text,only){const pick=(list,min)=>{let b=null;for(const e of list){if(!drill&&!alike(e[0],text))continue;const c=compare(e[0],text);if(c.score>=min&&(!b||c.score>b.c.score))b={e,c}}return b};
 const best=drill?pick([goal],0):pick(only||ex,65)||pick(X.flatMap((x,i)=>x.map((_,k)=>tagged(i,k))),85);if(!best)return false;
 goal=best.e;const {score,miss}=best.c,done={},m=miss.filter(([w])=>!done[w]&&(done[w]=1)).slice(0,2);
 show(score,praise(score),miss.map(x=>x[0]),m.map(([w,h])=>h?`「${w}」が「${h}」に聞こえました。`:`「${w}」が聞こえませんでした。`).join(' '),
  m.length?m.map(x=>`${x[0]}: ${tip(x)}`).filter((x,i,a)=>i===0||x.split(': ')[1]!==a[0].split(': ')[1]).join(' '):'次は、文字を見ないで言ってみよう。','どの単語が聞き取られたかで出した点数です');return true}

// ---- 画面 ----  start:始める前 busy:澪が話す ready:あなたの番 rec:聞き取り中
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
let mode='start',typing=false,noMic=false,sheet='',wantG=false,wantX=false,jaFor='',autoEx=store('mio-ex')==='1';
const line=()=>{if(!now)return;$('qe').textContent='澪: '+now.en;$('qj').textContent=now.ja;$('qj').hidden=jaFor!==now.en};
const open=n=>{sheet=n;if(n==='xs')line();if(n==='m')menu();for(const k of ['xs','g','o','m'])$(k).hidden=k!==n;$('app').classList.toggle('up',n==='xs'||n==='g')};
function examples(){const x=$('x'),n=Math.ceil(ex.length/PER);x.innerHTML='';$('mo').textContent=`ほかの答え ${page+1}/${n}`;$('mo').hidden=n<2;
 for(const e of shown()){const d=document.createElement('div'),b=document.createElement('button'),s=document.createElement('small'),h=document.createElement('button');b.type=h.type='button';b.lang='en';b.textContent=e[0];s.lang='ja';s.textContent=e[1]+' / '+e[2];b.append(s);
  h.className='h';h.textContent='聞く';h.setAttribute('aria-label',e[0]+' の発音を聞く');h.onclick=()=>{if(mode==='ready')sample1(e)};b.onclick=()=>{if(mode==='ready')reply(e[0],e)};d.append(b,h);x.append(d)}}
function set(m){mode=m;const r=m==='ready',b=$('main');
 if(!r&&sheet!=='o')open('');else if(r&&wantG){wantG=wantX=false;open('g')}else if(r&&wantX&&ex.length){wantX=false;open('xs')}else if(r&&!sheet&&autoEx&&!typing&&ex.length)open('xs');
 $('chip').hidden=!card;b.disabled=m==='busy';b.className='b'+(m==='rec'?' rec':'');$('ml').textContent={start:'はじめる',busy:'…',ready:'押して話す',rec:'話し終わったら押す'}[m];
 $('bk').disabled=r?!hist.length:m!=='rec';$('exb').disabled=!r||!ex.length;$('ct').hidden=typing&&r;$('f').hidden=!typing||!r;
 for(const k of ['gl','gr','gx','again','slow','jp','kb','next'])$(k).disabled=!r;for(const q of $('x').querySelectorAll('button'))q.disabled=!r;
 $('ax').textContent='返答例を最初から開く: '+(autoEx?'する':'しない');$('sv0').hidden=m!=='start'||saved;$('sc').disabled=!r&&m!=='start';$('sc').textContent=scene?`${scene.s.name} ${scene.k+1}/${scene.s.turns.length}`:'場面をえらぶ'}
function close(){card=false;set(mode)}
const hist=[],mark=()=>{if(now)hist.push({step,ex,node,lastR,gone:[...gone],fq,you:$('you').textContent,scene:scene&&{...scene}});if(hist.length>40)hist.shift()};
function goBack(){if(mode!=='ready'||!hist.length)return;const s=hist.pop();close();$('you').textContent=s.you;scene=s.scene;node=s.node;lastR=s.lastR;gone=new Set(s.gone);fq=s.fq;say(s.step,1,false,s.ex)}

// ---- 顔と声を出す所 ----
const name=(i,quick,jp)=>jp&&CLIP['j'+i]?'j'+i:quick&&CLIP['r'+i]?'r'+i:'l'+i;
async function say(i,rate=1,jp=false,exs,after){drill=false;const id=++run,ok=()=>id===run,l=T[i],k=name(i,after,jp),k2=after?name(after.line):'';hold=k;next=k2;if(k2)blob(k2).catch(()=>{});
 if(exs?.length){ex=exs;page=0;examples()}else if(i!==step||!ex.length){const n=seen[i]=(seen[i]??-1)+1;ex=X[i].map((x,k)=>[...x,`e${i}_${k}`]);page=n%Math.ceil(ex.length/PER);examples()}step=i;now={en:l.en,ja:l.ja};hush();set('busy');
 try{const [s,e]=CLIP[k],v=await limit(load(k),12000);if(homing)await homing;if(!ok())return;if(cur===k)cut('idle');
 v.pause();v.loop=false;v.muted=false;v.preservesPitch=true;v.playbackRate=1;await seek(v,0);if(cur==='idle')await atBase();if(!ok())return;
 await v.play();if(!ok())return;cut(k);$('en').textContent=l.en;$('ja').textContent=l.ja;
 if(rate!==1){if(!await reach(v,s,ok))return;v.playbackRate=rate}
 if(!await reach(v,e,ok))return;v.playbackRate=1;
 // 決まったせりふのあとに、続きの質問をする。次の動画がまだ届かない時は、待ち姿にもどって待つ
 if(after){const p=load(k2);p.catch(()=>{});if(k[0]==='r'){if(!await reach(v,v.duration-.05,ok))return;if(await Promise.race([p.then(()=>0),wait(60).then(()=>1)])){const w=V.idle.v;await seek(w,HOLD[5]+.01);await w.play().catch(()=>{});cut('idle')}}else await home(k);
  if(ok())return say(after.line,after.rate||1,false,after.exs);return}
 typing=false;home(k).catch(()=>{});set('ready');ahead()
 }catch(e){if(ok()){$('ja').textContent='うまく動きませんでした。「もう一度」を押してください。';set('ready')}}}

// ---- 返事を決める所 ----
// ふだんの会話は、話題ごとの流れ(TALK)を順に進む。話題が終わったら、澪が「別の話をしよう」と言ってから、次の話題を選んでもらう
const parse=x=>{const i=x.indexOf('>');return i<0?[0,x]:[+x.slice(0,i),x.slice(i+1)]};
// 返答例。同じ所に2回目に来たら、ちがう3つから見せる。話題を選ぶ時は、まだ話していない話題を先に、毎回ちがう順で出す(「またね」は最後)
function options(n){const x=TALK[n][2],v=visits[n]||0;if(n==='pick'){const c=e=>{const k=parse(e[4])[1];return k==='bye'?1e9:(visits[k]||0)+(k==='like'&&visits.into||0)+Math.random()*.9};return x.map(e=>[c(e),e]).sort((a,b)=>a[0]-b[0]).map(e=>e[1])}const k=v*PER%x.length;return[...x.slice(k),...x.slice(0,k)]}
// 流れの n へ進む。r は先に言う反応。同じ反応は続けず、「I see」などで始まるせりふの前にも付けない
// 次の話題を聞くせりふは2つを交代で使う。「教えてくれてありがとう」(102)のあとは、いつも103
const lineOf=(n,r)=>n==='pick'&&(r===102||(visits[n]||0)%2===0)?103:TALK[n][0];
// 食べ物の質問は、返答例ごとの 2〜3個(/ で区切る)から1つ選ぶ。聞いた質問と、同じ中身になる質問は出さない
// 質問を5つ聞いたら「おすすめは?」で締める。gone: もう聞かない質問 fq: 聞いた数
// 音楽と映画の質問(MQ)も、聞いた物は出さない。MT: 音楽と映画の話の流れ。ここから外れたら、聞いた記録を消す
let gone=new Set,fq=0;const FQ=/^f(cook|where|when|who|shop|often|drink|make|rec|kind|good)$/,PAIR={fcook:'fmake',fmake:'fcook',fwhere:'fshop',fshop:'fwhere',mvabout:'movtell',movtell:'mvabout'};
const MQ=/^(animewhat|animechar|animelike|animeplay|gamewhat|vidapp|vidlong|vidpost|oshiwhen|oshiwhy|oshigoods|muswhy|msinger|mustell|mvabout|movtell|movhow|movlike)$/,MT=/^(music|muswhy|msinger|singtell|mustell|movie|mvabout|movtell|movhow|movlike|movwhy|movmore|movoften|oshi|oshiwhen|oshiwhy|oshigoods|vid|vidapp|vidlong|vidpost|anime|animewhat|animechar|animelike|animeplay|gamewhat)$/;
function choose(n){const l=n.split('/');if(!FQ.test(l[0])){if(!l.some(x=>MQ.test(x)))return n;const m=l.filter(x=>!gone.has(x));return m.length?m[Math.random()*m.length|0]:'pick'}let c=l.filter(x=>!gone.has(x));if(fq<3&&c.length>1)c=c.filter(x=>x!=='frec');
 if(fq>=5||!c.length)return gone.has('frec')?'pick':'frec';return c[Math.random()*c.length|0]}
function said(text){const t=text.toLowerCase().replace(/[’‘]/g,"'");for(const [re,ns] of SAID)if(re.test(t))for(const n of ns.split(' '))gone.add(n)}
// 趣味の話は「今は何にはまってるの?」(into)と「コーヒーと音楽が好き。あなたは?」(like)を交代で。澪の好きな物を聞かれた時は like
let mine=false;
function goNode(n,r=0){if(n==='like'&&node==='pick'&&!mine&&(visits.into||0)<=(visits.like||0))n='into';if(n==='music'||n==='movie'||n==='oshi'||n==='vid'||n==='anime'||!MT.test(node||''))for(const x of[...gone])if(MQ.test(x))gone.delete(x);
 n=choose(n);if(n==='food'||n==='foodwhy'&&node!=='food'&&!FQ.test(node||'')){gone=new Set;fq=0}if(n==='foodwhy')gone.add('fgood');
 if(FQ.test(n)||MQ.test(n)){gone.add(n);if(PAIR[n])gone.add(PAIR[n]);if(FQ.test(n))fq++}const i=lineOf(n,r),exs=options(n);if(r===lastR||[1,6,7].includes(i))r=0;lastR=r;if(node!==n)asked=false;node=n;visits[n]=(visits[n]||0)+1;return r?say(r,1,false,undefined,{line:i,exs}):say(i,1,false,exs)}
// まだ話していない話題から1つ、くじ引きで選んで始める
const another=()=>{mine=false;return follow(options('pick')[0][4])};
const follow=x=>{const [r,n]=parse(x);return goNode(n,r)};
function sure(text){const t=text.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z' ]/g,' ').replace(/\s+/g,' ').trim();if(t.split(' ').length>8)return;const r=SURE.find(([x])=>x.test(t));if(!r||step<0)return;
 if(r[1]==='slow')return{i:48,after:{line:step,rate:.8}};if(r[1]==='again')return{i:step};return{to:r[1]}}
const SMALL=new Set("i i'm i'll i've you he she it it's its we they my your me the a an some any this that there to in on at of for with from and but so or is am are was were be been do did does don't have has had go went going like very really much a lot too not no yes well just today".split(' '));
// 一致の数が同じ返答例は、くじ引きで選ぶ(いつも先頭の話題にならないように)
// 返答例に無い答え。話題は変えずに続きへ進む
function guess(text){const w=words(text),t=flat(text).join(' ')+' | '+w.join(' '),neg=/\b(not|never|no)\b/.test(t),d=TALK[node][1],feel=()=>{const f=FEEL.find(([x])=>x.test(t));return !f?0:neg&&[2,99,104].includes(f[1])?4:f[1]};
 const want=(node==='pick'||/\b(talk|speak|chat|tell me) about\b/.test(t))&&WANT.find(([x])=>x.test(t));if(want)return goNode(want[1]);
 if(/\b(don't know|don't understand|japanese|forgot|let me think)\b/.test(t)&&!asked){asked=true;return say(42,1,false,undefined,{line:step,exs:ex})}
 // 話題が聞き取れなければ、まだ話していない話題から選ぶ
 if(node==='pick'&&!/\b(do|are|did|can|have|about) you\b|\b(go|bye|leave)\b/.test(t))return another();
 if(node==='into'&&/\b(about|and|do|are) you\b/.test(t))return goNode('like');
 if(/\b((how|what) about|and) you\b/.test(t)||/\b(do|are|did|can|have) you\b/.test(t)){const n=['day','hi','evening','morning'].includes(node)?'how':['food','music','movie','weekend'].includes(node)?'like':'';return n&&!visits[n]?goNode(n):goNode(d,53)}
 if(['day','hi','how','evening','today','stay'].includes(node)){const a=ABOUT.find(([x])=>x.test(t));if(a)return goNode(a[1],feel())}
 // 仕事の話で「直す・保全」と言ったら、機械の話へ。バイクの種類を聞いた時に「持っていない」なら、次の話題へ
 if(node==='job'&&!neg&&/\b(fix\w*|repair\w*|maintain\w*|maintenance)\b/.test(t))return goNode('machine',98);
 if(node==='bike'&&/\b(don't|do not|no longer) (have|own|ride)\b/.test(text.toLowerCase().replace(/’/g,"'")))return goNode('pick');
 // 音楽や歌手を聞いて「いいえ・いない」なら、その話は続けない
 const no=text.toLowerCase().replace(/’/g,"'");
 if(node==='msinger'&&/\b(no|none|nope|nobody|never|don't|not really)\b/.test(no)||node==='music'&&/^(no|none|nope|nothing|not really)\b/.test(no))return goNode('pick');
 // 推しを聞いて「いない」なら、その話は続けない
 if(node==='oshi'&&!/\b(i (really )?(like|love)|i'm a (big )?fan of (a|an|the))\b/.test(no)&&(/^(no|none|nope|nothing|nobody|not really)\b/.test(no)||/\b(nobody|no one|no favorite|not (really )?a fan|(don't|do not) (really )?have (a |an |any )?(favorite|one|anyone))\b/.test(no)))return goNode('pick');
 if(node==='animeplay'&&/\b(don't|do not|never) (really )?play\b(?!.*\b(much|anymore|often|alone|with)\b)/.test(no))return goNode('pick');
 // アニメ・ゲームに興味がないなら、その話は続けない
 if((node==='anime'||node==='gamewhat')&&!/\b(i (really )?(like|love|play|watch))\b/.test(no)&&(/^(no|none|nope|nothing|not really)\b/.test(no)||/\b(don't|do not|never) (really )?(like|play|watch)\b/.test(no)))return goNode('pick');
 // 動画を「見ない」なら、その話は続けない
 if(node==='vid'&&!/\b(i (only |just |often )?(watch|like))\b/.test(no)&&(/^(no|none|nope|nothing|not (really|much|very much))\b/.test(no)||/\b(don't|do not|never) (really )?watch\b/.test(no)))return goNode('pick');
 // 家族の話: 亡くなった話には続きを聞かず、次の話題へ。「いない・会っていない」には「一緒に何をするの?」を聞かない
 if(['family','famsee','famdo','brotell'].includes(node)&&/\b(died|dead|passed away|lost)\b/.test(t))return goNode('pick',100);
 if((node==='family'||node==='famsee')&&/\b(no family|never|not see|not seen|not (very )?(often|much)|not live with|long time|rarely)\b/.test(t))return goNode(/\bno family\b/.test(t)?'pick':'home',102);
 if(node==='like'||node==='into'){if(neg)return goNode('pick',102);const a=LIKE.find(([x])=>x.test(t));if(a)return goNode(a[1])}
 let best=0,to='',same=0;for(const e of TALK[node][2]){const s=words(e[0]);if(/\b(not|never|no|don't|haven't|wasn't)\b/.test(s.join(' '))!==neg)continue;const n=s.filter(x=>!SMALL.has(x)&&w.includes(x)).length;if(n>best){best=n;to=e[4];same=1}else if(n&&n===best&&Math.random()*++same<1)to=e[4]}
 const f=feel();return to?follow(to):goNode(f===4&&TALK[d.split('/')[0]][0]===25?'pick':d,f)}
// 形が似ているだけの文(I like movies と I like motorbikes)を同じとみなさない。大事な単語の6割以上と、「ない」の有無が合う時だけ
const NO=/\b(not|never|no|don't|haven't|wasn't|can't|cannot|nothing|nobody)\b/;
function alike(a,b){const A=words(a),B=words(b);if(NO.test(A.join(' '))!==NO.test(B.join(' ')))return false;const k=A.filter(x=>!SMALL.has(x));return !k.length||k.filter(x=>B.some(y=>near(x,y)>=.6)).length>=k.length*.6}
// 話題えらびでの「ほかの話」「何でもいい」「あなたが決めて」
const ANY=/\b(something (else|different|new)|anything|whatever|any topic|another topic|you (can )?(choose|decide|pick)|up to you|your choice)\b/i;
// e: 押した返答例。話した時は無し
async function reply(text,e){text=text.trim().slice(0,400);if(!text)return;if(scene)return sceneReply(text,e);
 mine=!e&&/\byou\b/i.test(text);const q=e?null:sure(text),here=ex,again=q&&!q.to,any=!e&&!again&&node==='pick'&&ANY.test(text)&&!WANT.some(([x])=>x.test(text.toLowerCase()));let hit=e;
 if(!e&&!again&&!any){let b=69;for(const x of ex){const c=compare(x[0],text).score;if(c>b&&alike(x[0],text)){b=c;hit=x}}}
 if(e||again||any||q&&!hit||!judge(text,hit?[hit]:undefined))close();
 mark();set('busy');$('you').textContent='あなた: '+text;$('en').textContent='';$('ja').textContent='';
 if(!again&&node&&(node==='foodwhy'||node==='music'||FQ.test(node)))said(text);
 if(e)await sample1(e);
 if(again)return q.after?say(q.i,1,false,undefined,{...q.after,exs:here}):say(step,1,false,here);
 if(any)return another();
 if(hit&&node)return follow(hit[4]);
 if(q?.to){if(q.to==='52>')return say(52,1,false,undefined,{line:node?step:TALK.pick[0],exs:node?here:(node='pick',options('pick'))});return parse(q.to)[1]!==node?follow(q.to):node==='pick'?another():goNode(TALK[node][1])}
 return node?guess(text):goNode('pick')}
const forward=()=>scene?nextTurn():node==='pick'?another():goNode('pick');

// ---- 場面 ----  決まった順番で進む会話。scene: s=場面 k=何番目 miss=聞き返した回数
const turn=n=>{const [q,x]=Array.isArray(n)?n:[n],ids=q.split('>').map(Number);return{ids,x}};
function playTurn(){const s=scene.s,{ids,x}=turn(s.turns[scene.k]),exs=x?.map((e,j)=>[...e,`${s.id}${scene.k}_${j}`]);return ids.length>1?say(ids[0],1,false,undefined,{line:ids[1],exs}):say(ids[0],1,false,exs)}
// 最後まで終わったら、ほめて、ふだんの会話にもどる
function nextTurn(){scene.miss=0;if(++scene.k<scene.s.turns.length)return playTurn();scene=null;node=null;return say(44)}
async function sceneReply(text,e){const q=e?null:sure(text),here=ex,w=words(text).join(' ');
 // 用件(ゆっくり など)と名前には、点数を付けない
 if(e||q&&(q.rate||q.after?.rate||q.i===step)||step===67||!judge(text))close();mark();set('busy');$('you').textContent='あなた: '+text;$('en').textContent='';$('ja').textContent='';
 if(e)await sample1(e);else if(q?.after?.rate)return say(q.i,1,false,undefined,{...q.after,exs:here});else if(q&&q.i===step)return say(step,q.rate||1,false,here);
 else if(NEED[step]&&!NEED[step].test(w)&&!scene.miss){scene.miss=1;return say(AGAIN,1,false,undefined,{line:step,exs:here})}
 return nextTurn()}
function startScene(s){open('');close();unlock();hist.length=0;$('you').textContent='';scene={s,k:0,miss:0};playTurn()}
function menu(){const l=$('ms');l.innerHTML='';const add=(name,about,f)=>{const b=document.createElement('button'),t=document.createElement('small');b.type='button';b.textContent=name;t.textContent=about;b.append(t);b.onclick=f;l.append(b)};
 if(scene)add('この場面をおわる','ふだんの会話にもどります',()=>{open('');close();scene=null;$('you').textContent='';lastR=0;goNode('today')});for(const s of S)add(s.name,s.about,()=>startScene(s))}

// ---- 聞き取り ----
const SR=self.SpeechRecognition||self.webkitSpeechRecognition;let rec=null,buf='',heard=0,late=0,hint=0;
const HOW=PHONE?'下の欄を押し、キーボードのマイクで話すか、文字を入れてください':'下に英語を入力してください';
const unarm=()=>{clearTimeout(late);clearTimeout(hint)},back=m=>{if(now)$('en').textContent=now.en;$('ja').textContent=m;set('ready')};
const toText=m=>{typing=true;drill=false;back(m+HOW)};
const drop=()=>{unarm();const r=rec;rec=null;try{r?.abort()}catch{}};
// 端末によっては、途中の結果が何度も重なって届くので、続きの文は置きかえる
const joined=rs=>{let o='';for(const r of rs){const t=r[0].transcript.trim(),a=o.toLowerCase(),b=t.toLowerCase();if(!t||a.endsWith(b))continue;o=b.startsWith(a)?t:o+' '+t}return o.trim()};
function done(){unarm();const x=buf.trim();
 if(x){if(!drill)return reply(x);$('you').textContent='あなた: '+x;judge(x);drill=false;return back(now.ja)}
 if(drill||heard++){drill=false;return back('声が聞こえませんでした。もう一度押して話してください。')}say(AGAIN,1,false,undefined,{line:step,exs:ex})}
function fail(r){if(mode!=='rec')return;unarm();
 if(r==='not-allowed'||r==='service-not-allowed')return toText('マイクが許可されていません(スマホの設定で、このアプリのマイクを許可すると話せます)。');
 if(r==='audio-capture')return toText('マイクが見つかりません。');
 drill=false;back(r==='network'?'ネットにつながっていないと、声を聞き取れません。返答例か「次へ」で続けられます。':'聞き取れませんでした。もう一度押してください。')}
function hear(d=false){drill=d;if(!d)close();hush();buf='';if(!SR){noMic=true;return toText('このブラウザではマイクが使えません。')}
 set('rec');$('you').textContent='';$('en').textContent=d?goal[0]:'';$('ja').textContent='マイクを準備しています…';
 hint=setTimeout(()=>{if(mode==='rec')$('ja').textContent='マイクの許可を聞く画面が出ていたら、「許可」を押してください'},3000);late=setTimeout(()=>{if(mode==='rec'){drop();toText('マイクが始まりませんでした。')}},20000);
 const me=rec=new SR;let bad='';me.lang='en-US';me.interimResults=true;
 me.onstart=()=>{if(me!==rec)return;unarm();$('ja').textContent='聞いています。英語でどうぞ'};
 me.onresult=e=>{if(me!==rec)return;buf=joined([...e.results]);if(mode==='rec')$('en').textContent=buf};me.onerror=e=>{bad=e.error};
 me.onend=()=>{if(me!==rec)return;rec=null;if(mode==='rec')bad&&bad!=='no-speech'&&!buf?fail(bad):done()};try{me.start()}catch{rec=null;fail('error')}}

// ---- ボタン ----
const hr=new Date().getHours(),HI=hr>=4&&hr<11?'morning':hr>=18||hr<4?'evening':Math.random()<.5?'day':'hi';
// スマホで声を出せるように、最初の1押しで3つの画面の音を開けておく(出だしは無音)
const unlock=()=>{if(mode==='start')for(const {v,k} of POOL)v.play().then(()=>{if(cur!==k)v.pause()}).catch(()=>{})};
$('sc').onclick=()=>open(sheet==='m'?'':'m');
$('main').onclick=()=>{if(mode==='ready'){if(noMic){typing=true;set('ready');return $('t').focus()}return hear()}if(mode==='rec'){try{rec?.stop()}catch{}return}if(mode!=='start')return;
 unlock();goNode(HI)};
$('next').onclick=()=>{if(mode!=='ready')return;close();set('busy');mark();$('you').textContent='';forward()};
$('f').onsubmit=e=>{e.preventDefault();const x=$('t').value;if(mode!=='ready'||!x.trim())return;$('t').value='';$('t').blur();if(drill){$('you').textContent='あなた: '+x;judge(x);drill=false;return back(now.ja)}reply(x)};
$('fb').onclick=()=>{$('t').value='';typing=drill=false;back(now.ja)};
$('gx').onclick=()=>{drill=false;open('');close()};$('gl').onclick=()=>sample1(goal);
$('gr').onclick=()=>{if(mode!=='ready')return;open('');if(!noMic)return hear(true);drill=typing=true;set('ready');$('en').textContent=goal[0];$('ja').textContent='上の文を言って(キーボードのマイク)、送ってください';$('t').focus()};
$('kb').onclick=()=>{open('');typing=true;set('ready');$('t').focus()};$('mo').onclick=()=>{if(mode!=='ready')return;page=(page+1)%Math.ceil(ex.length/PER);examples();ahead()};$('exb').onclick=()=>open('xs');$('st').onclick=()=>open(sheet==='o'?'':'o');$('chip').onclick=()=>open('g');for(const q of document.querySelectorAll('.sheet .cl'))q.onclick=()=>open('');
$('ax').onclick=()=>{autoEx=!autoEx;store('mio-ex',autoEx?'1':'0');$('ax').textContent='返答例を最初から開く: '+(autoEx?'する':'しない')};
$('bk').onclick=()=>{if(mode==='rec'){drop();drill=false;return back(now.ja)}goBack()};
$('again').onclick=()=>{wantX=true;say(step)};$('slow').onclick=()=>{wantX=true;say(step,.8)};
$('jp').onclick=()=>{jaFor=now.en;line();if(T[step].j){wantX=true;say(step,1,true)}else speak('n'+step)};
$('qr').onclick=()=>{$('qi').hidden=!$('qi').hidden;if(!$('qi').hidden)$('qi').scrollIntoView({block:'nearest'})};

// ---- 動画をスマホに保存する ----
const FILES=['idle',...Object.keys(CLIP)].map(k=>`m/${k}.mp4`).concat(T.map((_,i)=>`v/n${i}.mp3`),X.flatMap((x,i)=>x.map((_,k)=>`e${i}_${k}`)).concat(S.flatMap(s=>s.turns.flatMap((n,i)=>(turn(n).x||[]).map((_,j)=>`${s.id}${i}_${j}`))),Object.values(TALK).flatMap(n=>n[2].map(e=>e[3]).filter(f=>f[0]==='g'))).map(f=>`v/${REDO[f]||f}.mp3`));
const MB=.86;let saved=false,saving=false;const svText=t=>{for(const b of [$('sv'),$('sv0')])b.textContent=t},abs=u=>new URL(u,location).href;
const missing=async()=>{const c=await caches.open(MEDIA),h=new Set((await c.keys()).map(r=>r.url));return FILES.filter(u=>!h.has(abs(u)))};
const svState=async()=>{let left=FILES;try{left=await missing()}catch{}saved=!left.length;const mb=Math.max(1,Math.round(left.reduce((s,u)=>s+(u[0]==='m'?MB:.014),0)));svText(saved?'動画は保存ずみです':left.length<FILES.length-60?`増えた分を保存する(約${mb}MB)`:'動画をスマホに保存する(約130MB)');$('sv').disabled=saved;if(mode==='start')$('sv0').hidden=saved};
async function saveAll(){if(saving||saved)return;saving=true;$('sv').disabled=$('sv0').disabled=true;
 try{navigator.storage?.persist?.().catch(()=>{});const c=await caches.open(MEDIA),list=await missing(),w=u=>u[0]==='m'?30:.2,all=list.reduce((s,u)=>s+w(u),0);let n=0,bad=null;
  const show=()=>svText(`保存しています… ${Math.min(99,Math.floor(n/all*100))}%(画面を閉じないでください)`);show();
  const one=async()=>{for(let u;!bad&&(u=list.shift());){try{const r=await fetch(u);if(r.status!==200)throw Error(r.status);await c.put(abs(u),r);n+=w(u);show()}catch(e){bad=e}}};await Promise.all([one(),one(),one()]);if(bad)throw bad;await svState()}
 catch(e){svText(e?.name==='QuotaExceededError'?'スマホの空きが足りません。空けてから、もう一度押す':'途中で止まりました。もう一度押すと続きから保存します');$('sv').disabled=false}
 saving=false;$('sv0').disabled=false}
$('sv').onclick=$('sv0').onclick=saveAll;

// ---- 更新の知らせ ----
if('serviceWorker'in navigator){let yes=false;const ask=w=>{if(!navigator.serviceWorker.controller)return;$('nv').hidden=false;$('ny').onclick=()=>{yes=true;$('nv').hidden=true;w.postMessage({type:'SKIP_WAITING'})};$('nn').onclick=()=>{$('nv').hidden=true}};
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(yes)location.reload()});
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{const seeIt=w=>w&&w.addEventListener('statechange',()=>{if(w.state==='installed')setTimeout(()=>{if(r.waiting===w)ask(w)},1500)});if(r.waiting)ask(r.waiting);seeIt(r.installing);r.addEventListener('updatefound',()=>seeIt(r.installing));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})}).catch(()=>{})}

(async()=>{$('n').textContent=$('nz').textContent='Ver.'+VER;if('caches'in self)svState();else $('sv').hidden=$('sv0').hidden=saved=true;
 try{const w=await load('idle');w.loop=true;await w.play().catch(()=>{});cut('idle');
  const a=[name(TALK[HI][0]),'r2','r12'];let n=0;await Promise.all(a.map(k=>load(k).then(()=>{$('ja').textContent=`準備しています… ${++n} / ${a.length}`})));
  $('ja').textContent='下の「はじめる」を押してください';$('main').disabled=$('sc').disabled=false}
 catch(e){if(step<0)$('ja').textContent='読みこめませんでした。電波のよい所で、開き直してください。'}})();
}
