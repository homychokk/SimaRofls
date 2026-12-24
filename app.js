'use strict';
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const games=['Слоты','Рулетка','Блэкджек','Сапёр','Гоблин','Звонок','Зеркало','Укладка','Дуэль','Берёзка'], ids=['slots','roulette','blackjack','mines','goblin'], icons=[2,8,7,6,'goblin'];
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
 $('#editFaces').disabled=locked;
 const timed=locked&&[5,6,7].includes(game);
 for(const id of ['#help','#historyBtn','#wallet'])$(id).disabled=timed;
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
 if(game>=5)return crewActions();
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
 if(game>=5)return runChallenge();
 [slots,roulette,deal,beginMines,hideBone][game]()
}
function choose(i){
 if(busy||playing||game===i)return;
 game=i;prize=0;msg('');
 ids.forEach((s,j)=>$('#'+s).hidden=i!==j);
 $('#help span').textContent=['Таблица выплат','Правила рулетки','Правила блэкджека','Правила сапёра','Правила шкафчиков'][game];
 $('#challenge').hidden=i<5;
 if(i>=5){
  $('#help span').textContent='Правила игры';
  setupChallenge()
 }
 if(i===2)emptyTable();
 if(i===3)resetGrid();
 if(i===4)resetLockers();
 render()
}
$('nav').innerHTML=games.slice(0,5).map((g,i)=>'<button>'+art(icons[i])+g+'</button>').join('');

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
$('#historyBtn').onclick=()=>modal('История игр',state.log.length?state.log.map(r=>'<div class="row">'+(r.game>=5?portrait(r.game-5):art(icons[r.game]))+'<div>'+games[r.game]+' · '+escapeText(r.time)+'<br><small>'+escapeText(r.info)+' · Ставка '+fmt(r.stake)+'</small></div><b>'+(r.amount>r.stake?'+':'')+fmt(r.amount-r.stake)+'</b>'+bone+'</div>').join(''):'<p>Здесь появятся результаты последних 40 раундов. Пока Сима охраняет пустой журнал.</p>');
$('#help span').textContent='Таблица выплат';
$('#help').onclick=()=>modal(game>=5?games[game]:$('#help span').textContent,[

 '<p>Три одинаковых символа приносят выплату по таблице. Любая пара возвращает ставку. Все разные — ставка уходит Симе.</p>'+[4,0,3,5,1,2].map(n=>'<div class="row">'+art(n).repeat(3)+' '+names[n]+'<b>×'+mult[n]+'</b></div>').join(''),
 '<p>Выбери красное, чёрное или зелёный ноль. Когда колесо остановится, золотой указатель покажет результат.</p><p>Из 37 секторов 18 красных и 18 чёрных. Совпал цвет — выплата ×2. Угадал ноль — ×36.</p>',
 '<p>Цель — набрать больше очков, чем Сима, и не превысить 21. Картинки стоят 10, туз — 1 или 11.</p><p>«Ещё» даёт карту, «Хватит» передаёт ход Симе. Сима берёт карты до 17 очков. Перебор проигрывает.</p><p>Победа — ×2. Туз и десятка или картинка с раздачи — ×2,5 с округлением вверх. При ничьей ставка возвращается.</p>',
 '<p>На поле 16 клеток, из них 3 с минами. Открывай косточки и забирай выигрыш до первой мины. Мина обнуляет выигрыш за раунд.</p><p>Выплата растёт после каждой находки и округляется до целой косточки. Все 13 косточек — автоматическая выплата.</p>',
 '<p>Выбери один из трёх шкафчиков и нажми «Играть». Гоблин знает, где косточка, и всегда открывает пустой шкафчик из двух оставшихся.</p><p>Оставишь первый выбор — шанс 1 из 3 и выплата ×3. Сменишь — шанс 2 из 3 и выплата ×1,5. Дробные косточки округляются вверх.</p><p>Ставка списывается один раз. После открытия пустого шкафчика выбери действие под полем.</p>',...rules
][game]+'<p>Выплаты включают ставку. Нажми «+» у баланса, чтобы бесплатно взять ещё косточки.</p>');

