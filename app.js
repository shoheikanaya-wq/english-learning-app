{
// 澪と英会話。会話の決まりは data.js。「返事を決める所」(follow・guess)と「顔と声を出す所」(say)は分けてある
const VER='1.7.3',MEDIA='mio-media-1',AGAIN=8;
const Q={q0:0};
// 中身を作り直した動画。名前を変えると、保存ずみのスマホにも新しい方が届く
const REMADE={q0:'i920',c57:'i958'},file=k=>`m/${REMADE[k]||k}.mp4`;
// 動画番号。q0(聞く姿。切れ目のない約14秒)は 26番 として扱う
const N=k=>k==='q0'?26:parseInt(k.slice(1));
const edge=(k,X,Y,g)=>{const e=E[N(k)],f=Y<620?1:Y>860?0:(860-Y)/240,n=Math.max(28,g-e+30),to=X<=e?X+g-e:X<e+n?g+(X-e)*(e+n-g)/n:X;return X+(to-X)*f};
const $=i=>document.getElementById(i),V={};let F=null,Z={},step=-1,run=0;
const wait=ms=>new Promise(r=>setTimeout(r,ms)),limit=(p,ms,v)=>Promise.race([p,wait(ms).then(()=>{if(v===undefined)throw{code:'time'};return v})]);

// ---- 映像 ----  ふだんは動画をそのまま映す。切り替える一瞬だけ上に重ねた画面(canvas)に描き、
// 目・鼻・口・輪郭の位置を合わせながら、今の顔を次の顔へ動かす
const cv=$('k'),gl=cv.getContext('webgl',{alpha:false,antialias:false}),c2=gl?null:cv.getContext('2d');
const GX=36,GY=44,NV=(GX+1)*(GY+1),pos=new Float32Array(NV*2),uv=new Float32Array(NV*2);let U,bp,bu,tex;
if(gl){const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},g=gl.createProgram();
 gl.attachShader(g,sh(gl.VERTEX_SHADER,'attribute vec2 p,u;varying vec2 v;void main(){v=u;gl_Position=vec4(p.x/360.-1.,1.-p.y/640.,0.,1.);}'));
 gl.attachShader(g,sh(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 v;uniform sampler2D t;uniform float o;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,o);}'));
 gl.linkProgram(g);gl.useProgram(g);U=gl.getUniformLocation(g,'o');gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 const ix=[];for(let y=0;y<GY;y++)for(let x=0;x<GX;x++){const i=y*(GX+1)+x;ix.push(i,i+1,i+GX+1,i+1,i+GX+2,i+GX+1)}
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);
 bp=gl.createBuffer();bu=gl.createBuffer();for(const [b,n] of [[bp,'p'],[bu,'u']]){const l=gl.getAttribLocation(g,n);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0)}
 tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);for(const [a,b] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b)}
// その瞬間の顔の点(画面の座標)
function face(k){let t=V[k].v.currentTime;if(k[0]==='q')t+=Q[k]
 const L=F[N(k)],[m,x,y]=P[N(k)],f=Math.max(0,Math.min(L.length-1.001,t*24-.5)),i=f|0,r=f-i,o=[];for(let j=0;j<L[i].length;j+=2)o.push([(L[i][j]*(1-r)+L[i+1][j]*r)*m+x,(L[i][j+1]*(1-r)+L[i+1][j+1]*r)*m+y]);return o}
