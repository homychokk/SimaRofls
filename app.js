'use strict';
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const games=['Слоты','Рулетка','Блэкджек','Сапёр','Гоблин'], ids=['slots','roulette','blackjack','mines','goblin'], icons=[2,8,7,6,'goblin'];
const art=n=>'<i aria-hidden="true" class="art a'+n+'"></i>', bone=art(1);
const fmt=n=>Number(n).toLocaleString('ru-RU'), rand=n=>Math.floor(Math.random()*n);
const delay=t=>new Promise(r=>setTimeout(r,matchMedia('(prefers-reduced-motion: reduce)').matches?100:t));
const bets=[1,5,10,20,50,100,200,500,1000], mult=[30,8,6,16,40,12], names=['Семёрка','Косточка','Вишни','Корона','Сима','Алмаз'];
let state={money:1000,log:[],sound:true};
try{Object.assign(state,JSON.parse(localStorage.getItem('sima1')))}catch{}
const save=()=>{try{localStorage.setItem('sima1',JSON.stringify(state))}catch{}};
let game=0,level=4,busy=false,playing=false,stake=0,prize=0,pick=0,angle=0;
const audio=Object.fromEntries(['spin','win','card'].map(k=>[k,new Audio(k+'.mp3')]));
function play(k){if(!state.sound)return;const s=audio[k];s.currentTime=0;s.volume=.45;s.play().catch(()=>{})}
function msg(t,win=false){$('#message').textContent=t;$('#message').classList.toggle('good',win)}
function rain(){
 for(let n=0;n<18;n++){
 const a=document.createElement('i');a.className='art a1 confetti';
 a.style.left=rand(96)+'%';a.style.animationDelay=Math.random()*.7+'s';
 document.body.append(a);setTimeout(()=>a.remove(),2800)
 }
}
function action(text,fn,style='',disable=false){
 const el=document.createElement('button');el.className='play '+style;el.disabled=disable;el.innerHTML=text;
 el.onclick=fn;$('#actions').append(el)
}
const spinIcon='<svg viewBox="0 0 24 24"><path d="M21 10A9 9 0 0 0 5 6L3 9m0-6v6h6M3 14a9 9 0 0 0 16 4l2-3m0 6v-6h-6"/></svg>';
function render(){
 const locked=busy||playing;
 $('#skins').hidden=game!==0;
 all('#skins button').forEach(el=>el.disabled=locked);
 $('#balance').textContent=fmt(state.money);
 $('#bet').textContent=fmt(bets[level]);
 $('#prize').textContent=fmt(prize);
 $('#payoutLabel').textContent=game===3&&playing?'Забрать':'Выигрыш';
 $('#minus').disabled=locked||!level;
 $('#plus').disabled=locked||level===bets.length-1||bets[level+1]>state.money;
 $('#lever').disabled=locked;
 all('nav button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===game);b.disabled=locked});
 all('.picks button').forEach((b,i)=>{b.disabled=locked;b.setAttribute('aria-pressed',pick===i)});
 $('#actions').replaceChildren();
 if(game===4&&playing){
  action('Оставить<br>×3',()=>openLocker(firstDoor),'small');
  action('Сменить<br>×1,5',()=>openLocker(otherDoor),'small alt');
 }
 else if(busy)action(game===4?'Открываем…':game<2?'Крутим…':'Ход Симы',null,'',true);
 else if(playing&&game===2){action('Ещё',hit,'small');action('Хватит',stand,'small alt')}
 else if(playing)action('Забрать',cash,'',!prize);
 else if(!state.money)action('Косточки',wallet);
 else if(game===4)action(firstDoor===null?'Выбери шкафчик':ended?'Ещё раз':'Играть',ended?resetLockers:start,'lockerAction',firstDoor===null);
 else action([spinIcon+'Крутить',spinIcon+'Крутить','Раздать','Начать'][game],start);
}
function fitBet(){while(level&&bets[level]>state.money)level--}
function finish(amount,info,text){
 state.money+=amount;prize=amount;
 state.log.unshift({game,stake,amount,info,time:new Date().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})});
 state.log.length=Math.min(40,state.log.length);
 busy=playing=false;save();fitBet();render();
 msg(text,amount>stake);
 if(amount>stake){play('win');if(amount>=stake*3)rain()}
}
function start(){
 if(playing||busy)return;
 if(game===4){if(ended)return resetLockers();if(firstDoor===null)return}
 if(state.money<bets[level])return wallet();
 stake=bets[level];state.money-=stake;prize=0;msg('');busy=true;render();
 [slots,roulette,deal,beginMines,hideBone][game]()
}
function choose(i){
 if(busy||playing||game===i)return;
 game=i;prize=0;msg('');
 ids.forEach((s,j)=>$('#'+s).hidden=i!==j);
 $('#help span').textContent=['Таблица выплат','Правила рулетки','Правила блэкджека','Правила сапёра','Правила шкафчиков'][game];
 if(i===2)emptyTable();
 if(i===3)resetGrid();
 if(i===4)resetLockers();
 render()
}
$('nav').innerHTML=games.map((g,i)=>'<button>'+art(icons[i])+g+'</button>').join('');
all('nav button').forEach((b,i)=>b.onclick=()=>choose(i));
$('#minus').onclick=()=>{level--;render()};$('#plus').onclick=()=>{level++;render()};
$('#lever').onclick=start;
function soundUI(){
 $('#sound').classList.toggle('muted',!state.sound);
 $('#sound').title=state.sound?'Выключить звук':'Включить звук';
 $('#sound').setAttribute('aria-pressed',state.sound)
}
$('#sound').onclick=()=>{state.sound=!state.sound;soundUI();save();if(!state.sound)Object.values(audio).forEach(s=>s.pause());else play('card')};
function modal(title,html){
 $('#modalTitle').textContent=title;$('#body').innerHTML=html;$('dialog').showModal()
}
$('dialog').onclick=e=>{if(e.target===$('dialog')&&!e.target.matches(':hover'))e.target.close()};
function wallet(){
 modal('Запас Симы','<p>В миске сейчас <b>'+fmt(state.money)+'</b> косточек. Сима делится запасом бесплатно и без ограничений.</p><p>Косточки нельзя купить, продать или обменять на деньги. Баланс хранится в этом браузере.</p>'+(busy||playing?'<p>Сначала закончи раунд.</p>':'<button class="play" id="gift">Взять 1 000 '+bone+'</button>'));
 if($('#gift'))$('#gift').onclick=()=>{state.money+=1000;save();render();$('dialog').close();play('win');msg('Сима принесла 1 000 косточек!',true)}
}
$('#wallet').onclick=wallet;
const escapeText=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
$('#historyBtn').onclick=()=>modal('История игр',state.log.length?state.log.map(r=>'<div class="row">'+art(icons[r.game])+'<div>'+games[r.game]+' · '+escapeText(r.time)+'<br><small>'+escapeText(r.info)+' · Ставка '+fmt(r.stake)+'</small></div><b>'+(r.amount>r.stake?'+':'')+fmt(r.amount-r.stake)+'</b>'+bone+'</div>').join(''):'<p>Здесь появятся результаты последних 40 раундов. Пока Сима охраняет пустой журнал.</p>');
$('#help span').textContent='Таблица выплат';
$('#help').onclick=()=>modal($('#help span').textContent,[
 '<p>Три одинаковых символа приносят выплату по таблице. Любая пара возвращает ставку. Все разные — ставка уходит Симе.</p>'+[4,0,3,5,1,2].map(n=>'<div class="row">'+symbol(n).repeat(3)+' '+symbolName(n)+'<b>×'+mult[n]+'</b></div>').join(''),
 '<p>Выбери красное, чёрное или зелёный ноль. Когда колесо остановится, золотой указатель покажет результат.</p><p>Из 37 секторов 18 красных и 18 чёрных. Совпал цвет — выплата ×2. Угадал ноль — ×36.</p>',
 '<p>Цель — набрать больше очков, чем Сима, и не превысить 21. Картинки стоят 10, туз — 1 или 11.</p><p>«Ещё» даёт карту, «Хватит» передаёт ход Симе. Сима берёт карты до 17 очков. Перебор проигрывает.</p><p>Победа — ×2. Туз и десятка или картинка с раздачи — ×2,5 с округлением вверх. При ничьей ставка возвращается.</p>',
 '<p>На поле 16 клеток, из них 3 с минами. Открывай косточки и забирай выигрыш до первой мины. Мина обнуляет выигрыш за раунд.</p><p>Выплата растёт после каждой находки и округляется до целой косточки. Все 13 косточек — автоматическая выплата.</p>',
 '<p>Выбери один из трёх шкафчиков и нажми «Играть». Гоблин знает, где косточка, и всегда открывает пустой шкафчик из двух оставшихся.</p><p>Оставишь первый выбор — шанс 1 из 3 и выплата ×3. Сменишь — шанс 2 из 3 и выплата ×1,5. Дробные косточки округляются вверх.</p><p>Ставка списывается один раз. После открытия пустого шкафчика выбери действие под полем.</p>'
][game]+'<p>Выплаты включают ставку. Нажми «+» у баланса, чтобы бесплатно взять ещё косточки.</p>');