const line=[2,0,1];
$('.reels').innerHTML=line.map(n=>'<div class="reel" role="img" aria-label="'+names[n]+'">'+art(n)+'</div>').join('');
async function slots(){
 play('spin');
 const reels=all('.reel'), result=line.map(()=>rand(6));
 reels.forEach(r=>r.className='reel roll');
 const timer=setInterval(()=>reels.forEach(r=>{if(r.classList.contains('roll'))r.innerHTML=art(rand(6))}),85);
 for(const [i,r] of reels.entries()){
 await delay(i?380:900);line[i]=result[i];r.innerHTML=art(result[i]);r.className='reel stop';r.setAttribute('aria-label',names[result[i]])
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
 e.preventDefault();if(e.repeat)return;
 if(!busy&&!playing)start();
 else if(playing&&(game===5||game===7))$('#actions button').click()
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

// Each friend hosts a separate game. Image files stay in the local browser.
const routes=[...ids,'bell','mirror','hair','duel','birch'];
const rules=[
 'После старта жди зелёного звонка. Нажми «Ответить» за 350 мс для ×3 или за 800 мс для ×2. Фальстарт и опоздание сжигают ставку.',
 'Запомни четыре вспышки. Нажми кнопки в том же порядке, но меняй левую и правую местами. Средняя остаётся средней. Без ошибок — ×4.',
 'Останови расчёску в цветной зоне. Золотая середина даёт ×5, сиреневая часть — ×2. За пределами зоны укладку сдувает.',
 'У вас с соперником по два кубика. Нажми один из своих, чтобы один раз перебросить его, или оставь оба. Больше очков — ×2. Ничья возвращает ставку.',
 'Трижды угадай, выше или ниже будет следующая карта, чтобы получить ×3. Младшая карта — двойка, старшая — туз. Одинаковые значения подряд не выпадают.'
].map(text=>'<p>'+text+'</p>');
const photos=new Map();
function portrait(i){
 return photos.has(i)?'<img alt="" class="art portrait" src="'+photos.get(i)+'">':'<i aria-hidden="true" class="art portrait face'+i+'"></i>'
}
function drawPhotos(){
 all('.crew button').forEach((b,i)=>b.innerHTML=portrait(i)+games[i+5]);
 if(game>=5)$('#picture').innerHTML=portrait(game-5)
}
function updatePhoto(i,file){
 if(photos.has(i))URL.revokeObjectURL(photos.get(i));
 if(file)photos.set(i,URL.createObjectURL(file));else photos.delete(i);
 drawPhotos()
}
const storage=new Promise(resolve=>{
 if(!window.indexedDB)return resolve(null);
 const req=indexedDB.open('sima-portraits',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('photos');
 req.onsuccess=()=>resolve(req.result);
 req.onerror=req.onblocked=()=>resolve(null)
}).catch(()=>null);
storage.then(db=>{
 if(!db)return;
 const cursor=db.transaction('photos').objectStore('photos').openCursor();
 cursor.onsuccess=()=>{
  const item=cursor.result;
  if(item){updatePhoto(item.key,item.value);item.continue()}
 }
});
async function storePhoto(i,file){
 const db=await storage;
 if(!db)return false;
 return new Promise(resolve=>{
  const tx=db.transaction('photos','readwrite'),list=tx.objectStore('photos');
  tx.oncomplete=()=>resolve(true);tx.onabort=()=>resolve(false);
  if(file)list.put(file,i);else list.delete(i)
 }).catch(()=>false)
}
$('#editFaces').onclick=()=>{
 const index=game-5;
 modal('Фото · '+games[game],'<p>Фото сохраняется для этой игры в текущем браузере. На сервер оно не отправляется.</p><input id="files" type="file" accept="image/jpeg,image/png,image/webp"><p id="fileStatus" role="status"></p><button class="play" id="restore">Вернуть исходное</button>');
 const input=$('#files'),status=$('#fileStatus'),reset=$('#restore');
 async function set(file){
  input.disabled=reset.disabled=true;
  try{
   if(file){
    const img=new Image();img.src=URL.createObjectURL(file);
    try{await img.decode()}finally{URL.revokeObjectURL(img.src)}
   }
   if(!input.isConnected||!$('dialog').open)return;
   const stored=await storePhoto(index,file);
   updatePhoto(index,file);
   if(!input.isConnected)return;
   if(stored)$('dialog').close();
   else status.textContent='Изменение действует до перезагрузки. Хранилище браузера недоступно.'
  }catch{status.textContent='Не удалось открыть файл. Выбери JPG, PNG или WebP.'}
  finally{input.disabled=reset.disabled=false}
 }
 input.onchange=()=>{if(input.files.length)set(input.files[0])};
 reset.onclick=()=>set(null)
};

const board=$('#board'),cue=text=>$('#cue').textContent=text;
const bell='<svg viewBox="0 0 100 100" class="bell"><path d="M16 74Q23 66 23 48Q23 21 50 21Q77 21 77 48Q77 66 84 74Z" fill="currentColor"/><path d="M43 83Q50 94 57 83M50 12V17M19 18L11 28M81 18L89 28"/></svg>';
const pads=['◆','●','▲'];
const track='<div class="meter"><div></div><i></i></div>';
const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
let round;
function setupChallenge(){
 $('#challenge').dataset.mode=routes[game];
 $('#roundTitle').textContent=['На перемену!','Зеркало','Уложился!','Дуэль на костях','У берёзки'][game-5];
 drawPhotos();
 board.className='';
 round={};
 if(game===5){board.innerHTML=bell;cue('Дождись зелёного звонка и нажми «Ответить» за 0,8 секунды.')}
 if(game===6){drawPads();cue('Запомни четыре вспышки и повтори их зеркально.')}
 if(game===7){board.innerHTML=track;cue('Останови расчёску. Центр ×5, края ×2.')}
 if(game===8){showDice([5,2,4,3]);cue('Брось кубики и обыграй соперника.')}
 if(game===9){showCards([5]);cue('Угадай три карты подряд. Туз старше всех.')}
}
function crewActions(){
 if(busy)return action(game===6?'Запоминай…':'Секунду…',null,'small',true);
 if(!playing)return state.money?action(game===8?'Бросить':'Начать',start):action('Косточки',wallet);
 if(game===5)action('Ответить',answerBell);
 if(game===6)action('Повтори',null,'small',true);
 if(game===7)action('Стоп',stopComb);
 if(game===8)action('Оставить',()=>endDuel(-1));
 if(game===9){action('Выше',()=>guess(1),'small');action('Ниже',()=>guess(-1),'small alt')}
}
function runChallenge(){
 setupChallenge();
 playing=true;busy=false;
 [startBell,startMirror,startComb,startDuel,startBirch][game-5]();
 render()
}
function settle(factor,summary){
 cue(summary);
 finish(stake*factor,summary,factor>1?'Выигрыш · '+fmt(stake*factor):factor===1?'Ничья':'−'+fmt(stake)+' косточек')
}
function startBell(){
 cue('Жди зелёного сигнала…');
 round.timer=setTimeout(()=>{
  board.className='ringing';cue('Звонок!');round.signal=performance.now();play('card');
  round.timer=setTimeout(answerBell,810)
 },1100+rand(2300))
}
function answerBell(){
 if(!playing||game!==5)return;
 clearTimeout(round.timer);
 if(round.signal===undefined)return settle(0,'Рано! Урок ещё идёт.');
 const elapsed=Math.round(performance.now()-round.signal);
 board.className='';
 settle(elapsed<=350?3:elapsed<=800?2:0,elapsed>800?'Опоздал на перемену!':elapsed+' мс. Успел!')
}
function drawPads(){
 board.innerHTML='<div class="pads">'+pads.map((p,i)=>'<button disabled aria-label="'+['Слева','Центр','Справа'][i]+'">'+p+'</button>').join('')+'</div><div class="steps">○ ○ ○ ○</div>'
}
async function startMirror(){
 busy=true;playing=false;
 const keys=all('.pads button');
 const pattern=Array.from({length:4},()=>rand(3));
 cue('Смотри внимательно…');
 for(const n of pattern){
  await new Promise(r=>setTimeout(r,240));keys[n].classList.add('flash');play('card');
  await new Promise(r=>setTimeout(r,530));keys[n].classList.remove('flash')
 }
 let step=0;
 busy=false;playing=true;render();cue('Теперь наоборот. Лево и право меняются местами.');
 keys.forEach((b,i)=>{
  b.disabled=false;
  b.onclick=()=>{
   if(!playing||game!==6)return;
   const correct=i===2-pattern[step++];
   $('.steps').textContent='● '.repeat(step-1)+(correct?'● ':'× ')+'○ '.repeat(4-step);
   if(!correct||step===4){
    keys.forEach(k=>k.disabled=true);
    settle(correct?4:0,correct?'Идеальное отражение!':'Нужна была кнопка '+pads[2-pattern[step-1]])
   }else play('card')
  }
 })
}
function startComb(){
 round.center=25+rand(51);
 $('.meter div').style.left=round.center+'%';
 round.start=performance.now();
 function frame(){
  round.pos=100-Math.abs(100-(performance.now()-round.start)/9%200);
  $('.meter i').style.left=round.pos+'%';
  round.raf=requestAnimationFrame(frame)
 }
 frame()
}
function stopComb(){
 if(!playing||game!==7)return;
 cancelAnimationFrame(round.raf);
 const d=Math.abs(round.pos-round.center);
 settle(d<=4?5:d<=16?2:0,d<=4?'Волосок к волоску!':d<=16?'Укладка держится!':'Всё растрепалось!')
}
function showDice(dice,active=false){
 board.innerHTML='<div class="dice">'+['Ты','Соперник'].map((name,k)=>{
  const pair=dice.slice(k*2,k*2+2);
  return '<div><b>'+name+' · '+(pair[0]+pair[1])+'</b><div>'+pair.map(n=>'<button aria-label="Кубик '+n+'" '+(active&&!k?'':'disabled')+'>'+String.fromCodePoint(0x267f+n)+'</button>').join('')+'</div></div>'
 }).join('')+'</div>';
 all('.dice button:enabled').forEach((b,i)=>b.onclick=()=>endDuel(i))
}
function startDuel(){
 round.dice=Array.from({length:4},()=>1+rand(6));
 showDice(round.dice,true);play('card');
 cue('Нажми свой кубик для переброса или оставь оба.')
}
function endDuel(index){
 if(!playing||game!==8)return;
 const dice=round.dice;
 if(index!==-1)dice[index]=1+rand(6);
 showDice(dice);
 const a=dice[0]+dice[1],b=dice[2]+dice[3];
 settle(a>b?2:a===b?1:0,a+' : '+b+(a>b?' · Победа!':a===b?' · Ничья':' · Реванш?'))
}
function showCards(cards){
 board.innerHTML='<div class="snowCards">'+Array.from({length:4},(_,i)=>cards[i]===undefined?'<i>❄</i>':'<b>'+ranks[cards[i]]+'<span>♥</span></b>').join('')+'</div>'
}
function startBirch(){
 round.cards=[rand(13)];showCards(round.cards);cue('Первая карта. Следующая выше или ниже?')
}
function guess(direction){
 if(!playing||game!==9)return;
 const prev=round.cards.at(-1),draw=rand(12),next=draw>=prev?draw+1:draw;
 round.cards.push(next);showCards(round.cards);play('card');
 if(Math.sign(next-prev)!==direction)return settle(0,'Выпала '+ranks[next]+'. Мимо!');
 if(round.cards.length===4)return settle(3,'Три из трёх!');
 cue('Угадано '+(round.cards.length-1)+' из 3. Дальше?')
}

$('.crew').innerHTML=games.slice(5).map(()=>'<button></button>').join('');
drawPhotos();
all('nav button').forEach((b,i)=>b.onclick=()=>{
 if(playing||busy)return;
 choose(i);
 try{history.replaceState(null,'','#'+routes[i])}catch{}
});
window.addEventListener('hashchange',()=>{
 const next=routes.indexOf(location.hash.slice(1));
 if(next>=0&&!playing&&!busy)choose(next)
});
const initial=routes.indexOf(location.hash.slice(1));
choose(initial<0?5:initial);
render();