// 顔Aを顔Bへ動かす向きと量を返す関数を作る
function mover(A,B){const n=A.length;let ax=0,ay=0,bx=0,by=0;for(let i=0;i<n;i++){ax+=A[i][0]/n;ay+=A[i][1]/n;bx+=B[i][0]/n;by+=B[i][1]/n}
 let a=0,b=0,q=0;for(let i=0;i<n;i++){const x=A[i][0]-ax,y=A[i][1]-ay,u=B[i][0]-bx,w=B[i][1]-by;a+=x*u+y*w;b+=x*w-y*u;q+=x*x+y*y}a/=q;b/=q;
 const S=(x,y)=>[a*(x-ax)-b*(y-ay)+bx-x,b*(x-ax)+a*(y-ay)+by-y],R=A.map((p,i)=>{const d=S(...p);return [B[i][0]-p[0]-d[0],B[i][1]-p[1]-d[1]]});
 return (x,y)=>{const r=Math.hypot((x-ax)/250,(y-ay+45)/330);let w=r<.85?1:r>1.9?0:(1.9-r)/1.05;w=w*w*(3-2*w);const d=S(x,y);let sx=0,sy=0,sw=.35;
  for(let i=0;i<n;i++){const u=x-A[i][0],v=y-A[i][1],q=u*u+v*v;if(q>9000)continue;const g=Math.exp(-q/1800);sx+=g*R[i][0];sy+=g*R[i][1];sw+=g}return [w*d[0]+sx/sw,w*d[1]+sy/sw]}}
// 髪・耳・首・肩のずれ(seam.json)。顔を合わせたあとに残る分を、40pxごとの表で足す。M: 聞く姿の顔の真ん中
const mid=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];let M=null;
function rest(k){const z=Z[N(k)];if(!z||k==='q0')return null;const t=V[k]?.v?.currentTime||0,b=z.reduce((a,x)=>Math.abs(x[0]-t)<Math.abs(a[0]-t)?x:a);return b.g||(b.g=Int8Array.from(atob(b[1]),c=>c.charCodeAt(0)))}
function look(g,x,y){x=Math.max(0,Math.min(17.999,x/40));y=Math.max(0,Math.min(27.999,y/40));const i=x|0,j=y|0,u=x-i,w=y-j,p=(j*19+i)*2,f=n=>((g[p+n]*(1-u)+g[p+2+n]*u)*(1-w)+(g[p+38+n]*(1-u)+g[p+40+n]*u)*w)/2;return[f(0),f(1)]}
// A を B へ動かす時に足す量。mv で動いた先を、聞く姿の位置に直して表を引く
function full(A,B,a,b){const mv=mover(A,B);if(!a&&!b)return mv;const m=mid(B),dx=M[0]-m[0],dy=M[1]-m[1];return(x,y)=>{const d=mv(x,y),X=x+d[0]+dx,Y=y+d[1]+dy;if(a){const r=look(a,X,Y);d[0]+=r[0];d[1]+=r[1]}if(b){const r=look(b,X,Y);d[0]-=r[0];d[1]-=r[1]}return d}}
let ra=null,rb=null;
function paint(k,o,mv,amt,g){const v=V[k].v,[m,tx,ty]=P[N(k)];if(v.readyState<2)return;
 if(c2){c2.globalAlpha=o;c2.drawImage(v,tx,ty,720*m,1280*m);return}
 for(let y=0,i=0;y<=GY;y++)for(let x=0;x<=GX;x++,i+=2){const Y=y/GY*1280*m+ty,X=edge(k,x/GX*720*m+tx,Y,g),d=mv(X,Y);pos[i]=X+d[0]*amt;pos[i+1]=Y+d[1]*amt;uv[i]=x/GX;uv[i+1]=y/GY}
 gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,bu);gl.bufferData(gl.ARRAY_BUFFER,uv,gl.DYNAMIC_DRAW);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,v);gl.uniform1f(U,o);gl.drawElements(gl.TRIANGLES,GX*GY*6,gl.UNSIGNED_SHORT,0)}
