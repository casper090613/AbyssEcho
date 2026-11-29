const pHpEl = document.getElementById('p-hp');
const mHpEl = document.getElementById('m-hp');
const logList = document.getElementById('logList');
const attackBtn = document.getElementById('attackBtn');
const resetBtn = document.getElementById('resetBtn');

let player = { name: 'Demo', hp: 100, attack: 12 };
let monster = { name: '深淵爬蟲', hp: 40, attack: 10 };

function addLog(text){
  const li = document.createElement('li'); li.textContent = text; logList.prepend(li);
}

function updateUI(){
  pHpEl.textContent = player.hp;
  mHpEl.textContent = monster.hp;
}

attackBtn.addEventListener('click', ()=>{
  const dmg = Math.max(1, player.attack - Math.floor(Math.random()*3));
  monster.hp = Math.max(0, monster.hp - dmg);
  addLog(`${player.name} 攻擊 ${monster.name}，造成 ${dmg} 傷害`);
  if(monster.hp<=0){ addLog(`${monster.name} 被擊敗！`); return; }
  const mdmg = Math.max(1, monster.attack - Math.floor(Math.random()*2));
  player.hp = Math.max(0, player.hp - mdmg);
  addLog(`${monster.name} 反擊，造成 ${mdmg} 傷害`);
  if(player.hp<=0){ addLog(`${player.name} 被擊敗，戰鬥結束。`); }
  updateUI();
});

resetBtn.addEventListener('click', ()=>{
  player = { name:'Demo', hp:100, attack:12 };
  monster = { name:'深淵爬蟲', hp:40, attack:10 };
  logList.innerHTML='';
  updateUI();
});

updateUI();
