/* 英会話の練習。教材は course.json、せりふは lines.json、澪の体と声は mio.js */
{
const $=i=>document.getElementById(i),{speak,hush,nod,pos,mood,rnd}=Mio;
const LV=['英語を見て言う','日本語だけ見て言う','何も見ないで話す'],PASS=.79;
/* SET: 単元・場面 {id,name,who?,pack,items:[[番号,澪の英語,日本語,章平の英語,日本語,ほかの言い方]]}  STEPS: 学ぶ順 */
let LINES={},SET={},STEPS=[],SCENES=[],ITEM={};

/* ---- 日付と記録 ---- */
const day=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fresh=()=>({v:2,best:{},srs:{},seen:{},miss:{},said:0,days:[],mic:false,cur:null});
let E=fresh(),db=null,chain=Promise.resolve(),warn='';
const LOCAL='mioEnglish_v1',inClaude=!!window.claude;
const save=()=>{if(!inClaude){try{localStorage.setItem(LOCAL,JSON.stringify(E))}catch(e){warn='このスマホに記録を保存できませんでした。'}return}if(!db)return;const s=JSON.parse(JSON.stringify(E));chain=chain.then(()=>db.doc('pet/en').set(s)).then(()=>{warn=''}).catch(()=>{warn='記録を保存できませんでした。通信を確かめてください。'})};
/* 言えた文は、間をあけてまた出す(1,3,7,14,30,60日後)。言えなかった文は、次の日 */
const GAP=[1,3,7,14,30,60];
const learn=(id,good)=>{const b=good?Math.min(GAP.length,(E.srs[id]?.[0]??0)+1):0;E.srs[id]=[b,day(good?GAP[b-1]:1)]};
const due=()=>Object.entries(E.srs).filter(([i,[,d]])=>ITEM[i]&&d<=day()).sort((a,b)=>a[1][0]-b[1][0]||(a[1][1]<b[1][1]?-1:1)).map(x=>x[0]);
/* 単元の星: 合格した段階の数 */
const passed=(id,l)=>(E.best[id]?.[l]||0)>=Math.ceil(SET[id].items.length*.8);
const stars=id=>passed(id,0)+passed(id,1)+passed(id,2);
const cleared=id=>passed(id,1)||passed(id,2);

/* 今日のレッスン: 復習を5つまで + 「何も見ないで」の順番が来た単元か、次の新しい単元 */
function plan(){
 const rv=due(),path=STEPS.flatMap(s=>s.sets),talk=path.find(i=>cleared(i)&&!passed(i,2)&&E.seen[i]&&E.seen[i]<=day(-3)),fresh=path.find(i=>!cleared(i));
 let sc,lv;if(talk&&(E.last!=='talk'||!fresh)){sc=talk;lv=2}else if(fresh){sc=fresh;lv=passed(fresh,0)?1:0}else{sc=rnd(path);lv=2}
 return {rv:rv.filter(i=>!SET[sc].items.some(x=>x[0]===i)).slice(0,5),sc,lv}}
const stepOf=id=>STEPS.findIndex(s=>s.sets.includes(id));

/* ---- 画面の部品 ---- */
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const btn=(txt,fn,cls)=>{const b=el('button',cls,txt);b.onclick=fn;return b};
const show=(...k)=>{const p=$('panel');p.textContent='';p.classList.remove('tall');p.append(...k.filter(Boolean));if(warn)p.append(el('p','note',warn));p.scrollTop=0};
const row=(...b)=>{const r=el('div','two');r.append(...b.filter(Boolean));return r};
const foot=(...b)=>{const r=el('div','end');r.append(...b.filter(Boolean));return r};
const meter=(a,n)=>{const i=el('i'),f=el('b');f.style.width=(n?a/n*100:0)+'%';i.append(f);return i};
/* 澪が日本語で話す時は、日本語を大きく出す */
const two=L=>E.jp?[el('p','en',L[1])]:[el('p','en',L[0]),el('p','ja',L[1])],both=L=>E.jp?L[1]:L[0]+' '+L[1];
const line=k=>LINES[k],say=k=>{said=k;return speak(k,'smile')};
Mio.packOf=k=>k[0]==='J'?'jp':LINES[k]?'base':/^c\d/.test(k)?'cafe':SET[ITEM[k.replace(/[abjrs]+$/,'')]?.set]?.pack||'base';

let said='hi1',timer=0,streak=0,low=0,tries=0;
/* 時間帯と、前に来た日で、あいさつを変える */
function greet(){const t=new Date().getHours(),l=E.days.filter(d=>d<day()).pop(),g=l?Math.round((new Date(day()+'T00:00')-new Date(l+'T00:00'))/864e5):0;
 const T=t<4||t>=23?'gl':t<11?'gm':t<17?'ga':'ge';if(g>=5&&line('b3'))return 'b3';if(g>=2&&Math.random()<.6)return 'b1';if((g===1||E.days.includes(day()))&&Math.random()<.35)return 'b2';return rnd([T,T,T,'hi1','hi2','hi4','hi5'].filter(line))}
/* 澪にふれると、もう一度話す */
$('room').onclick=()=>{if(rec)return;if(Mio.talking)return hush();speak(said,'smile')};

/* ---- 最初の画面 ---- */
function home(g){
 hush();mood('smile');$('where').textContent='英会話の練習相手';clearTimeout(timer);
 const k=g||greet(),L=line(k),c=E.cur,P=plan(),s=stepOf(P.sc),S=STEPS[s],n=S?S.sets.filter(cleared).length:0;said=k;Mio.need(SET[P.sc].pack);
 const name=(P.rv.length?'復習'+P.rv.length+'つ + ':'')+SET[P.sc].name+'('+LV[P.lv]+')',st=el('div','bar');
 if(S)st.append(el('span','','ステップ'+(s+1)+' '+S.name),meter(n,S.sets.length),el('span','',n+' / '+S.sets.length));
 show(...two(L),
  c?btn('続きから始める('+(c.i+1)+' / '+c.ids.length+')',()=>ask(),'main'):btn('今日のレッスンを始める',()=>today(P),'main'),
  c?btn('今日のレッスンを始める',()=>today(P)):el('p','who','つぎ: '+name),S?st:null,
  row(btn('場面',scenes),btn('単元',steps),btn(E.jp?'英語に':'日本語に',()=>{E.jp=!E.jp;Mio.jp=E.jp;save();home('hi1');speak('hi1','smile')}),btn('使い方',()=>$('help').showModal())),
  el('p','who',E.said?'言えた文: のべ'+E.said+'　練習した日: '+E.days.length+'日':'はじめての方は、上の大きなボタンを押してください。'))}
const head=(t,back)=>{const b=el('div','bar');b.append(el('h2','',t),btn('もどる',back));return b};
const mark3=id=>['','1段階','2段階 ✓','3段階 ✓✓'][stars(id)]||'まだ';
function list(title,back,rows){show(head(title,back),...rows.map(([t,s,f,on])=>{const b=btn('',f,'lv'+(on?' now':''));b.append(el('span','',t),el('small','',s));return b}));$('panel').classList.add('tall')}
const scenes=()=>list('場面の会話',()=>home(),SCENES.map(i=>[SET[i].name,mark3(i),()=>pick(i,scenes)]));
const steps=()=>list('単元をえらぶ',()=>home(),STEPS.map((s,n)=>['ステップ'+(n+1)+' '+s.name,s.sets.filter(cleared).length+' / '+s.sets.length,()=>units(n)]));
const units=n=>{const nx=STEPS[n].sets.find(i=>!cleared(i));list('ステップ'+(n+1)+' '+STEPS[n].name,steps,STEPS[n].sets.map(i=>[SET[i].name,mark3(i),()=>pick(i,()=>units(n)),i===nx]))};
function pick(id,back){const n=SET[id].items.length,B=E.best[id]||[],nx=[0,1,2].find(l=>!passed(id,l))??2;Mio.need(SET[id].pack);
 list(SET[id].name,back,LV.map((t,l)=>[t,passed(id,l)?'✓ '+B[l]+' / '+n:B[l]?B[l]+' / '+n:'まだ',()=>start(id,l),l===nx]))}

/* ---- 練習の進行 ---- */
const start=(sc,lv)=>begin({sc,lv,rvn:0,i:0,ids:SET[sc].items.map(x=>x[0]),got:[],bad:[]});
const today=P=>begin({sc:P.sc,lv:P.lv,rvn:P.rv.length,day:1,i:0,ids:[...P.rv,...SET[P.sc].items.map(x=>x[0])],got:[],bad:[]});
async function begin(c){
 const k=c.rvn?'rv':c.sc==='cafe'&&c.lv===0?'go':c.lv===2?'go4':c.lv===1&&passed(c.sc,0)?'lv1':rnd(['go2','go3']),L=line(k)||line('go');E.cur=c;streak=0;pos('happy',1600);if(!E.days.includes(day()))E.days.push(day());save();
 const Q=el('div','bar');Q.append(el('span','',(c.rvn?'復習'+c.rvn+'つ → ':'')+SET[c.sc].name));show(...two(L),Q);
 await Promise.race([Promise.all([say(k),Mio.need(SET[ITEM[c.ids[0]].set].pack)]),new Promise(r=>setTimeout(r,7000))]);if(E.cur===c)ask()}
const item=()=>ITEM[E.cur.ids[E.cur.i]].x,level=()=>E.cur.i<(E.cur.rvn||0)?1:E.cur.lv;
const role=()=>{const w=SET[ITEM[E.cur.ids[E.cur.i]].set].who;return w?'澪('+w+')':'澪'};
function bar(){const c=E.cur,b=el('div','bar');b.append(el('span','',(c.i+1)+' / '+c.ids.length),meter(c.i,c.ids.length),btn('やめる',()=>{home('by');say('by')}));$('where').textContent=c.i<(c.rvn||0)?'復習':SET[c.sc].name;return b}

/* 1. 澪が話す */
function ask(open){
 const c=E.cur,x=item(),lv=level(),t=lv===0||open===true,nx=c.ids[c.i+1];clearTimeout(timer);said=x[0]+'a';if(nx)Mio.need(SET[ITEM[nx].set].pack);if(open!==true)pos('rest');
 show(bar(),el('p','who',role()),lv<2||t?el('p','en',x[1]):el('p','en','聞き取ってみましょう'),t?el('p','ja',x[2]):null,
  foot(row(btn('もう一度',()=>speak(x[0]+'a')),btn('ゆっくり',()=>speak(x[0]+'a','calm',true)),!t?btn(lv<2?'日本語':'文字',()=>ask(true)):null),btn('答える',()=>mine(),'main')));
 if(open!==true)speak(x[0]+'a').then(d=>{if(!d||E.cur!==c)return;pos('listen');
  /* 何も見ない段階は、会話のように、そのまま章平の番へ */
  if(lv===2&&E.mic&&!noMic){const at=c.i;setTimeout(()=>{if(E.cur===c&&c.i===at&&!Mio.talking&&!rec&&$('panel').querySelector('.en')?.textContent==='聞き取ってみましょう')mine(false,false,true)},350)}})}

/* 2. 章平が話す。auto: 聞き取りを自動で始める */
function mine(hint,keep,auto){
 if(!keep){tries=0;low=0}hush();pos('listen');const c=E.cur,x=item(),lv=level(),en=lv===0||hint,ja=lv<2||hint;
 const b=btn(noMic?'声に出して言った':'話す',()=>noMic?self():listen(b,s),'main'),s=el('p','ja','');
 show(bar(),el('p','who',lv===2&&!hint?'あなたの番。「'+x[1]+'」に答えましょう':'あなたの番'),en?el('p','en',x[3]):null,ja?el('p',en?'ja':'en',x[4]):null,lv===2&&!hint?el('p','en','自分の言葉で答えてみましょう'):null,s,
  noMic?el('p','note','ここでは、声の聞き取りが使えません。Chromeで開くと使えます。声に出して言ってから、ボタンを押してください。'):null,
  foot(en?row(btn('お手本を聞く',()=>speak(x[0]+'b')),btn('ゆっくり聞く',()=>speak(x[0]+'b','calm',true))):row(lv===1?btn('日本語を聞く',()=>speak(x[0]+'j')):null,btn('ヒントを見る',()=>{mine(true,true);speak(x[0]+'b')})),b));
 said=en?x[0]+'b':lv===1?x[0]+'j':x[0]+'a';
 const go=()=>{if(b.isConnected&&!rec&&!noMic&&E.mic&&!Mio.talking)listen(b,s,true)};
 if(lv===1&&!hint&&!keep)speak(x[0]+'j').then(d=>{if(d&&b.isConnected){pos('listen');setTimeout(go,200)}});else if(auto)go();
 /* しばらく迷っていたら、声をかける */
 clearTimeout(timer);if(!keep&&!noMic)timer=setTimeout(()=>{if(!b.isConnected||rec||Mio.talking)return;const k=rnd(['w1','w2',...(lv?['w4','w5']:[])].filter(line));s.textContent=both(line(k));pos('care',2600);speak(k,'smile');if(!en)timer=setTimeout(()=>{if(!b.isConnected||rec||Mio.talking)return;s.textContent=both(line('w3'));pos('lean',2400);speak('w3','smile')},20000)},17000)}

/* ---- 聞き取り ---- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null,noMic=!SR;
function listen(b,s,auto){
 if(rec){rec.stop();return}
 hush();clearTimeout(timer);pos('lean');mood('calm');Mio.hearing=true;let fin=[],live='',err='',heard=0;const r=rec=new SR();r.lang='en-US';r.interimResults=true;r.maxAlternatives=5;r.continuous=false;
 b.classList.add('live');b.textContent='聞いています';s.textContent='言い終わったら、もう一度押してください。';
 const T=setTimeout(()=>r.stop(),12000);
 r.onresult=e=>{live='';for(const q of e.results){live+=q[0].transcript+' ';if(q.isFinal)fin=[...q].map(a=>a.transcript)}s.textContent=live.trim();const n=norm(live).length;if(n>heard){heard=n;if(Math.random()<.55)nod(.7)}if(!E.mic){E.mic=true;save()}};
 r.onerror=e=>{err=e.error};
 r.onend=()=>{clearTimeout(T);rec=null;Mio.hearing=false;if(!b.isConnected)return;b.classList.remove('live');b.textContent='話す';
  const alts=[...fin,live.trim()].filter(Boolean);if(alts.length){pos('think');const R=judge(item(),alts);return setTimeout(()=>{if(b.isConnected)result(R)},320+Math.random()*320)}
  pos('care',3000);s.textContent='';
  if(auto&&err&&err!=='no-speech'){s.textContent='「話す」を押して答えてください。'}
  else if(err==='not-allowed'||err==='service-not-allowed'){s.textContent=inClaude?'マイクの許可を待っています。画面が読み直されたら「続きから」を押してください。':'マイクが使えません。ブラウザの設定でマイクを許可してから、もう一度「話す」を押してください。';if(!inClaude)return;setTimeout(()=>{if(b.isConnected){noMic=true;mine(false,true)}},4000)}
  else if(err==='no-speech'||!err){const k=rnd(['q1','q2']);s.textContent=both(line(k));speak(k)}
  else s.textContent=err==='network'?'通信がうまくいきませんでした。もう一度「話す」を押してください。':err==='audio-capture'?'マイクが見つかりません。':'うまく聞き取れませんでした。もう一度どうぞ。'};
 try{r.start()}catch(e){rec=null;Mio.hearing=false;clearTimeout(T);b.classList.remove('live');b.textContent='話す'}}
/* くらべる前に、書き方の違いをそろえる(I'm = I am、3 = three など) */
const ONE='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),TEN=',,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety'.split(',');
const num=n=>n<20?ONE[n]:n<100?TEN[n/10|0]+(n%10?' '+ONE[n%10]:''):n<1000?ONE[n/100|0]+' hundred'+(n%100?' '+num(n%100):''):String(n);
const norm=t=>t.toLowerCase().replace(/[’`]/g,"'").replace(/\b(show ?hey|sho ?hey|show ?hei|show ?he|shoe ?hey|shaw ?hey|so ?hey|joe ?hey|shohay|shouhei|shoei|shy ?hey)\b/g,'shohei').replace(/\bokay\b/g,'ok').replace(/\btogo\b/g,'to go').replace(/\bwi-?fi\b/g,'wifi').replace(/\bcannot\b|\bcan't\b/g,'can not').replace(/\bwon't\b/g,'will not').replace(/n't\b/g,' not').replace(/\blet's\b/g,'let us').replace(/'m\b/g,' am').replace(/'re\b/g,' are').replace(/'ll\b/g,' will').replace(/'ve\b/g,' have').replace(/'d\b/g,' would').replace(/\b(it|that|what|where|who|how|there|here|he|she|when)'s\b/g,'$1 is').replace(/\bgonna\b/g,'going to').replace(/\bwanna\b/g,'want to').replace(/(\d+):00/g,'$1').replace(/(\d+):(\d+)/g,'$1 $2').replace(/\$(\d+)\.(\d+)/g,'$1 $2').replace(/%/g,' percent').replace(/\d+/g,n=>' '+num(+n)+' ').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);
const LIGHT=new Set(['a','an','the','to','is','its','for','of','am','are','so','well']);
function match(target,heard){const W=target.split(' '),A=[],own=[];W.forEach((w,i)=>norm(w).forEach(t=>{A.push(t);own.push(i)}));const B=norm(heard),n=A.length,m=B.length,D=Array.from({length:n+1},()=>Array(m+1).fill(0));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)D[i][j]=A[i]===B[j]?D[i+1][j+1]+1:Math.max(D[i+1][j],D[i][j+1]);
 const hit=W.map(()=>true);let i=0,j=0,s=0,t=0;const got=Array(n).fill(false);while(i<n&&j<m){if(A[i]===B[j]){got[i]=true;i++;j++}else if(D[i+1][j]>=D[i][j+1])i++;else j++}
 A.forEach((w,k)=>{const g=LIGHT.has(w)?.4:1;t+=g;if(got[k])s+=g;else hit[own[k]]=false});return {score:t?s/t:0,hit,target}}
function judge(x,alts){let b=null;for(const h of alts)for(const t of [x[3],...(x[5]||[])]){const r={...match(t,h),heard:h};r.score-=t===x[3]?0:.001;if(!b||r.score>b.score)b=r}return b}
const mark=good=>{const c=E.cur,id=c.ids[c.i];if(good){E.said++;if(!c.got.includes(id))c.got.push(id);if(!tries)learn(id,true)}else{if(!tries)learn(id,false);tries++;if(!c.bad.includes(id))c.bad.push(id)}save()};

/* 3. 結果 */
function result(r){
 const c=E.cur,good=r.score>=PASS,x=item(),lv=level(),again=tries,better=r.score>low+.15,own=x[0][0]==='c';mark(good);low=r.score;streak=good&&!again?streak+1:0;const full=r.hit.every(Boolean);
 const flow=good&&lv===2&&!again&&SET[ITEM[x[0]].set].who;
 const pool=lv===2?['ok1','ok6','ok7','okc','okd'].filter(line):(full?['ok2','ok3','ok4','ok5','ok6','ok7','ok8','ok9','oka','okd','oke']:['ok1','ok4','ok7','okc','okd']).filter(line);
 /* 場面の会話の3段階目: ほめずに、うなずいて、そのまま次の話へ進む(本物の会話のように) */
 if(flow){const w=el('p','en');r.target.split(' ').forEach((q,i)=>w.append(el('span','w '+(r.hit[i]?'yes':'no'),q),' '));pos('happy',1800);nod(1.2);show(bar(),el('p','who','通じました'),w,el('p','ja',x[4]),foot(btn('次へ',next,'main')));said=x[0]+'b';
  const at=c.i,here=()=>E.cur===c&&c.i===at&&w.isConnected&&!rec;return (own?speak(x[0]+'r','smile'):new Promise(z=>setTimeout(z,1150,true))).then(d=>{if(d&&here())setTimeout(()=>{if(here())next()},250)})}
 const k=good?(streak===3||streak===7?'st':again&&Math.random()<.75?rnd(['up1','up2','up3','okb'].filter(line)):own&&(lv>0||Math.random()<.65)?x[0]+'r':rnd(pool)):tries>2?'so5':better&&again?'so4':r.score>.45?rnd(['so1','so3']):rnd(['so2','so6','so7'].filter(line)),L=line(k);said=k;
 pos(good?'happy':'care',2800);
 const t=el('p','en');r.target.split(' ').forEach((w,i)=>t.append(el('span','w '+(r.hit[i]?'yes':'no'),w),' '));
 show(bar(),el('p','who',both(L)),t,el('p','ja',x[4]),
  full?el('p','note','全部、聞き取れました。'):el('p','note','聞こえた英語: '+r.heard),
  good&&r.target!==x[3]?el('p','note','この言い方でも通じます。お手本は「'+x[3]+'」です。'):null,
  foot(good?row(btn('お手本を聞く',()=>speak(x[0]+'b')),btn('もう一度言う',()=>mine(true,true))):row(btn('お手本',()=>speak(x[0]+'b')),btn('ゆっくり',()=>speak(x[0]+'b','calm',true)),btn('次へ',next)),good?btn('次へ',next,'main'):btn('もう一度言う',()=>mine(true,true),'main')));
 const at=c.i,here=()=>E.cur===c&&c.i===at&&t.isConnected&&!Mio.talking&&!rec;speak(k,'smile').then(async d=>{if(!d||!here())return;
  if(k==='so5'||k==='so6')return speak(x[0]+'b','smile',true);if(good&&own&&k!==x[0]+'r'&&lv>0){await new Promise(z=>setTimeout(z,260));if(here())d=await speak(x[0]+'r','smile')}
  /* 見ないで話す練習では、会話が止まらないように自分から続ける */
  if(d&&good&&full&&lv>0)setTimeout(()=>{if(here())next()},1400)})}
/* 聞き取りが使えない時は、自分で確かめる */
function self(){const x=item();show(bar(),el('p','who','お手本とくらべてみましょう'),el('p','en',x[3]),el('p','ja',x[4]),
  foot(row(btn('お手本を聞く',()=>speak(x[0]+'b')),btn('ゆっくり聞く',()=>speak(x[0]+'b','calm',true))),row(btn('まだ言えない',()=>{mark(false);mine(true,true)}),btn('言えた',()=>{mark(true);next()},'main'))));speak(x[0]+'b')}
function next(){hush();clearTimeout(timer);const c=E.cur;c.i++;if(c.i<c.ids.length){save();return ask()}finish()}
function finish(){
 const c=E.cur,own=c.ids.slice(c.rvn||0),n=c.ids.length,g=c.got.length,s=stepOf(c.sc),was=s>=0&&STEPS[s].sets.every(cleared),B=E.best[c.sc]||[0,0,0];
 B[c.lv]=Math.max(B[c.lv]||0,own.filter(i=>c.got.includes(i)).length);E.best[c.sc]=B;E.seen[c.sc]=day();E.last=c.lv===2?'talk':'new';E.cur=null;save();$('where').textContent='練習おわり';
 const all=s>=0&&!was&&STEPS[s].sets.every(cleared),k=all&&line('stp')?'stp':g>=n-1?'en2':rnd(['en1','en3','en4','en5'].filter(line)),L=line(k),bad=c.bad.map(i=>ITEM[i].x),up=passed(c.sc,c.lv)&&c.lv<2,P=plan();Mio.need(SET[P.sc].pack);
 const big=el('p','big',g+' / '+n),ul=el('ul');big.append(el('small','',' 言えた文'));for(const x of bad.slice(0,4))ul.append(el('li','',x[3]));
 show(...two(L),big,all?el('p','note','ステップ'+(s+1)+' '+STEPS[s].name+'を全部終えました。'):null,bad.length?el('p','who','明日また出る文'):null,bad.length?ul:null,
  foot(c.day?btn('もう1つレッスンをする',()=>today(plan()),'main'):up?btn('次へ: '+LV[c.lv+1],()=>start(c.sc,c.lv+1),'main'):null,row(!c.day?btn('もう一度',()=>start(c.sc,c.lv)):null,btn('最初の画面へ',()=>home()))));
 pos('happy',3200);say(k)}
$('helpX').onclick=()=>$('help').close();
/* 口と声のずれを、この端末だけ手で直す */
{const g=()=>{try{return +localStorage.mioSync||0}catch(e){return 0}},show=()=>{const v=g();$('syN').textContent=v?`いま: 口を${Math.abs(v)/1000}秒 ${v>0?'おそく':'早く'}しています`:'いま: 標準'},set=v=>{try{localStorage.mioSync=Math.max(-400,Math.min(400,v))}catch(e){}show();speak('ok2','smile')};
 $('syE').onclick=()=>set(g()-40);$('syL').onclick=()=>set(g()+40);$('sy0').onclick=()=>set(0);show()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();rec?.abort()}});

/* ---- 始まり ---- */
async function boot(){
 const json=u=>fetch(Mio.ver(u)).then(r=>{if(!r.ok)throw 0;return r.json()});
 try{const [l,c]=await Promise.all([json('lines.json'),json('course.json')]);LINES=l;Mio.lines=l;STEPS=c.steps;SCENES=c.scenes;for(const s of c.sets){SET[s.id]=s;for(const x of s.items)ITEM[x[0]]={x,set:s.id}}}
 catch(e){show(el('p','en','読みこめませんでした'),el('p','ja','通信を確かめて、開き直してください。'),btn('もう一度',()=>location.reload(),'main'));return}
 Mio.need('base');const note=$('load');Mio.load(p=>{note.textContent=p<0?'動画を読めません':p<1?'準備中 '+Math.round(p*100)+'%':''});
 if(inClaude)try{db=await claude.use('db');if(db){for(let i=0;i<6;i++){const s=await db.doc('pet/en').get();if(s.exists){E={...fresh(),...JSON.parse(JSON.stringify(s.data()))};break}if(!s.metadata?.fromCache)break;await new Promise(r=>setTimeout(r,1200))}}
  else warn='いまは記録を保存できません。閉じると消えます。'}
 catch(e){warn='記録を読みこめませんでした。通信を確かめて、開き直してください。';db=null}
 else try{E={...fresh(),...JSON.parse(localStorage.getItem(LOCAL)||'{}')}}catch(e){}
 /* 前の版の記録を引きつぐ */
 for(const i in E.miss)if(!E.srs[i])E.srs[i]=[0,E.miss[i]];E.miss={};E.v=2;
 Mio.jp=!!E.jp;Mio.faces();if(E.cur&&(!SET[E.cur.sc]||!E.cur.ids?.every(i=>ITEM[i])||!(E.cur.i<E.cur.ids.length)))E.cur=null;home()}
boot();
}