let cur=null,old=null,t0=0,dur=1;
const smooth=t=>t*t*(3-2*t),face1=(k,on)=>{const v=V[k].v;v.style.zIndex=on?2:1;v.style.opacity=on?1:.01};
function draw(now){if(!old)return;if(!V[old]?.v||!V[cur]?.v){old=null;return face1(cur,1)}const t=Math.max(0,Math.min(1,(now-t0)/dur)),s=smooth(t),A=face(old),B=face(cur),g=E[N(old)]*(1-s)+E[N(cur)]*s;
 const o=smooth(Math.max(0,Math.min(1,(t-.2)/.6)));paint(old,1,full(A,B,ra,rb),s,g);if(o)paint(cur,o,full(B,A,rb,ra),1-s,g);cv.style.transition='none';cv.style.opacity=1;
 if(t<1)return tick(draw);
 face1(old,0);face1(cur,1);if(old!==cur)V[old].v.pause();old=null;requestAnimationFrame(()=>{if(!old){cv.style.transition='opacity .1s';cv.style.opacity=0}})}
function go(k,ms){if(k===cur)return;if(cur&&!V[cur]?.v)cur=null;if(old&&!V[old]?.v)old=null;if(!cur){cur=k;return face1(k,1)}const busy=old;if(old&&old!==k){V[old].v.pause();face1(old,0)}old=cur;cur=k;ra=rest(old);rb=rest(cur);t0=performance.now();dur=ms;if(!busy)tick(draw)}

// ---- 動画の読みこみ ----  話す動画を映す画面(video)は3つだけを使い回す
const B={},POOL=[];let hold='';// hold: これから映す動画。横取りしない
const blob=k=>{if(!B[k]){const old=Object.keys(B).filter(x=>x!=='q0'&&!V[x]);if(old.length>10)delete B[old[0]];
 B[k]=fetch(file(k)).then(r=>{if(!r.ok)throw Error(k);return r.blob()}).catch(e=>{delete B[k];throw e})}return B[k]};
const load=k=>{if(V[k])return V[k].p;const h=V[k]={};return h.p=(async()=>{const b=await blob(k),q=k[0]==='q';let v;
 const s=q||POOL.length<3?null:POOL.find(s=>s.k!==cur&&s.k!==old&&s.k!==hold);
 if(s){POOL.splice(POOL.indexOf(s),1);v=s.v;v.pause();delete V[s.k];URL.revokeObjectURL(v.src)}
 else{v=document.createElement('video');v.playsInline=true;v.preload='auto';v.muted=q;$('s').prepend(v)}
 if(!q)POOL.push({v,k});h.v=v;const [m,x,y]=P[N(k)];v.style.transform=`translate(${x/7.2}%,${y/12.8}%) scale(${m})`;v.src=URL.createObjectURL(b);
 await new Promise((ok,ng)=>{v.onloadeddata=ok;v.onerror=ng;v.load()});return v})().catch(e=>{if(V[k]===h)delete V[k];throw e})};