const line=[0,2,3], faces=[0,1,2,3,5,4];
const captions=['Перемена','Селфи','Уложился','Ещё раунд','Сима','Берёзка'];
let friendsMode=state.classic!==true;
let uploads=[];
function symbolName(n){
 if(!friendsMode)return names[n];
 return uploads[faces[n]]?'Фото '+(faces[n]+1):captions[n]
}
function symbol(n){
 if(!friendsMode)return art(n);
 const i=faces[n];
 return uploads[i]?'<img class="art portrait" alt="" src="'+uploads[i]+'">':'<i aria-hidden="true" class="art portrait face'+i+'"></i>'
}
function paintReels(){
 $('#friends').setAttribute('aria-pressed',friendsMode);
 $('#classic').setAttribute('aria-pressed',!friendsMode);
 $('.reels').innerHTML=line.map(n=>'<div class="reel" role="img" aria-label="'+symbolName(n)+'">'+symbol(n)+'</div>').join('')
}
function changeSkin(friends){
 if(busy||playing)return;
 friendsMode=friends;state.classic=!friends;save();
 msg('');prize=0;paintReels();render()
}
$('#friends').onclick=()=>changeSkin(true);
$('#classic').onclick=()=>changeSkin(false);
paintReels();
$('#editFaces').onclick=()=>{
 modal('Свои фото','<p>Выбери от одного до пяти снимков для барабанов. Сима остаётся в игре. Фото видны только на этом устройстве до перезагрузки страницы.</p><input id="files" type="file" accept="image/jpeg,image/png,image/webp" multiple><p id="fileStatus" role="status"></p><button class="play" id="restore">Вернуть стандартные</button>');
 const input=$('#files'),status=$('#fileStatus');
 function replacePhotos(next){
  uploads.forEach(url=>URL.revokeObjectURL(url));
  uploads=next;changeSkin(true);$('dialog').close()
 }
 $('#restore').onclick=()=>replacePhotos([]);
 input.onchange=async()=>{
  const files=Array.from(input.files);
  if(!files.length)return;
  if(files.length>5){status.textContent='Выбери максимум пять фото.';return}
  const urls=files.map(f=>URL.createObjectURL(f));
  input.disabled=true;
  try{
   await Promise.all(urls.map(url=>{const img=new Image();img.src=url;return img.decode()}));
   if(!input.isConnected||!$('dialog').open)throw new Error();
   replacePhotos(urls)
  }catch{
   urls.forEach(url=>URL.revokeObjectURL(url));
   status.textContent='Не удалось открыть фото. Попробуй JPG, PNG или WebP.';
   input.disabled=false
  }
 }
};
async function slots(){
 play('spin');
 const reels=all('.reel'), result=line.map(()=>rand(6));
 reels.forEach(r=>r.className='reel roll');
 const timer=setInterval(()=>reels.forEach(r=>{if(r.classList.contains('roll'))r.innerHTML=symbol(rand(6))}),85);
 for(const [i,r] of reels.entries()){
 await delay(i?380:900);line[i]=result[i];r.innerHTML=symbol(result[i]);r.className='reel stop';r.setAttribute('aria-label',symbolName(result[i]))
 }
 clearInterval(timer);await delay(240);
 const distinct=new Set(result).size;
 const m=distinct===1?mult[result[0]]:distinct===2?1:0;
 reels.forEach((r,i)=>{if(result.filter(n=>n===result[i]).length>1)r.classList.add('won')});
 finish(stake*m,m>1?'Три в ряд':m?'Пара':'Разные',m>1?'Три в ряд!  ×'+m+'  ·  +'+fmt(stake*m):m?'Пара! Ставка вернулась':'Сима спрятала косточки')
}

