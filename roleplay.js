/* 場面ロールプレイ(2026-12-20 追加)
   相手のセリフを聞く → 日本語のヒントを見て英語で答える → 伝わったか確認 → 次へ。
   大きな文字・ボタン少なめ。最後に「Geminiで自由に話す」(会話の文をコピーしてGeminiを開く)。
   外部APIは使わない(無料・オフラインで動く)。 */
window.ROLEPLAY=[
{id:"airport",icon:"✈️",title:"空港でチェックイン",who:"空港の係員",gem:"空港のチェックインカウンターの係員",turns:[
 {p:"Hello. May I see your passport, please?",pj:"こんにちは。パスポートを見せていただけますか?",a:"Sure. Here you are.",aj:"はい、どうぞ。"},
 {p:"Where are you flying to today?",pj:"今日はどちらへ行かれますか?",a:"I'm flying to Los Angeles.",aj:"ロサンゼルスへ行きます。"},
 {p:"Do you have any bags to check?",pj:"預ける荷物はありますか?",a:"Yes, I have one bag.",aj:"はい、1つあります。"},
 {p:"Would you like a window seat or an aisle seat?",pj:"窓側と通路側、どちらの席がいいですか?",a:"A window seat, please.",aj:"窓側の席をお願いします。"},
 {p:"Here is your boarding pass. Have a nice flight.",pj:"搭乗券です。よい空の旅を。",a:"Thank you very much.",aj:"ありがとうございます。"}]},
{id:"hotel",icon:"🏨",title:"ホテルのフロント",who:"ホテルのフロント係",gem:"ホテルのフロント係",turns:[
 {p:"Good evening. Do you have a reservation?",pj:"こんばんは。ご予約はありますか?",a:"Yes. My name is Shohei.",aj:"はい。名前はショウヘイです。"},
 {p:"How many nights will you stay?",pj:"何泊されますか?",a:"Three nights, please.",aj:"3泊お願いします。"},
 {p:"Could you fill out this form?",pj:"この用紙に記入していただけますか?",a:"Sure. Do you have a pen?",aj:"はい。ペンはありますか?"},
 {p:"Breakfast is from seven to ten.",pj:"朝食は7時から10時です。",a:"What time is check-out?",aj:"チェックアウトは何時ですか?"},
 {p:"Check-out is at eleven. Enjoy your stay.",pj:"チェックアウトは11時です。ごゆっくりどうぞ。",a:"Thank you.",aj:"ありがとう。"}]},
{id:"restaurant",icon:"🍽️",title:"レストランで注文",who:"店員",gem:"レストランの店員",turns:[
 {p:"Hi. How many people?",pj:"いらっしゃいませ。何名さまですか?",a:"Just one, please.",aj:"1人です。"},
 {p:"Are you ready to order?",pj:"ご注文はお決まりですか?",a:"Yes. I'll have the chicken salad.",aj:"はい。チキンサラダにします。"},
 {p:"Anything to drink?",pj:"お飲み物はいかがですか?",a:"Water, please.",aj:"水をお願いします。"},
 {p:"How is everything?",pj:"お味はいかがですか?",a:"It's delicious. Thank you.",aj:"おいしいです。ありがとう。"},
 {p:"Here is your check.",pj:"お会計です。",a:"Can I pay by card?",aj:"カードで払えますか?"}]},
{id:"directions",icon:"📍",title:"道をたずねる",who:"通りの人",gem:"道を聞かれた地元の人",turns:[
 {p:"Hi. Can I help you?",pj:"こんにちは。どうかしましたか?",a:"Yes. Where is the station?",aj:"はい。駅はどこですか?"},
 {p:"Go straight and turn left at the corner.",pj:"まっすぐ行って、角を左です。",a:"Turn left at the corner?",aj:"角を左ですね?"},
 {p:"Yes. It's about five minutes on foot.",pj:"はい。歩いて5分くらいです。",a:"Thank you so much.",aj:"本当にありがとう。"},
 {p:"You're welcome. Have a good day.",pj:"どういたしまして。よい一日を。",a:"You too.",aj:"あなたも。"}]},
{id:"meet",icon:"🙋",title:"はじめて会った人と",who:"マイクさん",gem:"はじめて会ったアメリカ人のマイク",turns:[
 {p:"Hi, I'm Mike. Nice to meet you.",pj:"やあ、マイクです。はじめまして。",a:"Nice to meet you too. I'm Shohei.",aj:"こちらこそ、はじめまして。ショウヘイです。"},
 {p:"Where are you from?",pj:"どこの出身ですか?",a:"I'm from Japan. I live in Aichi.",aj:"日本です。愛知に住んでいます。"},
 {p:"What do you do?",pj:"お仕事は何をしていますか?",a:"I'm a maintenance engineer.",aj:"設備の保全の仕事をしています。"},
 {p:"That sounds interesting. Do you like your job?",pj:"おもしろそうですね。仕事は好きですか?",a:"Yes. I like fixing machines.",aj:"はい。機械を直すのが好きです。"},
 {p:"What do you do on weekends?",pj:"週末は何をしていますか?",a:"I ride my motorcycle.",aj:"バイクに乗っています。"}]},
{id:"work",icon:"🔧",title:"海外の技術者に不具合を伝える",who:"海外の技術者",gem:"海外から来た機械メーカーの技術者",turns:[
 {p:"Hi. Is the machine running okay?",pj:"こんにちは。機械は順調ですか?",a:"No. It stopped this morning.",aj:"いいえ。今朝止まりました。"},
 {p:"What happened?",pj:"何がありましたか?",a:"The pressure dropped suddenly.",aj:"圧力が急に下がりました。"},
 {p:"Did you check for leaks?",pj:"もれは確認しましたか?",a:"Yes. I found a leak at the seal.",aj:"はい。シールからもれていました。"},
 {p:"Okay. Can you replace the seal?",pj:"わかりました。シールを交換できますか?",a:"Sure. I'll do it right away.",aj:"はい。すぐにやります。"},
 {p:"Great. Please tell me when it's done.",pj:"よかった。終わったら教えてください。",a:"Okay. I'll let you know.",aj:"わかりました。お知らせします。"}]}
];
(function(){
 let rp=null,t=0,ok=0;
 const R=()=>{s.rp=s.rp||{};return s.rp};
 function rpMenu(){
  cur=null;document.body.dataset.scene="roleplay";setTheme("travel");
  root.innerHTML='<div class="rp"><button class="rpBack" onclick="home()">← ホーム</button><h1 class="rpTitle">🎭 場面ロールプレイ</h1><p class="rpLead">相手の英語を聞いて、英語で答えます。<br>場面をえらんでください。</p><div class="rpList">'+ROLEPLAY.map(r=>'<button class="rpScene" data-rp="'+r.id+'"><span class="rpIco">'+r.icon+'</span><b>'+esc(r.title)+'</b>'+(R()[r.id]?'<span class="rpDone">✓ やった</span>':'')+'</button>').join("")+'</div></div>';
  document.querySelectorAll("[data-rp]").forEach(b=>b.onclick=()=>rpStart(b.dataset.rp));scrollTo(0,0);
 }
 function rpStart(id){rp=ROLEPLAY.find(r=>r.id===id);t=0;ok=0;rpTurn()}
 function rpTurn(){
  let x=rp.turns[t];if(!x){rpEnd();return}
  root.innerHTML='<div class="rp"><button class="rpBack" id="rpBackBtn">← 場面えらび</button><div class="rpStep">'+rp.icon+' '+esc(rp.title)+'　'+(t+1)+' / '+rp.turns.length+'</div>'
  +'<div class="rpBubble"><small>'+esc(rp.who)+'</small><div class="rpEn">'+esc(x.p)+'</div><div class="rpJa">'+esc(x.pj)+'</div></div>'
  +'<button class="rpBtn soft" id="rpListen">🔊 もう一度きく</button>'
  +'<div class="rpHint">あなたは こう言います<b>'+esc(x.aj)+'</b></div>'
  +'<button class="rpBtn rpMic" id="rpMic">🎤 英語で答える</button><div id="rpOut" class="rpOut" aria-live="polite"></div>'
  +'<div class="rpRow"><button class="rpBtn soft" id="rpModel">💡 お手本</button><button class="rpBtn primary" id="rpNext">次へ ▶</button></div></div>';
  rpBackBtn.onclick=rpMenu;rpListen.onclick=()=>say(x.p,.9);rpModel.onclick=()=>rpShowModel(x);rpNext.onclick=()=>{t++;rpTurn()};rpMic.onclick=()=>rpHear(x);
  scrollTo(0,0);setTimeout(()=>say(x.p,.9),350);
 }
 function rpShowModel(x){let o=document.querySelector("#rpOut");o.innerHTML='<div class="rpModelBox">お手本<b>'+esc(x.a)+'</b></div>';say(x.a,.85)}
 function rpHear(x){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition,o=document.querySelector("#rpOut"),b=document.querySelector("#rpMic");
  if(!SR){o.innerHTML='<div class="rpWarn">この端末では声を聞き取れません。声に出して言ってから「💡 お手本」でたしかめましょう。</div>';return}
  let q=new SR();q.lang="en-US";q.interimResults=false;q.maxAlternatives=1;b.textContent="🔴 聞いています…";b.disabled=true;
  q.onresult=e=>{let h=e.results[0][0].transcript,z=analysis(x.a,h),good=z.score>=50;if(good)ok++;
   o.innerHTML='<div class="'+(good?"rpGood":"rpWarn")+'"><div class="rpBig">'+(good?"⭕ 伝わりました!":"🔺 おしい!")+'</div>聞こえた英語:<b>'+esc(h)+'</b>'+(good?'':'<div>「💡 お手本」を聞いて、もう一度どうぞ。</div>')+'</div>'};
  q.onerror=()=>{o.innerHTML='<div class="rpWarn">聞き取れませんでした。もう一度「🎤 英語で答える」を押してください。</div>'};
  q.onend=()=>{b.disabled=false;b.textContent="🎤 もう一度答える"};
  try{q.start()}catch(e){b.disabled=false;b.textContent="🎤 英語で答える"}
 }
 function gemText(){return "英会話の練習相手をしてください。あなたは「"+rp.gem+"」の役です。場面:"+rp.title+"。私は英語の初心者です。あなたは英語で、短い文で1つずつ話しかけてください。私が答えたら会話を続けてください。私の英語がおかしいときは、日本語でやさしく1行だけ直し方を教えてから、英語で続けてください。では、あなたから英語で話しかけて始めてください。"}
 function rpEnd(){
  R()[rp.id]=Date.now();save();
  root.innerHTML='<div class="rp"><div class="rpFinish"><div class="rpBig">🎉 おつかれさま!</div><p>'+esc(rp.title)+'</p><p class="rpScore">伝わった:<b>'+ok+'</b> / '+rp.turns.length+'</p></div>'
  +'<button class="rpBtn primary" id="rpAgain">🔁 もう一度</button>'
  +'<button class="rpBtn rpGem" id="rpGem">🤖 Geminiと自由に話す</button><div id="rpGemMsg"></div>'
  +'<button class="rpBtn soft" id="rpMenuBtn">ほかの場面</button><button class="rpBtn soft" onclick="home()">ホームへ</button></div>';
  rpAgain.onclick=()=>rpStart(rp.id);rpMenuBtn.onclick=rpMenu;
  rpGem.onclick=async()=>{let m=document.querySelector("#rpGemMsg"),txt=gemText(),copied=false;try{await navigator.clipboard.writeText(txt);copied=true}catch(e){}
   m.innerHTML='<div class="rpHint">'+(copied?'<b>会話の文をコピーしました</b>Geminiが開いたら、入力欄を長押し →「貼り付け」→ 送信。<br>そのあとはマイクで声で話せます。':'<b>この文をGeminiに貼ってください</b><textarea readonly class="rpCopy">'+esc(txt)+'</textarea>')+'</div>';
   window.open("https://gemini.google.com/app","_blank")};
  scrollTo(0,0);
 }
 window.rpMenu=rpMenu;
 function addButton(){
  if(document.querySelector("#rpOpen"))return;let h=document.querySelector(".hero");if(!h)return;
  let b=document.createElement("button");b.id="rpOpen";b.className="rpOpen";b.innerHTML='🎭 場面ロールプレイ<span>相手と英語でやりとり(空港・ホテル・仕事など)</span>';b.onclick=rpMenu;h.after(b);
 }
 const baseHome=home;home=function(){baseHome();addButton()};
 if(!cur)addButton();
})();
