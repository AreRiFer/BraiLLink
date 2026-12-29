const DOMAIN='@braillink.local'; // อีเมลภายใน ผู้ใช้ไม่เห็น
Object.assign(D,{'ชื่อผู้ใช้ (a-z, 0-9, _ ยาว 4-20 ตัว)':'Username (a-z, 0-9, _ , 4-20 characters)','ชื่อผู้ใช้':'Username','รหัสผ่าน (อย่างน้อย 8 ตัว มีตัวอักษรและตัวเลข)':'Password (8+ characters, letters and numbers)','จำรหัสผ่านให้ดี ระบบนี้กู้รหัสผ่านไม่ได้':'Remember your password. It cannot be recovered.','🤖 ผู้ช่วย BraiLLink':'🤖 BraiLLink assistant','ผู้ช่วย BraiLLink':'BraiLLink assistant','ข้อความที่ส่งถึง AI จะถูกส่งไปประมวลผลภายนอก ห้ามพิมพ์ชื่อจริงหรือเลขบัตร':'AI messages are processed by an outside service. Do not type real names or ID numbers.','พิมพ์คำถาม':'Type your question','ส่ง':'Send','🎤 พูดคำถาม':'🎤 Speak','📷 สแกนยา':'📷 Scan','⠿ พิมพ์ฉลาก':'⠿ Print label','⏰ ตั้งเวลา':'⏰ Set time','❓ วิธีใช้':'❓ How to use','✨ เปิด/ปิดภาพเคลื่อนไหว':'✨ Toggle animation'});
const L=(th,en)=>lang==='en'?en:th;

