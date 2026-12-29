/* ホームのいちばん上に「澪と英会話」の入口を出す */
(()=>{
 const css=document.createElement("style");css.textContent=".mioCard{display:flex;align-items:center;gap:14px;width:100%;margin:6px 0 14px;padding:0 16px 0 0;border-radius:18px;overflow:hidden;background:#00706b;color:#fff;text-decoration:none;box-shadow:0 4px 16px #0002}.mioCard img{width:112px;height:124px;object-fit:cover;object-position:50% 22%;flex:none}.mioCard b{display:block;font-size:1.4rem;line-height:1.3}.mioCard span{display:block;margin-top:4px;line-height:1.5}";document.head.append(css);
 const add=()=>{if(document.querySelector(".mioCard"))return;const a=document.createElement("a");a.className="mioCard";a.href="./mio/";a.innerHTML='<img src="./mio/pics/smile.jpg?b=570" alt=""><div><b>▶ 澪と英会話</b><span>テレビ電話のように話して、基礎から上級までステップアップ</span></div>';document.querySelector("#app").prepend(a)};
 const base=home;home=function(){base();add()};if(document.body.dataset.scene==="home")add();
})();
