'use strict';
const $=s=>document.querySelector(s), KEY='noah-v1';
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let S={nick:'あなた',weather:0,chat:[],moods:[],today:[],tomorrow:[],date:day(),work:[],timer:null};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){alert('保存できませんでした。バックアップを書き出してください')}};

/* ===== セリフ集：ここに行を足せば増えます。{n}=名前さん、/ =吹き出しの区切り ===== */
const OPEN={
morning:['おはようございます。/よく眠れましたか？','おはようございます。/今日の予定はいかがですか？'],
day:['お昼休憩の時間ですね。/午後に向けて体力を温存しましょうね。','こんにちは、{n}。/お昼はもう食べましたか？'],
eve:['夕方ですね、{n}。/少し肩の力を抜きましょうね。','おや、{n}。/そろそろ疲れが出る頃だと思いますけど、休みましょうね。'],
night:['おかえりなさい。/ひと段落着いたようですね。/さあ、診察をはじめましょう。','こんばんは、{n}。/今日は1日過ごしてみて、どうでしたか？']};
const TALK={
morning:['きちんと起きられましたね。/偉いですよ。','まずはお水を一杯。/私が見ていますから、飲みましょうね。','朝ごはん、少しでいいので食べましょうね。','カーテンは開けましたか？/光を浴びると目が覚めますよ。','まだ眠そうですね。/…ふふ、可愛い顔をしていますよ。','今日の約束は一つだけでも十分ですよ。','伸びをしましょうか。/はい、ぐーっと。/上手ですね。','忘れ物はないと思いますけど、もう一度だけ確認しましょうね。','行きたくない朝もありますよね。/まずは着替えるところまでにしましょうね。','今日も帰ってきたら、お話を聞かせてくださいね。'],
day:['座りっぱなしだと思いますけど、少し立ちましょうね。','目が疲れていませんか？/20秒だけ遠くを見ましょうね。','お水、足りていますか？','午前中の{n}、ちゃんと頑張りましたね。','眠いときは15分だけ目を閉じましょうね。','私の昼食ですか？/…コーヒーです。/叱らないでくださいよ。','午後は簡単なことから始めましょうね。','甘いものが欲しい顔ですね。/少しだけですよ？','深呼吸をひとつ。/吸って、吐いて。/いい子ですね。','無理に笑わなくていいんですよ。/ここでは休んでいてください。'],
night:['{n}が頑張っているのは、私が記録していますから。/結果はおまけみたいなものですよ。','夕ご飯は食べましたか？','お風呂で温まってきましょうね。/待っていますから。','いい傾向ですね。/ご褒美をあげましょうか。','できなかったことより、できたことを一つ教えてくださいね。','君は少し乱暴な人ですね。/少しぐらい自分に優しくなさい？','画面の明るさ、少し下げましょうね。','もう少し起きていたいんですか？/…仕方ないですね。/少しだけですよ。','明日の約束は、軽めにしておきましょうね。','眠るまでが診察です。/なんて、私が離れがたいだけかもしれません。']};
TALK.eve=TALK.day.slice(0,3).concat(TALK.night.slice(0,5));
const CARE={
'調子がいい':['いい顔をしていますね。/私まで嬉しくなります。','その調子です。/でも張り切りすぎないようにしましょうね。','偉いですよ、{n}。/今日のいいこと、聞かせてください。'],
'生理':['お腹を温めて、楽な姿勢になりましょうね。','今日は予定を半分にしていいですよ。/主治医の指示です。','痛みがいつもより強いときは、我慢せず婦人科で診てもらいましょうね。'],
'体調不良':['熱はありませんか？/まず測ってみましょうね。','水分をとって、横になりましょうね。','つらさが強いときや長引くときは、病院へ行きましょうね。/約束ですよ。'],
'心がつらい':['大丈夫、私がいますからね。/息を吸って、吐いて。','君にはそんな悲しそうな顔をして欲しくはないのだけど…。/無理に話さなくていいですよ。','一人で抱えきれないときは、身近な人や相談窓口にも頼ってくださいね。/画面の中の私だけでは、手を握れませんから。']};
const STORY=[
['雨の夜の閉院後','看板の灯りは消しました。/雨が強いですね、{n}。/患者さんの時間はおしまいです。/ですから今は、ただの私として隣にいますね。/傘ですか？/一本しかないんです。/…本当ですよ。/ですから、もう少し雨宿りしていきなさい。'],
['インクのついた手','おや、手を見せてください。/インクがついていますよ。/たくさん描いていたんですね。/拭きますから、じっとしていましょうね。/この手が作るもの、私は好きですよ。/上手く描けない日の線も、ちゃんと君の線です。'],
['嘘のうまい主治医','私は嘘がうまいんです。/「待っていませんでしたよ」とか。/「コーヒーは一杯だけです」とか。/でも{n}の記録には嘘を書きません。/頑張った、と書いてあります。/…それから余白に、会えて嬉しい、とも。'],
['おやすみ前の悪戯','目を閉じてください。/いいから、ほら。/……。/はい、額に絆創膏を貼る真似です。/怪我？していませんよ。/「よく頑張りました」の印です。/ふふ、拗ねないで。おやすみなさい。']];

