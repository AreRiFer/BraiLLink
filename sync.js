// ใส่ค่าจาก Supabase: Project Settings > API (ใช้ anon/publishable key เท่านั้น ห้ามใส่ service_role)
const SUPABASE_URL='https://nocjrwgyoyjguledujhx.supabase.co';
const SUPABASE_KEY='sb_publishable_2LgXpRalxtwFTcuoAkHSxw_oTMsjsik';

(()=>{
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
if(!window.supabase||SUPABASE_URL.startsWith('PASTE')){$('who').textContent='';['login','signup'].forEach(i=>$(i).onclick=()=>say('ยังไม่ได้ตั้งค่าฐานข้อมูล'));return}
const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
let user=null,timer,busy=Promise.resolve();
const localSet=store.set;
store.set=(k,v)=>{localSet(k,v);if(user&&(k==='meds'||k==='log')){localSet('dirty',true);clearTimeout(timer);timer=setTimeout(sync,800)}};

async function push(){
  const {error}=await db.from('user_data').upsert({user_id:user.id,meds,log,updated_at:new Date().toISOString()});
  if(error)throw error;
  localSet('dirty',false);
}
async function run(){
  if(!user)return true;
  try{
    const owner=store.get('owner',null);
    if(owner===user.id&&store.get('dirty',false)){await push();return true}
    const {data,error}=await db.from('user_data').select('meds,log').maybeSingle();
    if(error)throw error;
    // เข้าสู่ระบบครั้งแรกบนเครื่องนี้: รวมข้อมูลที่มีอยู่ก่อนเข้ากับข้อมูลในบัญชี
    const first=!owner;
    meds=first?[...new Map([...meds,...(data?.meds||[])].map(m=>[m.id,m])).values()]:(data?.meds||[]);
    log=first?[...log,...(data?.log||[])].slice(0,100):(data?.log||[]);
    localSet('meds',meds);localSet('log',log);localSet('owner',user.id);
    if(first)await push();
    render();renderLog();return true;
  }catch{say('ซิงก์ข้อมูลไม่สำเร็จ จะลองใหม่เมื่อมีอินเทอร์เน็ต');return false}
}
const sync=()=>busy=busy.then(run);
function wipe(){meds=[];log=[];fired={};queue=[];current=null;['meds','log','fired','owner','dirty'].forEach(k=>localStorage.removeItem(k));render();renderLog()}

db.auth.onAuthStateChange((_,session)=>setTimeout(()=>{
  const changed=user?.id!==session?.user?.id;user=session?.user||null;
  $('signedOut').hidden=!!user;$('signedIn').hidden=!user;
  $('who').textContent=user?'เข้าสู่ระบบแล้ว: '+user.email:'';
  if(user&&changed){if(![null,user.id].includes(store.get('owner',null)))wipe();sync()}
}));
addEventListener('online',sync);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});

const creds=()=>({email:$('email').value.trim(),password:$('pass').value});
$('login').onclick=async()=>{const {error}=await db.auth.signInWithPassword(creds());say(error?'เข้าสู่ระบบไม่สำเร็จ ตรวจอีเมลและรหัสผ่าน':'เข้าสู่ระบบแล้ว')};
$('signup').onclick=async()=>{
  if(!$('consent').checked){say('กรุณากดยินยอมก่อนสมัคร');$('consent').focus();return}
  const {data,error}=await db.auth.signUp(creds());
  say(error?'สมัครไม่สำเร็จ ตรวจอีเมลและใช้รหัสผ่านอย่างน้อย 8 ตัว':data.session?'สมัครสำเร็จ':'กรุณาเปิดอีเมลเพื่อยืนยันบัญชี แล้วกลับมาเข้าสู่ระบบ');
};
$('logout').onclick=async()=>{
  if(!await sync()){say('ยังออกจากระบบไม่ได้ เพราะข้อมูลล่าสุดยังไม่ถูกสำรอง');return}
  await db.auth.signOut({scope:'local'});wipe();say('ออกจากระบบแล้ว');
};
$('delAcc').onclick=async e=>{
  const b=e.target;if(!b.dataset.ok){b.dataset.ok=1;b.textContent='กดอีกครั้งเพื่อลบถาวร';say(b.textContent);return}
  const {error}=await db.rpc('delete_my_account');
  if(error){say('ลบบัญชีไม่สำเร็จ ลองใหม่ภายหลัง');return}
  user=null;await db.auth.signOut({scope:'local'});wipe();delete b.dataset.ok;b.textContent='ลบบัญชีและข้อมูลทั้งหมด';say('ลบบัญชีแล้ว');
};
})();