document.addEventListener('DOMContentLoaded',()=>{
  document.head.insertAdjacentHTML('beforeend',`<style>
body{background:linear-gradient(120deg,#061a33,#0b3d7a,#2b2270,#06384a) fixed;background-size:320% 320%;animation:sky 18s ease infinite;color:#f4f7fc;--card:#0e294bdd;--text:#f4f7fc;--line:#6f8fb8}
@keyframes sky{50%{background-position:100% 100%}}
h1{background-image:linear-gradient(90deg,#fff,#9fd0ff,#ffd86b)}a{color:#ffd86b}
#sky{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none}
#sky i{position:absolute;bottom:-60px;border-radius:50%;background:radial-gradient(circle at 30% 30%,#fff9,#ffbb0033);animation:rise linear infinite}
@keyframes rise{to{transform:translateY(-115vh) translateX(60px);opacity:0}}
header{background-size:250% 250%;animation:sky 9s ease infinite}
button,.btn{position:relative;overflow:hidden}
.grid button::after,#askBtn::after{content:'';position:absolute;top:0;bottom:0;width:40%;left:-60%;background:linear-gradient(100deg,transparent,#fff5,transparent);animation:shine 4s infinite}
@keyframes shine{40%,100%{left:130%}}
#chat{display:flex;flex-direction:column;gap:8px;max-height:45vh;overflow:auto}
.msg{padding:10px 16px;border-radius:22px;max-width:88%;white-space:pre-wrap;background:var(--card);animation:in .3s}
.me{align-self:flex-end;background:linear-gradient(135deg,#1673e6,#6650c4)}
.chips{display:grid;grid-template-columns:1fr 1fr;gap:8px}.chips button{margin:0;min-height:52px}
body.still,body.still *,body.still *::after{animation:none!important}
@media(prefers-reduced-motion:reduce){body{animation:none}#sky{display:none}}
@media print{#sky{display:none}body{background:#fff;color:#000}}</style>`);
  const sky=document.body.appendChild(document.createElement('div'));sky.id='sky';sky.setAttribute('aria-hidden','true');
  for(let n=0;n<16;n++){const s=8+Math.random()*26;sky.insertAdjacentHTML('beforeend',`<i style="left:${Math.random()*100}%;width:${s}px;height:${s}px;animation-duration:${10+Math.random()*16}s;animation-delay:-${Math.random()*20}s"></i>`)}

  $('mic').insertAdjacentHTML('beforebegin','<button class="yellow" id="askBtn">🤖 ผู้ช่วย BraiLLink</button>');
  $('home').insertAdjacentHTML('beforeend','<button id="anim">✨ เปิด/ปิดภาพเคลื่อนไหว</button>');
  $('anim').onclick=()=>document.body.classList.toggle('still');
  $('home').insertAdjacentHTML('afterend',`<section id="ask"><h1 tabindex="-1">ผู้ช่วย BraiLLink</h1><p id="mode" class="card"></p><div id="chat" role="log" aria-live="polite"></div>
<div class="chips"><button data-q="สแกน">📷 สแกนยา</button><button data-q="พิมพ์ฉลาก">⠿ พิมพ์ฉลาก</button><button data-q="ตั้งเวลา">⏰ ตั้งเวลา</button><button data-q="วิธีใช้">❓ วิธีใช้</button></div>
<label for="q">พิมพ์คำถาม</label><input id="q" maxlength="500"><button class="blue" id="send">ส่ง</button><button id="qmic">🎤 พูดคำถาม</button>
<p>ข้อความที่ส่งถึง AI จะถูกส่งไปประมวลผลภายนอก ห้ามพิมพ์ชื่อจริงหรือเลขบัตร</p><button id="askBack">กลับหน้าหลัก</button></section>`);

  let history=[],signedIn=false;
  const online=()=>navigator.onLine&&signedIn&&window.db;
  const status=()=>{$('mode').textContent=online()?L('🟢 โหมด AI พร้อมตอบคำถาม','🟢 AI mode'):L('⚪ โหมดช่วยเหลือพื้นฐาน (เข้าสู่ระบบและต่ออินเทอร์เน็ตเพื่อใช้ AI)','⚪ Basic help (log in and go online for AI)')};
  const add=(text,me)=>{const d=document.createElement('div');d.className='msg'+(me?' me':'');d.textContent=text;$('chat').append(d);d.scrollIntoView({block:'nearest'});return d};

  // ผู้ช่วยพื้นฐาน ทำงานได้โดยไม่มีอินเทอร์เน็ต
  function local(q){
    const times=q.match(/([01]?\d|2[0-3])[:.][0-5]\d/g);
    if(times){go('result');$('times').value=times.join(', ');return L('ใส่เวลาให้แล้ว กรุณากรอกชื่อยา ตรวจเวลา แล้วกดบันทึก','Times filled. Enter the medicine name, check, then save.')}
    if(/สแกน|ถ่าย|scan|photo/i.test(q)){go('scan');return L('วางฉลากในที่สว่าง ถือกล้องห่างประมาณหนึ่งคืบ แล้วกดถ่ายภาพ','Use good light, hold the camera about 20 cm away, then take a photo.')}
    if(/พิมพ์|ปริ้น|เบรล|print|braille/i.test(q)){go('label');return L('กรอกข้อความ แล้วดาวน์โหลดไฟล์เบรลล์ รองรับไทย อังกฤษ และตัวเลข','Enter text and download the braille file. Thai, English and numbers are supported.')}
    if(/เวลา|เตือน|remind|time/i.test(q))return L('พิมพ์เวลาที่ต้องการ เช่น 08:00 และ 20:00 แล้วกดส่ง','Type the times, for example 08:00 and 20:00, then send.');
    return L('ขั้นตอนใช้งาน: สแกนฉลาก ตรวจข้อมูล ใส่เวลา แล้วบันทึก เรื่องขนาดยาหรืออาการ ให้ถามเภสัชกร ฉุกเฉินโทร 1669','Steps: scan, check, add times, save. For dose or symptoms ask a pharmacist. Emergency: call 1669.');
  }
  async function send(q){
    q=q.trim();if(!q)return;add(q,true);$('q').value='';
    let a;
    if(online()){
      const wait=add('…');
      const {data,error}=await db.functions.invoke('ai-chat',{body:{lang,messages:[...history,{role:'user',content:q}].slice(-9)}});
      wait.remove();
      if(!error&&data?.reply){a=data.reply;history.push({role:'user',content:q},{role:'assistant',content:a});history=history.slice(-8)}
      else a=L('ตอนนี้ AI ตอบไม่ได้ ','AI is unavailable. ')+local(q);
    }else a=local(q);
    add(a);say(a,false,true);
  }
  $('askBtn').onclick=()=>{go('ask');status()};$('askBack').onclick=()=>go('home');
  $('send').onclick=()=>send($('q').value);
  $('q').onkeydown=e=>{if(e.key==='Enter')send($('q').value)};
  document.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{add(b.textContent,true);const a=local(b.dataset.q);add(a);say(a)});
  $('qmic').onclick=()=>{
    const R=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!R||!navigator.onLine)return say(L('สั่งด้วยเสียงใช้ไม่ได้ กรุณาพิมพ์','Voice input unavailable, please type'));
    speechSynthesis?.cancel();const r=new R();r.lang=L('th-TH','en-US');r.onresult=e=>send(e.results[0][0].transcript);r.start();
  };
  addEventListener('online',status);addEventListener('offline',status);

  // ล็อกอินด้วยชื่อผู้ใช้
  [['email','ชื่อผู้ใช้'],['remail','ชื่อผู้ใช้ (a-z, 0-9, _ ยาว 4-20 ตัว)']].forEach(([id,t])=>{const i=$(id);i.type='text';i.autocomplete='username';i.autocapitalize='none';document.querySelector(`label[for=${id}]`).textContent=t});
  document.querySelector('label[for=rpass]').textContent='รหัสผ่าน (อย่างน้อย 8 ตัว มีตัวอักษรและตัวเลข)';
  $('rpass2').insertAdjacentHTML('afterend','<p>จำรหัสผ่านให้ดี ระบบนี้กู้รหัสผ่านไม่ได้</p>');
  $('verify').remove();
  const name=id=>$(id).value.trim().toLowerCase();
  $('login').onclick=async()=>{
    if(!window.db)return say('ยังไม่ได้ตั้งค่าฐานข้อมูล');
    const {error}=await db.auth.signInWithPassword({email:name('email')+DOMAIN,password:$('pass').value});
    if(!error)$('pass').value='';
    say(error?L('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง','Wrong username or password'):L('เข้าสู่ระบบแล้ว','Logged in'));
  };
  $('signup').onclick=async()=>{
    if(!window.db)return say('ยังไม่ได้ตั้งค่าฐานข้อมูล');
    const u=name('remail'),p=$('rpass').value;
    if(!/^[a-z0-9_]{4,20}$/.test(u))return say(L('ชื่อผู้ใช้ต้องเป็น a-z 0-9 หรือ _ ยาว 4 ถึง 20 ตัว','Username: 4-20 of a-z, 0-9, _'));
    if(p.length<8||!/[a-z]/i.test(p)||!/\d/.test(p))return say(L('รหัสผ่านต้องยาว 8 ตัว มีตัวอักษรและตัวเลข','Password needs 8+ characters with letters and numbers'));
    if(p!==$('rpass2').value)return say('รหัสผ่านสองช่องไม่ตรงกัน');
    if(!$('consent').checked)return say('กรุณากดยินยอมก่อนสมัคร');
    const {data,error}=await db.auth.signUp({email:u+DOMAIN,password:p,options:{data:{username:u}}});
    if(error||!data.session)return say(L('สมัครไม่สำเร็จ: ','Sign up failed: ')+(error?.message||'Confirm email is still on'));
    $('rpass').value=$('rpass2').value='';go('account');say(L('สมัครสำเร็จ','Account created'));
  };
  new MutationObserver(()=>{const w=$('who');if(w.textContent.includes(DOMAIN))w.textContent=w.textContent.replace(DOMAIN,'')}).observe($('who'),{childList:true,characterData:true,subtree:true});
  window.db?.auth.onAuthStateChange((_,s)=>{signedIn=!!s;if(!s){history=[];$('chat').textContent=''}status()});

  // เตรียม OCR ไว้ใช้ตอนไม่มีอินเทอร์เน็ต
  navigator.serviceWorker?.ready.then(async()=>{
    try{if(!navigator.onLine||localStorage.getItem('ocrReady'))return;const w=await Tesseract.createWorker('tha+eng');await w.terminate();localStorage.setItem('ocrReady','1')}catch{}
  });
});