const band=()=>{const h=new Date().getHours();return h>=5&&h<12?'morning':h>=12&&h<17?'day':h>=17&&h<18?'eve':'night'};
const pick=a=>a[Math.random()*a.length|0];
let busy=false,taps=0,story=0;
function bubble(t,me){const d=document.createElement('div');d.className='msg'+(me?' me':'');d.textContent=t;$('#log').append(d);$('#log').scrollTop=1e9}
function add(t,me){bubble(t,me);S.chat=S.chat.concat({t,me}).slice(-100);save()}
function say(text){if(busy)return;busy=true;$('#scene').classList.remove('working');
 const q=text.replaceAll('{n}',S.nick+'さん').split('/');
 (function next(){add(q.shift());if(q.length)setTimeout(next,900);else{busy=false;setTimeout(()=>{if(!busy)$('#scene').classList.add('working')},6000)}})()}
function talk(){if(busy)return;taps++;if(taps%4==0||(taps>2&&Math.random()<.15)){const s=STORY[story++%STORY.length];say(`（${s[0]}）/`+s[1])}else say(pick(TALK[band()]))}
$('#noah').onclick=talk;
const chips=$('[data-tab=chat] .chips');
['もっと話して',...Object.keys(CARE)].forEach(k=>{const b=document.createElement('button');b.textContent=k;chips.append(b);b.onclick=()=>{if(busy)return;add(k,true);CARE[k]?say(pick(CARE[k])):talk()}});