const seek=(v,t)=>Math.abs(v.currentTime-t)<.03?Promise.resolve():new Promise(ok=>{const f=()=>{clearTimeout(q);v.removeEventListener('seeked',f);ok()},q=setTimeout(f,1500);v.addEventListener('seeked',f);v.currentTime=t});
const tick=f=>{let d=0;const g=()=>{if(!d){d=1;f(performance.now())}};requestAnimationFrame(g);setTimeout(g,80)};
const until=(v,t,id)=>new Promise(ok=>{let was=-1,at=performance.now();const f=()=>{if(id!==run)return ok(false);const n=performance.now();if(v.currentTime!==was){was=v.currentTime;at=n}else if(n-at>3000)return ok(true);if(v.currentTime>=t||v.ended)return ok(true);tick(f)};f()});
// 返答例の次に出る動画を、1本ずつ先に取っておく
let aheadId=0;async function ahead(){const me=++aheadId,ks=new Set;if(scene){const n=scene.s.turns[scene.k+1];if(n!==undefined)for(const i of turn(n).ids)ks.add('c'+T[i].c)}else for(const e of shown()){const [q,n]=parse(e[4]||'pick');if(TALK[n])for(const i of [q,lineOf(n,q)])if(i)ks.add('c'+T[i].c)}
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
function judge(text,only){const pick=(list,min)=>{let b=null;for(const e of list){const c=compare(e[0],text);if(c.score>=min&&(!b||c.score>b.c.score))b={e,c}}return b};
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
 for(const k of ['gl','gr','gx','again','slow','jp','kb','next','sy','sw'])$(k).disabled=!r;for(const q of $('x').querySelectorAll('button'))q.disabled=!r;
 $('ax').textContent='返答例を最初から開く: '+(autoEx?'する':'しない');$('sv0').hidden=m!=='start'||saved;$('sc').disabled=!r&&m!=='start';$('sc').textContent=scene?`${scene.s.name} ${scene.k+1}/${scene.s.turns.length}`:'場面をえらぶ'}
function close(){card=false;set(mode)}
const hist=[],mark=()=>{if(now)hist.push({step,ex,node,lastR,you:$('you').textContent,scene:scene&&{...scene}});if(hist.length>40)hist.shift()};
function goBack(){if(mode!=='ready'||!hist.length)return;const s=hist.pop();close();$('you').textContent=s.you;scene=s.scene;node=s.node;lastR=s.lastR;say(s.step,1,false,s.ex)}

// ---- 顔と声を出す所 ----
const calm=t=>CALM[`${t.c}_${t.e}`]??t.e+.3;
// ---- つなぎ映像 ----  (試し。c57 のせりふ2つだけ)待ち姿(i920)は HOLD の時刻で必ず「基準の姿」を通る。
// 基準の姿 → せりふ、せりふ → 基準の姿 の間は、前もって作った短い動画でつなぐ。切りかえは、同じ絵になっている時に行うので重ねない
// もどりは約1.4秒かけて、止まらずに動いている待ち姿へ移る。c57 の明るさは待ち姿にそろえてある(i958)
// LINK: 入りの動画、入りと一緒に流し始める時刻、もどりの動画、もどり始める時刻、その時の待ち姿の時刻
const HOLD=[1.083,2.167,4.792,5.875,6.958,8.042,9.125,10.208,11.292,12.375],LINK={'57_3.05':['i921',18/24,'i922',76/24,145/24],'57_8.45':['i923',122/24,'i924',203/24,215/24]};
let link=store('mio-link')==='1';const linkOf=t=>link&&LINK[`${t.c}_${t.e}`];
function cut(k){const o=cur;if(k===o)return;old=null;cv.style.transition='none';cv.style.opacity=0;cur=k;face1(k,1);if(o&&V[o]?.v)requestAnimationFrame(()=>{if(cur!==o){face1(o,0);V[o].v.pause()}})}
// 待ち姿が基準の姿を通るのを待って、つなぎ映像からせりふへ
async function enter(v,k,[b,at],id,text){const w=await load(b);if(id!==run)return false;w.loop=false;w.pause();v.pause();await Promise.all([seek(w,0),seek(v,at+.01)]);const q=V.q0.v;
 for(const end=performance.now()+4000;;){if(id!==run)return false;const t=q.currentTime;if(HOLD.some(h=>t>=h-.01&&t<h+.07)||performance.now()>end)break;await new Promise(r=>tick(r))}
 cut(b);await Promise.all([w.play(),v.play()]);text();if(!await until(w,17/24,id))return false;cut(k);return true}
// せりふのあと、つなぎ映像で基準の姿へもどり、待ち姿へ
async function leave(v,[,,b,at,qt],id){const w=await load(b),q=await load('q0');if(id!==run)return;w.loop=false;w.pause();q.pause();q.loop=true;await Promise.all([seek(w,0),seek(q,qt+.01)]);
 if(!await until(v,at,id))return;await Promise.all([w.play(),q.play()]);if(!await until(w,.03,id))return;cut(b);if(await until(w,36/24,id))cut('q0')}
// 聞く姿へ移る。今の顔にいちばん近く、まばたきの途中でない所から始める
async function listen(id,first=500){if(cur==='q0')return;const v=await load('q0');if(id!==run)return;v.loop=true;
 if(cur&&V[cur]?.v){const f=face(cur),L=F[26],[m,x,y]=P[26];let best=1e9,at=0;for(let i=6;i<L.length-40;i+=4){if(i>64&&i<110)continue;let d=0;for(let j=0;j<36;j++)d+=Math.abs(L[i][j*2]*m+x-f[j][0])+Math.abs(L[i][j*2+1]*m+y-f[j][1]);if(d<best){best=d;at=i/24}}await seek(v,at)}
 await v.play();if(id!==run)return;go('q0',first)}
// 話し始める前に、聞く姿がまばたきの途中なら、終わるまで少し待つ
const blink=async id=>{for(let n=0;n<14&&cur==='q0'&&id===run;n++){const t=V.q0.v.currentTime;if(!(t>2.75&&t<3.6||t>3.75&&t<4.35))return;await wait(60)}};
async function say(i,rate=1,jp=false,exs,after){if(after?.line>=0)blob('c'+T[after.line].c).catch(()=>{});hold='c'+(jp&&T[i].j||T[i]).c;drill=false;const id=++run,l=T[i],t=jp&&l.j||l,k='c'+t.c;if(exs?.length){ex=exs;page=0;examples()}else if(i!==step||!ex.length){const n=seen[i]=(seen[i]??-1)+1;ex=X[i].map((x,k)=>[...x,`e${i}_${k}`]);page=n%Math.ceil(ex.length/PER);examples()}step=i;now={en:l.en,ja:l.ja};hush();set('busy');
 try{const v=await limit(load(k),12000);if(id!==run)return;v.preservesPitch=true;v.muted=false;
 // 同じ動画を続けて使う時は、いったん聞く姿をはさむ
 if(cur===k){await listen(id,350);if(id!==run)return}
 while(old===k){await new Promise(r=>setTimeout(r,40));if(id!==run)return}
 const lk=linkOf(t),text=()=>{$('en').textContent=l.en;$('ja').textContent=l.ja};
 if(lk&&rate===1&&cur==='q0'&&!old){if(!await enter(v,k,lk,id,text))return}
 else{v.pause();await seek(v,t.a);await blink(id);if(id!==run)return;v.playbackRate=rate;await v.play();if(id!==run)return;go(k,450);text()}
 if(!await until(v,t.e,id))return;v.playbackRate=1;
 // 決まったせりふのあとに、続きの質問をする(動画の2つ目のせりふが出ないよう、先に聞く姿へ移る)
 if(after){const p=load('c'+T[after.line].c).catch(()=>{});
  // 次の動画がまだ届かない時は、この動画の2つ目のせりふが出る前に、聞く姿へ移る
  if(!await until(v,Math.min(calm(t),t.e+.7),id))return;if(await Promise.race([p.then(()=>0),wait(60).then(()=>1)])){const n=++run;listen(n).catch(()=>{});await limit(p,12000,0);if(n!==run)return}
  return say(after.line,after.rate||1,false,after.exs)}
 typing=false;set('ready');ahead();
 if(lk)return await leave(v,lk,id);if(await until(v,calm(t),id))await listen(id)
 }catch(e){if(id===run){$('ja').textContent='うまく動きませんでした。「もう一度」を押してください。';set('ready')}}}

// ---- 返事を決める所 ----
// ふだんの会話は、話題ごとの流れ(TALK)を順に進む。話題が終わったら、澪が「別の話をしよう」と言ってから、次の話題を選んでもらう
const parse=x=>{const i=x.indexOf('>');return i<0?[0,x]:[+x.slice(0,i),x.slice(i+1)]};
// 返答例。同じ所に2回目に来たら、ちがう3つから見せる。話題を選ぶ時は、まだ話していない話題を先に出す
function options(n){const x=TALK[n][2],v=visits[n]||0;if(n==='pick'){const c=e=>e[4].includes('>')?99:visits[e[4]]||0;return[...x].sort((a,b)=>c(a)-c(b))}const k=v*PER%x.length;return[...x.slice(k),...x.slice(0,k)]}
// 流れの n へ進む。r は先に言う反応。同じ反応は続けず、「I see」などで始まるせりふの前にも付けない
// 次の話題を聞くせりふは2つを交代で使う。「教えてくれてありがとう」(102)のあとは、いつも103
const lineOf=(n,r)=>n==='pick'&&(r===102||(visits[n]||0)%2===0)?103:TALK[n][0];
function goNode(n,r=0){const i=lineOf(n,r),exs=options(n);if(r===lastR||[1,6,7].includes(i))r=0;lastR=r;if(node!==n)asked=false;node=n;visits[n]=(visits[n]||0)+1;return r?say(r,1,false,undefined,{line:i,exs}):say(i,1,false,exs)}
const follow=x=>{const [r,n]=parse(x);return goNode(n,r)};
function sure(text){const t=text.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z' ]/g,' ').replace(/\s+/g,' ').trim();if(t.split(' ').length>8)return;const r=SURE.find(([x])=>x.test(t));if(!r||step<0)return;
 if(r[1]==='slow')return{i:48,after:{line:step,rate:.8}};if(r[1]==='again')return{i:step};return{to:r[1]}}
const SMALL=new Set("i i'm i'll i've you he she it it's its we they my your me the a an some any this that there to in on at of for with from and but so or is am are was were be been do did does don't have has had go went going like very really much a lot too not no yes well just today".split(' '));
// 返答例に無い答え。話題は変えずに続きへ進む
function guess(text){const w=words(text),t=flat(text).join(' ')+' | '+w.join(' '),neg=/\b(not|never|no)\b/.test(t),d=TALK[node][1],feel=()=>{const f=FEEL.find(([x])=>x.test(t));return !f?0:neg&&[2,99,104].includes(f[1])?4:f[1]};
 const want=(node==='pick'||/\b(talk|speak|chat|tell me) about\b/.test(t))&&WANT.find(([x])=>x.test(t));if(want)return goNode(want[1]);
 if(/\b(don't know|don't understand|japanese|forgot|let me think)\b/.test(t)&&!asked){asked=true;return say(42,1,false,undefined,{line:step,exs:ex})}
 if(/\b((how|what) about|and) you\b/.test(t)||/\b(do|are|did|can|have) you\b/.test(t)){const n=['day','hi','evening','morning'].includes(node)?'how':['food','music','movie','weekend'].includes(node)?'like':'';return n&&!visits[n]?goNode(n):goNode(d,53)}
 if(['day','hi','how','evening','today','stay'].includes(node)){const a=ABOUT.find(([x])=>x.test(t));if(a)return goNode(a[1],feel())}
 let best=0,to='';for(const e of TALK[node][2]){const s=words(e[0]);if(/\b(not|never|no|don't|haven't|wasn't)\b/.test(s.join(' '))!==neg)continue;const n=s.filter(x=>!SMALL.has(x)&&w.includes(x)).length;if(n>best){best=n;to=e[4]}}
 const f=feel();return to?follow(to):goNode(f===4&&TALK[d][0]===25?'pick':d,f)}
// e: 押した返答例。話した時は無し
async function reply(text,e){text=text.trim().slice(0,400);if(!text)return;if(scene)return sceneReply(text,e);
 const q=e?null:sure(text),here=ex,again=q&&!q.to;let hit=e;
 if(!e&&!again){let b=69;for(const x of ex){const c=compare(x[0],text).score;if(c>b){b=c;hit=x}}}
 if(e||again||q&&!hit||!judge(text,hit?[hit]:undefined))close();
 mark();set('busy');$('you').textContent='あなた: '+text;$('en').textContent='';$('ja').textContent='';
 if(e)await sample1(e);
 if(again)return q.after?say(q.i,1,false,undefined,{...q.after,exs:here}):say(step,1,false,here);
 if(hit&&node)return follow(hit[4]);
 if(q?.to){if(q.to==='52>')return say(52,1,false,undefined,{line:node?step:TALK.pick[0],exs:node?here:(node='pick',options('pick'))});return parse(q.to)[1]!==node?follow(q.to):goNode(TALK[node][1])}
 return node?guess(text):goNode('pick')}
const forward=()=>scene?nextTurn():goNode(node==='pick'?options('pick')[0][4]:'pick');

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
// 試し: 待ち姿を少し見せてから、同じ質問を、今までの切りかえ・新しいつなぎ で聞き比べる
const tryIt=async on=>{if(mode!=='ready')return;link=on;store('mio-link',on?'1':'0');open('');close();scene=null;mark();$('you').textContent='';lastR=0;set('busy');const id=run;for(let n=0;n<60&&(cur!=='q0'||old);n++)await wait(100);await wait(1200);if(id===run)goNode('bikewhere')};
$('sy').onclick=()=>tryIt(false);$('sw').onclick=()=>tryIt(true);
$('qr').onclick=()=>{$('qi').hidden=!$('qi').hidden;if(!$('qi').hidden)$('qi').scrollIntoView({block:'nearest'})};

// ---- 動画をスマホに保存する ----
const FILES=[...new Set(['q0',...T.flatMap(t=>['c'+t.c,...(t.j?['c'+t.j.c]:[])])])].concat(Object.values(LINK).flatMap(l=>[l[0],l[2]])).map(file).concat(T.map((_,i)=>`v/n${i}.mp3`),X.flatMap((x,i)=>x.map((_,k)=>`e${i}_${k}`)).concat(S.flatMap(s=>s.turns.flatMap((n,i)=>(turn(n).x||[]).map((_,j)=>`${s.id}${i}_${j}`))),Object.values(TALK).flatMap(n=>n[2].map(e=>e[3]).filter(f=>f[0]==='g'))).map(f=>`v/${REDO[f]||f}.mp3`));
const MB=1.75;let saved=false,saving=false;const svText=t=>{for(const b of [$('sv'),$('sv0')])b.textContent=t},abs=u=>new URL(u,location).href;
const missing=async()=>{const c=await caches.open(MEDIA),h=new Set((await c.keys()).map(r=>r.url));return FILES.filter(u=>!h.has(abs(u)))};
const svState=async()=>{let left=FILES;try{left=await missing()}catch{}saved=!left.length;const mb=Math.max(1,Math.round(left.reduce((s,u)=>s+(u[0]==='m'?MB:.014),0)));svText(saved?'動画は保存ずみです':left.length<FILES.length-60?`増えた分を保存する(約${mb}MB)`:'動画をスマホに保存する(約110MB)');$('sv').disabled=saved;if(mode==='start')$('sv0').hidden=saved};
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
 try{F=await(await fetch('face.json?v=173')).json();M=mid(F[26][24].reduce((a,x,i)=>(i%2?a.at(-1).push(x*P[26][0]+P[26][2]):a.push([x*P[26][0]+P[26][1]]),a),[]));fetch('seam.json?v=173').then(r=>r.json()).then(z=>{Z=z}).catch(()=>{});const w=await load('q0');w.loop=true;await w.play().catch(()=>{});go('q0',0);
  const a=[...new Set(['c'+T[TALK[HI][0]].c,'c2','c12','c13'])].slice(0,3);let n=0;await Promise.all(a.map(k=>load(k).then(()=>{$('ja').textContent=`準備しています… ${++n} / ${a.length}`})));
  $('ja').textContent='下の「はじめる」を押してください';$('main').disabled=$('sc').disabled=false}
 catch(e){if(step<0)$('ja').textContent='読みこめませんでした。電波のよい所で、開き直してください。'}})();
}