const numbers=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26], sector=360/37;
const color=i=>!i?2:i%2?0:1;
$('#disk').innerHTML=numbers.map((n,i)=>'<g transform="rotate('+sector*i+')"><path d="M-16.94 -199 L16.94 -199 L12 -130 L-12 -130Z" stroke="#f8cb76" fill="'+['#cc1438','#1b0f26','#008c52'][color(i)]+'"/><text y="-164" fill="white" text-anchor="middle" font-size="17" font-weight="900">'+n+'</text></g>').join('');
$('.picks').innerHTML=['Красное ×2','Чёрное ×2','Ноль ×36'].map(s=>'<button>'+s+'</button>').join('');
all('.picks button').forEach((b,i)=>b.onclick=()=>{pick=i;render()});
async function roulette(){
 play('spin');const i=rand(37);angle=360*(Math.ceil(angle/360)+5)-i*sector;
 $('#disk').style.transform='rotate('+angle+'deg)';await delay(2700);
 const m=color(i)===pick?(pick===2?36:2):0;
 const name=numbers[i]+' · '+['Красное','Чёрное','Зеро'][color(i)];
 finish(m*stake,name,name+(m?'  +'+fmt(m*stake):'  −'+stake))
}
let deck,player,dealer;
const suits=['♠','♥','♦','♣'],values=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
function score(hand){
 let sum=hand.reduce((s,n)=>s+Math.min(n%13+1,10),0);
 if(hand.some(n=>n%13===0)&&sum<=11)sum+=10;
 return sum
}
function drawHand(id,hand,hide=false){
 const el=$('#'+id);
 el.innerHTML=hand.map((n,i)=>{
 if(n<0||(hide&&i))return '<div class="card back"></div>';
 const s=Math.floor(n/13);
 return '<div class="card '+(s===1||s===2?'red':'')+'">'+values[n%13]+'<span>'+suits[s]+'</span></div>'
 }).join('');
 $('#'+id[0]+'score').textContent=hand[0]<0?'':score(hide?hand.slice(0,1):hand)
}
function emptyTable(){drawHand('dealer',[-1,-1]);drawHand('player',[-1,-1])}
function deal(){
 deck=Array.from({length:52},(_,n)=>n);
 for(let i=51;i>0;i--){const j=rand(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
 player=[deck.pop(),deck.pop()];dealer=[deck.pop(),deck.pop()];
 play('card');drawHand('dealer',dealer,true);drawHand('player',player);
 if(score(player)===21||score(dealer)===21)return showdown();
 playing=true;busy=false;render()
}
function hit(){
 player.push(deck.pop());play('card');drawHand('player',player);
 if(score(player)>=21)stand()
}
async function stand(){
 busy=true;render();drawHand('dealer',dealer);
 while(score(player)<=21&&score(dealer)<17){
 await delay(650);dealer.push(deck.pop());play('card');drawHand('dealer',dealer)
 }
 await delay(450);showdown()
}
function showdown(){
 drawHand('dealer',dealer);
 const a=score(player),b=score(dealer),natural=a===21&&player.length===2;
 const m=a>21?0:a===b?1:b>21||a>b?(natural?2.5:2):0;
 finish(Math.ceil(stake*m),a+' против '+b,m===2.5?'Блэкджек!':m===2?'Победа!':m?'Ничья':a>21?'Перебор!':'Сима выиграла')
}
let bombs,opened;
function reward(n){
 let multiplier=.96;
 for(let i=0;i<n;i++)multiplier*=(16-i)/(13-i);
 return Math.round(stake*multiplier)
}
function resetGrid(){
 $('.grid').innerHTML=Array.from({length:16},(_,i)=>'<button aria-label="Клетка '+(i+1)+'" disabled></button>').join('');
 $('#risk').textContent='13 косточек · 3 мины';
}
function beginMines(){
 resetGrid();bombs=new Set();while(bombs.size<3)bombs.add(rand(16));
 opened=0;busy=false;playing=true;render();
 all('.grid button').forEach((el,i)=>{el.disabled=false;el.onclick=()=>{
 if(!playing||el.disabled)return;
 if(bombs.has(i)){el.classList.add('hit');return cash(true)}
 play('card');el.disabled=true;el.classList.add('open');el.innerHTML=bone;el.ariaLabel='Косточка';
 prize=reward(++opened);render();
 if(opened===13)return cash();
 $('#risk').textContent='Найдено '+opened+'/13 · Следующая выплата '+fmt(reward(opened+1))
 }})
}
function cash(lost=false){
 if(!playing||game!==3)return;
 const bust=lost===true;
 all('.grid button').forEach((el,i)=>{
 el.disabled=true;
 if(!el.classList.contains('open')&&!el.classList.contains('hit'))el.classList.add('dim');
 el.classList.add('open');
 el.innerHTML=bombs.has(i)?'<span class="miss">✹</span>':bone;
 el.ariaLabel=bombs.has(i)?'Мина':'Косточка'
 });
 $('#risk').textContent='Найдено '+opened+' из 13';
 finish(bust?0:prize,'Найдено '+opened,bust?'Мина! Сима забрала ставку':'В миску +'+fmt(prize))
}
document.addEventListener('keydown',e=>{
 if(e.code==='Space'&&document.activeElement===document.body&&!$('dialog').open){
 e.preventDefault();if(!e.repeat&&!busy&&!playing)start()
 }
});
fitBet();soundUI();render()

// Goblin always reveals an unchosen empty locker.
let firstDoor=null,otherDoor,winningDoor,ended=false;
const doors=[0,1,2];
function resetLockers(){
 firstDoor=null;ended=false;prize=0;msg('');
 $('#taunt').textContent='Ну и куда я спрятал косточку?';
 $('#lockers').innerHTML=doors.map(i=>
  '<button class="locker" aria-label="Шкафчик '+(i+1)+'" aria-pressed="false"><span class="inside"></span><span class="door"><b>0'+(i+1)+'</b></span></button>'
 ).join('');
 all('.locker').forEach((el,i)=>el.onclick=()=>{
  if(playing||busy||ended)return;
  firstDoor=i;
  all('.locker').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
  $('#taunt').textContent='Шкафчик №'+(i+1)+'? Ну, как скажешь…';
  render()
 });
 render()
}
function revealDoor(i){
 const el=all('.locker')[i];
 el.querySelector('.inside').innerHTML=i===winningDoor?bone:'Пусто';
 el.classList.add('revealed');
 el.ariaLabel='Шкафчик '+(i+1)+(i===winningDoor?', косточка':', пусто')
}
async function hideBone(){
 winningDoor=rand(3);
 const empty=doors.filter(i=>i!==firstDoor&&i!==winningDoor);
 const reveal=empty[rand(empty.length)];
 otherDoor=doors.find(i=>i!==firstDoor&&i!==reveal);
 all('.locker').forEach(b=>b.disabled=true);
 play('card');revealDoor(reveal);
 $('#taunt').textContent='Здесь пусто. Поменяешь на №'+(otherDoor+1)+'?';
 await delay(600);
 busy=false;playing=true;render()
}
async function openLocker(i){
 if(!playing||busy||game!==4)return;
 playing=false;busy=true;render();
 all('.locker').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 play('card');revealDoor(i);
 await delay(450);revealDoor(i===firstDoor?otherDoor:firstDoor);
 const won=i===winningDoor,swapped=i!==firstDoor;
 const payout=won?Math.ceil(stake*(swapped?1.5:3)):0;
 ended=true;
 $('#taunt').textContent=won?'Ладно, забирай. Только Симе не говори!':'Косточка моя. И скамейка тоже.';
 finish(payout,(swapped?'Смена на №':'Оставлен №')+(i+1),'Косточка в №'+(winningDoor+1)+' · '+(won?'+'+fmt(payout):'−'+fmt(stake)))
}
if(location.hash==='#goblin')choose(4);
