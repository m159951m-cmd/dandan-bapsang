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
    if(owner) {
      const settings=document.createElement('button');
      settings.textContent='쿠팡 API 연결 관리';
      settings.className='wide solid';
      settings.onclick=configureMarket;
      el.prepend(settings);
      showMembers(section);
    }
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
    if(ready && owner && location.hash==="#coupang"){history.replaceState(null,"",location.pathname);go(3);configureMarket()}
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

// Only the authenticated owner can manage partner credentials.
// Never persist credentials or search responses in the family backup.
const gateway='https://dandan-market-9it6ektq.energeticzebu7.chatgpt.site/market';
const errors={
  access:'로그인 또는 가족 접근 권한을 확인한 뒤 다시 시도해 주세요.',
  format:'Access Key와 Secret Key의 공백과 누락을 확인하세요.',
  denied:'쿠팡에서 인증을 거절했어요. 파트너스 키와 상품 검색 권한을 확인하세요.',
  provider:'쿠팡 검색이 승인되지 않았어요. 상품 검색 API 사용 가능 여부를 확인하세요.',
  quota:'조회 한도에 도달했어요. 잠시 후 다시 시도해 주세요.',
  invalid:'검색어 또는 입력값을 확인해 주세요.',
  unavailable:'서버 연결이 원활하지 않아요. 잠시 후 다시 시도해 주세요.'
};
async function market(action,params={}){
  if(!auth.currentUser)throw Error(errors.access);
  let response;
  try {
    const token=await auth.currentUser.getIdToken();
    response=await fetch(gateway,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action,token,...params}),credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(25000)});
    response=await response.json();
  }catch{throw Error(errors.unavailable)}
  if(response.error)throw Error(errors[response.error]||errors.unavailable);
  if(typeof response.configured!=='boolean')throw Error(errors.unavailable);
  return response;
}
async function configureMarket(){
  if(!owner)return;
  modal('쿠팡 파트너스 연결','<p class="note">연결 상태 확인 중…</p>');
  const pendingBox=box.querySelector('.note');
  try{
    const {configured}=await market('status');
    if(!pendingBox.isConnected||!box.open)return;
    modal('쿠팡 파트너스 연결',`
      <div class=note>${configured?'연결됨 · 새 키가 확인되면 기존 키를 교체합니다.':'아직 연결되지 않았어요.'}<br>달걀 검색으로 키를 확인한 뒤 전용 서버에 암호화해 저장해요. 가족은 검색만 할 수 있어요.</div>
      <form id=partnerKeys autocomplete=off>
        <label>Access Key<input autocomplete=off required type=password spellcheck=false autocapitalize=none maxlength=256 placeholder="Access Key 붙여넣기"></label>
        <label>Secret Key<input autocomplete=off required type=password spellcheck=false autocapitalize=none maxlength=256 placeholder="Secret Key 붙여넣기"></label>
        <button class="solid wide">확인 후 ${configured?'교체':'연결'}</button>
      </form>
      ${configured?'<button class="pill wide" id=disconnectPartner>연결 해제 및 키 삭제</button>':''}
      <p role=status class=note id=partnerMessage>파트너스 API 키를 사용하세요. 키는 다시 표시되지 않아요.</p>`);
    const form=document.getElementById('partnerKeys'),status=document.getElementById('partnerMessage');
    const clear=()=>form.reset();
    box.addEventListener('close',clear,{once:true});
    const update=async(remove)=>{
      const inputs=form.querySelectorAll('input');
      const data=remove?{}:{access:inputs[0].value.trim(),secret:inputs[1].value.trim()};
      clear();
      const buttons=box.querySelectorAll('button:not(.close)');
      buttons.forEach(b=>b.disabled=true);
      status.textContent=remove?'연결을 해제하고 있어요…':'쿠팡에서 상품 검색 권한을 확인하고 있어요…';
      try{
        const result=await market(remove?'remove':'register',data);
        if(!status.isConnected||!box.open)return;
        modal(result.configured?'쿠팡 연결 완료':'키 삭제 완료',result.configured?'<p class=note>쿠팡 상품 검색을 확인했어요. 장보기에서 재료별 상품과 가격을 확인해 보세요.</p><button class="solid wide" id=goShopping>장보기 열기</button>':'<p class=note>저장된 두 키를 삭제했어요.</p>');
        if(result.configured)document.getElementById('goShopping').onclick=()=>{box.close();go(2)};
      }catch(e){status.textContent=e.message;buttons.forEach(b=>b.disabled=false)}
    };
    form.onsubmit=e=>{e.preventDefault();update(false)};
    const off=document.getElementById('disconnectPartner');
    if(off)off.onclick=()=>{if(confirm('모든 가족의 쿠팡 상품 조회를 중지하고 저장한 키를 삭제할까요?'))update(true)};
  }catch(e){pendingBox.textContent=e.message}
}
window.lookupMarket=async i=>{
  const term=namesForShop[i],label=basket[i],weekId=week();
  modal(label,'<p class=note id=marketResult role=status>쿠팡에서 상품을 찾고 있어요…</p>');
  const area=document.getElementById('marketResult');
  try{
    const data=await market('search',{keyword:term});
    if(!area.isConnected||!box.open)return;
    if(!data.configured){
      area.textContent=owner?'먼저 파트너스 API 키를 연결해 주세요.':'밥상 주인이 쿠팡 파트너스를 연결하면 조회할 수 있어요.';
      if(owner){const btn=document.createElement('button');btn.className='solid wide';btn.textContent='쿠팡 연결하기';btn.onclick=configureMarket;area.after(btn)}
      return;
    }
    const items=data.items.filter(p=>safeProduct(p.url)&&Number.isFinite(p.price)&&p.price>0);
    area.textContent=items.length?'쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.\n상품 한 개의 표시 가격입니다. 옵션·할인·배송비는 쿠팡에서 확인하세요.':'조회된 상품이 없어요. 쿠팡 검색에서 직접 확인해 주세요.';
    for(const p of items){
      const row=document.createElement('section');row.className='list';
      const a=document.createElement('a');a.textContent=p.title;a.href=safeProduct(p.url);a.target='_blank';a.rel='noopener noreferrer sponsored';
      const amount=document.createElement('h3');amount.textContent=p.price.toLocaleString('ko-KR')+'원';
      const button=document.createElement('button');button.textContent='구매 금액에 반영';button.className='soft wide';
      button.onclick=()=>{if(week()!==weekId||basket[i]!==label){box.close();return}price(i);document.querySelector('#cost input').value=p.price};
      row.append(a,amount);
      // Only estimate unambiguous single-size products; skip mixed units and bundles.
      const sizes=[...p.title.matchAll(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l)(?![a-z])/gi)];
      if(sizes.length===1 && !/\d,\d\d\d\s*(kg|g|ml|l)|[x×*+]\s*\d|\d\s*(팩|개|봉|병|통|입|세트|묶음|박스)/i.test(p.title)){
        const unit=sizes[0][2].toLowerCase();
        const size=Number(sizes[0][1])*(unit==='kg'||unit==='l'?1000:1);
        if(size>0){
          const note=document.createElement('small');
          note.textContent='상품명 기준 100'+(unit.endsWith('l')?'ml':'g')+'당 약 '+Math.round(p.price*100/size).toLocaleString('ko-KR')+'원';
          row.append(note);
        }
      }
      row.append(button);box.append(row);
    }
  }catch(e){area.textContent=e.message}
}