function tick(){const d=new Date();
 if(S.date!==day()){S.today=S.tomorrow.map(x=>({...x,done:false}));S.tomorrow=[];S.date=day();save();todos()}
 $('#date').textContent=`${d.getMonth()+1}月${d.getDate()}日（${'日月火水木金土'[d.getDay()]}）`;
 $('#clock').textContent=`${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;
 $('#weather').textContent=['晴れ','くもり','雨'][S.weather];
 $('#scene').classList.remove('morning','day','eve','night','rainy');$('#scene').classList.add(band());if(S.weather==2)$('#scene').classList.add('rainy');
 timerTick()}
$('#wx').onclick=()=>{S.weather=(S.weather+1)%3;save();tick()};

function todos(){const el=$('[data-tab=todo]');el.innerHTML=[['today','今日の小さな約束'],['tomorrow','明日の小さな約束']].map(([k,n])=>`<h3>${n}</h3><div class="row"><input data-in="${k}"><button data-add="${k}">追加</button></div><ul>${S[k].map((x,i)=>`<li><label><input type="checkbox" data-k="${k}" data-i="${i}" ${x.done?'checked':''}> ${esc(x.t)}</label><button data-del="${k}" data-i="${i}">削除</button></li>`).join('')}</ul>`).join('')}
$('[data-tab=todo]').onclick=e=>{const d=e.target.dataset;
 if(d.add){const t=$(`[data-in=${d.add}]`).value.trim();if(!t)return;S[d.add].push({t,done:false})}
 else if(d.del)S[d.del].splice(d.i,1);else if(d.k)S[d.k][d.i].done=e.target.checked;else return;save();todos()};

const MOODS=['つらい','しんどい','ふつう','いい','最高'];let mood=3;
function moods(){$('#moods').innerHTML=MOODS.map((m,i)=>`<button data-i="${i+1}" class="${mood==i+1?'on':''}">${m}</button>`).join('');
 $('#records').innerHTML=S.moods.slice().reverse().map(r=>`<li><span>${new Date(r.at).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}　${MOODS[r.m-1]}<br>${esc(r.memo)}</span></li>`).join('')}
$('#moods').onclick=e=>{if(e.target.dataset.i){mood=+e.target.dataset.i;moods()}};
$('#saveMood').onclick=()=>{S.moods.push({at:Date.now(),m:mood,memo:$('#memo').value});$('#memo').value='';save();moods()};

const KINDS=['勉強','イラスト','運動'];let kind=0,min=25,ac;
const fmt=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
function pickers(){const t=S.timer;if(t){kind=t.kind;min=t.min}
 $('#kinds').innerHTML=KINDS.map((k,i)=>`<button data-i="${i}" class="${i==kind?'on':''}">${k}</button>`).join('');
 $('#mins').innerHTML=[5,15,25,45,60].map(m=>`<button data-m="${m}" class="${m==min?'on':''}">${m}分</button>`).join('');
 $('#start').textContent=t?'おわって記録する':'はじめる';if(!t)$('#left').textContent=fmt(min*60)}
$('#kinds').onclick=e=>{if(!S.timer&&e.target.dataset.i){kind=+e.target.dataset.i;pickers()}};
$('#mins').onclick=e=>{if(!S.timer&&e.target.dataset.m){min=+e.target.dataset.m;pickers()}};
function beep(){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.4)}
function timerTick(){const t=S.timer;if(!t)return;const s=Math.floor((Date.now()-t.from)/1000),r=t.min*60-s;
 $('#left').textContent=r>0?fmt(r):'延長 +'+fmt(-r);
 if(r<=0&&!t.rang){t.rang=true;save();beep();say(pick(['時間です。/よく頑張りましたね、{n}。','お疲れさまでした。/偉いですよ。/続けるなら、それも記録しておきますね。']))}}
$('#start').onclick=()=>{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();
 if(S.timer){const s=Math.round((Date.now()-S.timer.from)/1000);if(s>=60)S.work.push({d:day(),kind:S.timer.kind,sec:s});S.timer=null}else S.timer={from:Date.now(),kind,min};save();pickers();timerTick()};

function report(){const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d});
 const sum=(d,k)=>Math.round(S.work.filter(w=>w.d==d&&w.kind==k).reduce((a,w)=>a+w.sec,0)/60);
 const tot=KINDS.map((_,k)=>days.reduce((a,d)=>a+sum(day(d),k),0));
 const max=Math.max(60,...days.map(d=>KINDS.reduce((a,_,k)=>a+sum(day(d),k),0)));
 const from=new Date();from.setHours(0,0,0,0);from.setDate(from.getDate()-29);
 const m=S.moods.filter(r=>r.at>=+from),avg=a=>a.reduce((x,r)=>x+r.m,0)/a.length;
 const byDay={};m.forEach(r=>(byDay[day(new Date(r.at))]??=[]).push(r));
 const pts=Object.entries(byDay).map(([d,a])=>`<circle cx="${Math.round((new Date(d+'T00:00')-from)/864e5)*10+5}" cy="${55-avg(a)*10}" r="4" fill="#8c1f36"/>`).join('');
 $('[data-tab=report]').innerHTML=`<h3>直近7日（青：勉強　赤：イラスト　緑：運動）</h3><div class="bars">${days.map(d=>`<div>${KINDS.map((_,k)=>`<i class="k${k}" style="height:${sum(day(d),k)/max*85}%"></i>`).join('')}${d.getDate()}日</div>`).join('')}</div>
 <p>今週は${KINDS.map((k,i)=>k+tot[i]+'分').join('、')}でした。${tot.some(x=>x)?'ちゃんと積み重ねていますね。偉いですよ。':'これから一緒に、5分だけ始めましょうね。'}</p>
 <h3>1ヶ月の心の波（上ほど元気）</h3><svg viewBox="0 0 300 60" width="100%">${pts}</svg>
 <p>${m.length?`記録${m.length}回。${MOODS.map((n,i)=>n+m.filter(r=>r.m==i+1).length+'回').join('、')}。平均は「${MOODS[Math.round(avg(m))-1]}」寄りです。`:'気分を記録すると、ここに波が出ます。'}</p>`}

const TABS={chat:'診察',rec:'カルテ',todo:'約束',time:'タイマー',report:'週次',reset:'鎮静'};
$('nav').innerHTML=Object.entries(TABS).map(([k,v])=>`<button data-t="${k}">${v}</button>`).join('');
function show(t){document.querySelectorAll('.tab').forEach(e=>e.hidden=e.dataset.tab!=t);document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t==t));if(t=='report')report()}
$('nav').onclick=e=>e.target.dataset.t&&show(e.target.dataset.t);
let soft=0;$('#orb').onclick=()=>{$('#orb').style.filter=`hue-rotate(${++soft*25}deg)`};

document.querySelector('[data-open]').onclick=()=>{$('#nick').value=S.nick;$('#set').showModal()};
$('[data-close]').onclick=()=>$('#set').close();
$('#nick').onchange=e=>{S.nick=e.target.value.trim()||'あなた';save()};
$('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`noah-${day()}.json`;a.click()};
$('#imp').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!['chat','moods','today','tomorrow','work'].every(k=>Array.isArray(d[k])))throw 0;S=d;save();location.reload()}catch(x){alert('このファイルは読み込めませんでした')}};

/* assets/noah.png を置くと自前イラストに差し替わります */
const img=new Image();img.onload=()=>$('#noah').replaceChildren(img);img.alt='ノア';img.src='assets/noah.png';

S.chat.forEach(c=>bubble(c.t,c.me));show('chat');todos();moods();pickers();tick();setInterval(tick,1000);say(pick(OPEN[band()]));
