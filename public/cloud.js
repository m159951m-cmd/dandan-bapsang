import {initializeApp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {getFirestore, doc, collection, getDocs, getDocFromServer, onSnapshot, runTransaction, setDoc, deleteDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const config = await fetch('/__/firebase/init.json').then(res=>res.json());
const instance = initializeApp(config);
const auth = getAuth(instance);
const db = getFirestore(instance);
const planRef = doc(db,'family','plan');
let unsubscribe, account, owner=false, remote={rev:0}, pending=false;
const profileButton=document.getElementById('profile');
const area=document.getElementById('app');
const menu=document.getElementById('nav');
function lock(message,user) {
  if(box.open) box.close();
  ready=false;
  profileButton.hidden=true;
  menu.innerHTML='';
  menu.hidden=true;
  area.innerHTML='<section class="hero"><h1>우리 가족 식단</h1><p style="max-width:64%;margin:10px 0">가족이 함께 고르고 별점을 남기는 일주일 밥상</p>'+bowl(1,true)+'</section><p class="note" id="loginNotice"></p><button class="wide solid" id="login"></button>';
  document.getElementById('loginNotice').textContent=message;
  const button=document.getElementById('login');
  button.textContent=user?'로그아웃하고 계정 바꾸기':'Google 계정으로 로그인';
  button.onclick=async()=>{
    button.disabled=true;
    try {
      if(user) return await signOut(auth);
      const provider=new GoogleAuthProvider();
      provider.setCustomParameters({prompt:'select_account'});
      await signInWithPopup(auth,provider);
    } catch(e) {
      document.getElementById('loginNotice').textContent=e.code==='auth/popup-closed-by-user'?'로그인이 취소됐어요.':'로그인 창을 열 수 없어요. Safari 또는 Chrome에서 팝업을 허용한 뒤 다시 시도해 주세요. '+(e.code||'');
    } finally { button.disabled=false }
  }
}
function decode(snapshot){
  if(!snapshot.exists()) return {rev:0};
  const data=snapshot.data();
  const parsed=JSON.parse(data.body);
  if(!valid(parsed))throw Error('Invalid meal data');
  return {rev:data.rev,state:parsed};
}
function deliver() {
  if(!pending || busy || box.open || !account) return;
  if(ready && (tab===3 || document.activeElement.matches('input,textarea')))return;
  pending=false;
  sync();
}
window.familyStore={
  async read(){return remote},
  async write(version,next){
    if(!ready||!account||!valid(next))throw Error('Invalid state');
    const body=JSON.stringify(next);
    if(new TextEncoder().encode(body).length>920000)throw Error('Backup too large');
    return runTransaction(db,async tx=>{
      const current=decode(await tx.get(planRef));
      if(current.rev!==version){
        remote=current;
        return {status:409,ok:false};
      }
      tx.set(planRef,{rev:version+1,body});
      return {ok:true,status:200};
    });
  },
  controls(el) {
    el.innerHTML='<h3>로그인 계정</h3><p></p><button class="wide pill">로그아웃</button><section></section>';
    el.querySelector('p').textContent=account?.email||'';
    el.querySelector('button').onclick=()=>signOut(auth);
    const section=el.querySelector('section');
    if(owner) showMembers(section);
  }
};
async function showMembers(section){
  section.innerHTML='<h3>가족 접근 관리</h3><small>허용한 Google 계정은 식단과 별점, 레시피를 보고 수정할 수 있어요. 이메일은 발송되지 않아요.</small><form><input type="email" required maxlength="254" placeholder="가족의 Google 이메일" aria-label="가족 이메일"><button class="wide soft">가족 계정 허용</button></form><div></div><button class="wide pill" id="shareTable">밥상 주소 복사</button>';
  const form=section.querySelector('form');
  const list=section.querySelector('div');
  section.querySelector('#shareTable').onclick=async()=>{
    try{await navigator.clipboard.writeText(location.origin);toast('주소를 복사했어요')}catch{prompt('이 주소를 공유하세요',location.origin)}
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    const email=form.querySelector('input').value.trim().toLowerCase();
    if(email.includes('/')||email===account.email.toLowerCase())return toast('다른 가족의 이메일을 확인해 주세요');
    if(!confirm(email+' 계정에 가족 기록 조회와 수정 권한을 줄까요?'))return;
    try{await setDoc(doc(db,'members',email),{active:true});await showMembers(section)}catch{toast('이메일을 확인하고 다시 시도해 주세요')}
  };
  try{
    const docs=await getDocs(collection(db,'members'));
    docs.forEach(s=>{
      const row=document.createElement('div');row.className='bar';
      const button=document.createElement('button');button.className='mini';button.textContent='허용 취소';
      button.onclick=async()=>{
        if(!confirm(s.id+' 계정의 접근을 중지할까요?'))return;
        try{await deleteDoc(s.ref);await showMembers(section)}catch{toast('변경을 저장하지 못했어요')}
      };
      row.append(s.id,button);list.append(row);
    });
  } catch {list.textContent='가족 목록을 불러올 수 없어요.'}
}
onAuthStateChanged(auth, async user=>{
  unsubscribe?.();
  if(account && account.uid!==user?.uid){location.reload();return}
  account=user;
  if(!user){lock('밥상 주인과 주인이 허용한 가족만 기록을 볼 수 있어요.',null);return}
  lock('가족 접근 권한을 확인하고 있어요.',user);
  try{
    remote=decode(await getDocFromServer(planRef));
    try{await getDocFromServer(doc(db,'members',user.email.toLowerCase()));owner=true}catch{owner=false}
    if(auth.currentUser?.uid!==user.uid)return;
    profileButton.hidden=false;menu.hidden=false;
    await sync();
    unsubscribe=onSnapshot(planRef,snapshot=>{
      if(snapshot.metadata.hasPendingWrites)return;
      try{
        const next=decode(snapshot);
        if(next.rev>=remote.rev){remote=next;pending=true;deliver()}
      }catch{toast('가족 기록 형식을 확인해 주세요')}
    },()=>lock('접근 권한을 확인할 수 없습니다. 계정을 다시 선택해 주세요.',user));
  }catch(e){
    lock(e.code==='permission-denied'?'허용되지 않은 계정이에요. 밥상 주인에게 이 Google 계정을 추가해 달라고 요청하세요.':'기록을 불러올 수 없어요. 인터넷 연결을 확인하고 새로고침해 주세요.',user)
  }
});
setInterval(deliver,1500);
