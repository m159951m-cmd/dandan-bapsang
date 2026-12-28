const seed = starterRecipes.map(([name, time, ing, steps, tip], i) => {
  return { id: "r" + i, name, time, ing, steps, tip, type: i % 3 };
});
const $ = (id) => document.getElementById(id),
  app = $("app"),
  box = $("box"),
  esc = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;"),
  local = location.protocol === "file:",
  key = "dandan-bapsang-v1",
  days = "월화수목금토일",
  types = ["아침", "점심", "저녁"],
  arr = (n) => Array.from({ length: n }, (_, i) => i);
let state = {
    names: ["어른 1", "어른 2", "24개월", "36개월"],
    r: {},
    p: {},
    v: {},
    avoid: "",
  },
  rev = 0,
  person = 0,
  tab = 0,
  day = (new Date().getDay() + 6) % 7,
  offset = 0,
  ready = false,
  busy = false,
  timer,
  query = "",
  sort = 0;
try {
  person = Number(localStorage.getItem(key + "me")) || 0;
} catch {}
const date = (i) => {
    let d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7 + i);
    return d;
  },
  stamp = (i) => date(i).toLocaleDateString("sv-SE"),
  week = () => stamp(0),
  short = (i) => date(i).getMonth() + 1 + "월 " + date(i).getDate() + "일";
const recipes = () =>
    Object.values({
      ...Object.fromEntries(seed.map((x) => [x.id, x])),
      ...state.r,
    }),
  get = (id) => state.r[id] || seed.find((x) => x.id === id),
  votes = (id) => state.v[id] || [0, 0, 0, 0],
  avg = (id) =>
    votes(id).reduce((a, b) => a + b, 0) /
    (votes(id).filter(Boolean).length || 1),
  blocked = (r) =>
    state.avoid
      .split(/[,\n]/)
      .some((s) => s.trim() && (r.name + r.ing).includes(s.trim())),
  plan = () => state.p[week()] || seed.slice(0, 21).map((x) => x.id);
function toast(t) {
  clearTimeout(timer);
  $("msg").textContent = t;
  timer = setTimeout(() => ($("msg").textContent = ""), 2900);
}
function modal(title, html) {
  box.innerHTML =
    "<div class=bar><h2>" +
    esc(title) +
    '</h2><button class=close aria-label="닫기" onclick="box.close()">×</button></div>' +
    html;
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}
async function sync() {
  if (busy || box.open) return;
  try {
    let data = local
      ? JSON.parse(localStorage.getItem(key) || "{}")
      : await window.familyStore.read();
    if (busy || box.open) return;
    if (!ready || data.rev > rev) {
      if (data.state) {
        if (!valid(data.state)) throw Error();
        state = data.state;
      }
      rev = data.rev || 0;
      ready = true;
      render();
    }
  } catch {
    if (!ready)
      app.innerHTML =
        '<p>식단을 열 수 없어요. 로그인과 인터넷 연결을 확인해 주세요.</p><button class=soft onclick="sync()">다시 시도</button>';
    else toast("연결을 확인해 주세요");
  }
}
async function save(change, done) {
  if (busy || !ready) return;
  busy = true;
  let next = structuredClone(state);
  change(next);
  try {
    let data = { rev: rev + 1, state: next };
    if (local) localStorage.setItem(key, JSON.stringify(data));
    else {
      let r = await window.familyStore.write(rev, next);
      if (r.status === 409) {
        box.close();
        busy = false;
        await sync();
        alert(
          "다른 가족이 먼저 변경해서 새 식단을 불러왔어요. 다시 입력해 주세요.",
        );
        return;
      }
      if (!r.ok) throw Error();
    }
    state = next;
    rev++;
    box.close();
    render();
    if (done) done();
    else toast("저장했어요");
  } catch {
    alert(
      "저장하지 못했어요. 연결이나 저장 공간을 확인하고 다시 시도해 주세요.",
    );
  } finally {
    busy = false;
  }
}
function picture(index) {
  return `<span aria-hidden="true" class="art" style="background-position:${index%4*100/3}% ${Math.floor(index/4)*100/3}%"></span>`;
}
function dish(r){
  const icons=[2,3,4,15,7,8,6,3,11,2,9,3,5,15,11,6,10,14,12,13,9,6,14,4];
  if(!state.r[r.id] && r.id.startsWith("r"))return picture(icons[Number(r.id.slice(1))]??1);
  const map=[[/팬케이크/,12],[/파스타/,7],[/국수|면/,10],[/수프|스프|단호박/,6],[/연어|생선/,8],[/국|탕/,4],[/오트|바나나/,2],[/죽/,15],[/볶음밥/,9],[/두부/,11],[/달걀|계란/,5],[/소고기/,14],[/덮밥|닭/,3]];
  return picture(map.find(([match])=>match.test(r.name))?.[1]??1)
}
const chevron='<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="m7 4 6 6-6 6" stroke="#788394" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
const icons=[
  '<path d="M2 10Q2 9 3 8L10 2.5Q12 1 14 2.5L21 8Q22 9 22 10V19Q22 22 19 22H15V16H9V22H5Q2 22 2 19Z"/>',
  '<path d="M5 15a6 6 0 0 1 1-11 7 7 0 0 1 12 0 6 6 0 0 1 1 11v3H5zM5 19.5h14v1Q19 23 17 23H7Q5 23 5 21Z"/>',
  '<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M1 3h3l3.5 13h12l2.5-9H6"/><circle cx="9" cy="20.5" r="1.8"/><circle cx="18" cy="20.5" r="1.8"/>',
  '<circle cx="8" cy="7" r="4.5"/><circle cx="18" cy="8" r="3.4"/><path d="M0 20c0-9 16-9 16 0q0 2-2 2H2q-2 0-2-2M15 14q9-2 9 6h-6q0-4-3-6"/>'
];
let weekly=false;
function go(t) {
  if (!ready) return;
  if(t===0){weekly=false;offset=0;day=(new Date().getDay()+6)%7}
  tab = t;
  render();
  scrollTo(0,0);
}
function render() {
  $("profile").hidden=false;
  $("profile").innerHTML = esc(state.names[person]) + ' <span aria-hidden="true">⌄</span>';
  $("nav").hidden=false;
  $("nav").innerHTML = ["홈","레시피","장보기","우리 가족"].map((n,i)=>
    `<button onclick="go(${i})" ${tab===i?'aria-current="page" class="on"':''}><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${icons[i]}</svg>${n}</button>`).join('');
  app.className=['dashboard','recipebook','shopping','family'][tab];
  [weekly?planner:home,book,shop,family][tab]();
}
function stars(id, p = person, detail = false) {
  return (
    "<div class=stars>" +
    arr(5)
      .map(
        (i) =>
          `<button aria-label="${esc(state.names[p])} ${i + 1}점" class="${votes(id)[p] > i ? "lit" : ""}" onclick="rate('${id}',${p},${i + 1},${detail})">★</button>`,
      )
      .join("") +
    "</div>"
  );
}
function rate(id, p, n, d) {
  save(
    (s) => {
      s.v[id] = votes(id).slice();
      s.v[id][p] = votes(id)[p] === n ? 0 : n;
    },
    d ? () => detail(id) : undefined,
  );
}
function card(r, k) {
  const id = r.id;
  return `<article class=card><button aria-label="${esc(r.name)} 열기" class=food  onclick="detail('${id}')">${dish(r)}</button><div class=grow><div class=bar><span class=tag>${types[r.type]}</span><small>${esc(r.time)}분 ${avg(id) ? " · ★ " + avg(id).toFixed(1) : ""}</small>${k != null ? '<button class=mini onclick="swap(' + k + ')">교체</button>' : ""}</div><button class=title onclick="detail('${id}')">${esc(r.name)}</button>${blocked(r) ? '<small style="color:#a23e21">제외 재료 확인</small>' : ""}${stars(id)}</div></article>`;
}
function month() {
  return `<div class=bar style="margin-top:14px"><button class=soft onclick="offset--;render()">이전 주</button><button onclick="offset=0;day=(new Date().getDay()+6)%7;render()">${short(0)} – ${short(6)}</button><button class=soft onclick="offset++;render()">다음 주</button></div>`;
}
function openWeek(){
  weekly=true;tab=0;render();scrollTo(0,0);
}
function home(){
  const {total,priced}=shoppingData();
  const today=!offset&&day===(new Date().getDay()+6)%7;
  const range=offset===0?'이번 주':offset===1?'다음 주':offset===-1?'지난주':short(0)+' 주간';
  const rows=plan().slice(day*3,day*3+3).map((id,t)=>{
    const r=get(id);
    return `<div class="meal">
      <button class="openDish" onclick="detail('${id}')">${dish(r)}<span class="mealText"><small>${types[t]}${avg(id)?' · ★ '+avg(id).toFixed(1):''}</small><strong>${esc(r.name)}</strong>${blocked(r)?'<small class="warn">제외 재료 확인</small>':''}</span></button>
      <button class="replace" aria-label="${types[t]} 교체" onclick="swap(${day*3+t})">교체</button>
    </div>`;
  }).join('');
  app.innerHTML=`<div class="homegrid"><section class="panel meals">
    <div class=bar><button class="sectionTitle" onclick="openWeek()">${today?'오늘의 식단':short(day)+' 식단'}${chevron}</button>
    <button class="weekday" onclick="openWeek()">${days[day]}요일</button></div>
    <div class=mealRows>${rows}</div>
    <button class="wide soft" onclick="openWeek()">${range} 식단 보기</button>
  </section>
  <section class="panel grocery">
    <div class=summary><div><button class="sectionTitle" onclick="go(2)">${range} 장보기${chevron}</button>
    <div class="amount">${total.toLocaleString("ko-KR")}원</div>
    <small>${priced?'예상 금액 · '+priced+'개 입력':'예상 금액 · 미입력'}</small></div>${picture(0)}</div>
    <button class="wide solid" onclick="go(2)">장보기 목록 보기</button>
  </section></div>`;
}
function planner() {
  app.innerHTML = `<div class=bar><h1>주간 식단</h1><button class=solid onclick="suggest()">일주일 추천받기</button></div>${month()}<div class=week>${arr(
    7,
  )
    .map(
      (i) =>
        `<button class="${day === i ? "active" : !offset && i === (new Date().getDay() + 6) % 7 ? "today" : ""}" onclick="day=${i};planner()"><span>${days[i]}</span><b>${date(i).getDate()}</b></button>`,
    )
    .join(
      "",
    )}</div><div class=bar><h2>${days[day]}요일 밥상</h2><button class=mini onclick="overview()">한 주 전체 보기</button></div>${plan()
    .slice(day * 3, day * 3 + 3)
    .map((id, i) => card(get(id), day * 3 + i))
    .join(
      "",
    )}<small>별을 눌러 ${esc(state.names[person])}의 평가를 남겨요. 같은 점수를 다시 누르면 취소돼요.</small><button class="wide soft" onclick="edit()">＋ 새 레시피 등록</button>`;
}
function overview() {
  modal(
    "일주일 식단",
    arr(7)
      .map(
        (i) =>
          `<button class=list onclick="day=${i};box.close();openWeek()"><b>${short(i)} (${days[i]})</b><br><small>${plan()
            .slice(i * 3, i * 3 + 3)
            .map((id) => esc(get(id).name))
            .join(" · ")}</small></button>`,
      )
      .join(""),
  );
}
function rank(t) {
  let previous = state.p[stamp(-7)] || [],
    pool = recipes().filter((r) => r.type === t && !blocked(r));
  return pool
    .map((r) => [
      r,
      (avg(r.id) || 3.2) +
        Math.random() * 1.4 -
        (previous.includes(r.id) ? 0.45 : 0),
    ])
    .sort((a, b) => b[1] - a[1])
    .map((a) => a[0]);
}
function swap(k) {
  let candidates = rank(k % 3);
  modal(
    types[k % 3] + " 메뉴 교체",
    candidates
      .filter((r) => r.id !== plan()[k])
      .map(
        (r) =>
          `<button class=list onclick="replaceMeal(${k},'${r.id}')">${esc(r.name)}<br><small>${r.time}분 · ${avg(r.id) ? "가족 ★ " + avg(r.id).toFixed(1) : "아직 평가 없음"}${plan().includes(r.id) ? " · 이번 주 포함" : ""}</small></button>`,
      )
      .join("") +
      '<button class="wide soft" onclick="edit(null,' +
      (k % 3) +
      ')">＋ 레시피 추가</button>',
  );
}
function replaceMeal(k, id) {
  save((s) => {
    let list = plan().slice();
    list[k] = id;
    s.p[week()] = list;
  });
}
let proposal;
function suggest() {
  let groups = arr(3).map((t) =>
    rank(t).filter((r) => !avg(r.id) || avg(r.id) >= 2.5),
  );
  if (groups.some((g) => !g.length))
    return modal(
      "추천할 메뉴가 부족해요",
      "제외 재료나 별점을 확인하고 레시피를 추가해 주세요.",
    );
  proposal = arr(21).map(
    (k) => groups[k % 3][Math.floor(k / 3) % groups[k % 3].length].id,
  );
  modal(
    "새 식단 미리보기",
    "<p class=note>" +
      short(0) +
      "부터 7일간 적용해요. 가족 평균이 높은 메뉴를 우선하고 2.5점 미만은 뺐어요. 메뉴가 부족하면 반복돼요.</p>" +
      arr(7)
        .map(
          (i) =>
            "<div class=list><b>" +
            days[i] +
            "요일</b><br>" +
            proposal
              .slice(i * 3, i * 3 + 3)
              .map((id) => esc(get(id).name))
              .join(" · ") +
            "</div>",
        )
        .join("") +
      '<button class="wide soft" onclick="suggest()">다시 추천</button><button class="wide solid" onclick="save(s=>s.p[week()]=proposal)">이 주 식단 바꾸기</button>',
  );
}
function book() {
  app.innerHTML = `<div class=bar><h1>가족 레시피</h1><button class=solid onclick="edit()">＋ 등록</button></div><input style="margin-top:18px" type=search placeholder="요리 이름이나 재료 검색" value="${esc(query)}" oninput="query=this.value;results()"><div class=tools>${["전체", "별점순", "직접 등록"].map((x, i) => '<button class="pill ' + (sort === i ? "active" : "") + '" onclick="sort=' + i + ';book()">' + x + "</button>").join("")}</div><div class=grid id=results></div>`;
  results();
}
function results() {
  let list = recipes().filter(
    (r) =>
      (r.name + r.ing).includes(query.trim()) &&
      (sort !== 2 || r.id.startsWith("u")),
  );
  if (sort === 1) list.sort((a, b) => avg(b.id) - avg(a.id));
  $("results").innerHTML =
    list.map((r) => card(r)).join("") || "등록된 메뉴가 없어요.";
}
function detail(id) {
  let r = get(id);
  modal(
    r.name,
    `<div class="dishTop">${dish(r)}<div><small>${types[r.type]} · ${r.time}분 · 가족 4인 기준</small><br><b>${esc(state.names[person])}의 별점</b>${stars(id,person,true)}</div></div><h3>재료</h3><p class=pre>${esc(r.ing).replaceAll(",", " · ")}</p><h3>만드는 법</h3><ol>${r.steps
      .split(/\n|(?<=\.) +/)
      .filter(Boolean)
      .map((s) => "<li>" + esc(s) + "</li>")
      .join(
        "",
      )}</ol><div class=note><b>아이들과 함께 먹을 때</b><br>${esc(r.tip)} 아이 몫은 간하기 전에 덜고, 씹는 능력에 맞춰 부드럽고 작게 준비하세요. 알레르기 재료를 확인하세요.</div><button class="wide solid" onclick="replaceMeal(${day * 3 + r.type},'${id}')">${short(day)} ${types[r.type]}에 넣기</button><h3>가족 별점 ${avg(id) ? "· " + avg(id).toFixed(1) : ""}</h3>${state.names.map((n, p) => "<div class=bar><b>" + esc(n) + '</b><div style="width:62%">' + stars(id, p, true) + "</div></div>").join("")}<button class="wide soft" onclick="edit('${id}')">레시피 수정</button>`,
  );
}
function edit(id, t = 0) {
  let r = get(id) || { type: t, time: 20 };
  modal(
    id ? "레시피 수정" : "새 레시피",
    `<form id=editor><label>요리 이름<input required name=name maxlength=60 value="${esc(r.name)}"></label><div class=grid><label>끼니<select name=type ${id ? "disabled" : ""}>${types.map((x, i) => "<option " + (r.type === i ? "selected" : "") + " value=" + i + ">" + x + "</option>").join("")}</select></label><label>조리 시간(분)<input name=time type=number min=1 max=1440 required value="${r.time}"></label></div><label>4인 재료와 양<textarea name=ing required maxlength=2500 placeholder="밥 500g, 달걀 3개, 당근 50g">${esc(r.ing)}</textarea></label><label>조리 순서<textarea name=steps required maxlength=6000 placeholder="한 줄에 한 단계씩 적어 주세요">${esc(r.steps)}</textarea></label><label>아이용 팁과 메모<input name=tip maxlength=500 value="${esc(r.tip)}"></label><button class="solid wide">저장하기</button></form>`,
  );
  $("editor").onsubmit = (e) => {
    e.preventDefault();
    let a = Object.fromEntries(new FormData(e.target));
    if (!a.name.trim() || !a.ing.trim() || !a.steps.trim())
      return alert("이름, 재료, 조리 순서를 입력해 주세요.");
    a.type = id ? r.type : +a.type;
    a.id = id || "u" + crypto.randomUUID();
    save(
      (s) => (s.r[a.id] = a),
      () => detail(a.id),
    );
  };
}
let namesForShop = [],
  basket = [];
function shoppingData() {
  let list = new Map();
  for (let id of plan())
    for (let part of get(id).ing.split(/[,\n]/)) {
      let s = part.trim();
      if (!s) continue;
      let m = s.match(
        /^(.+?)\s+(\d+(?:\.\d+)?)\s*(g|ml|개|큰술|작은술|장|컵)$/i,
      );
      if (m) {
        let key = m[1] + " " + m[3];
        let item = list.get(key) || { n: m[1], v: 0, u: m[3] };
        item.v += +m[2];
        list.set(key, item);
      } else {
        let item = list.get(s) || { n: s, v: 0, u: "회" };
        item.v++;
        list.set(s, item);
      }
    }
  namesForShop = [...list.values()].map((x) => x.n);
  basket = [...list.values()].map(
    (x) => x.n + " " + Number(x.v.toFixed(2)) + x.u,
  );
  let total = basket.reduce(
    (v, l) => v + (Number(state.prices?.[week()]?.[l]) || 0),
    0,
  );
  const priced = basket.filter(l=>state.prices?.[week()]?.[l]!=null).length;
  return {total,list,priced,count:basket.length};
}
function shop() {
  const {list,total}=shoppingData();
  app.innerHTML =
    "<h1>장보기</h1>" +
    month() +
    "<p class=note>7일치 재료예요. 이름과 단위가 같은 양은 합쳤어요. 상품·가격 조회를 누르면 해당 재료명으로 쿠팡을 검색해요. 장바구니 담기와 결제는 쿠팡에서 진행해요. 체크 표시는 가족끼리 공유하는 구매 기록이에요.</p><h2>입력한 금액 " +
    total.toLocaleString("ko-KR") +
    "원</h2>" +
    [...list.values()]
      .map((x, i) => {
        let label = x.n + " " + Number(x.v.toFixed(2)) + x.u;
        let url = safeProduct(state.links?.["item:" + x.n]);
        return `<div class=list><label><input style="width:20px;height:20px;vertical-align:middle;margin:6px 12px" type=checkbox ${state.check?.[week()]?.includes(label) ? "checked" : ""} onchange="check(this)">${esc(label)}</label>${local ? "" : '<button class="wide solid" onclick="lookupMarket('+i+')">쿠팡 상품·가격 조회</button>'}<div class=bar><a style="font-size:14px" target=_blank rel="noopener noreferrer" href="https://www.coupang.com/np/search?q=${encodeURIComponent(x.n)}">쿠팡 검색</a><button class=mini onclick="product(${i})">${url ? "링크 변경" : "상품 연결"}</button><button class=soft onclick="price(${i})">${state.prices?.[week()]?.[label] != null ? Number(state.prices[week()][label]).toLocaleString() + "원" : "금액 입력"}</button></div>${url ? '<a style="display:block;text-align:center;text-decoration:none" class="solid wide" target=_blank rel="noopener noreferrer" href="' + esc(url) + '">저장한 쿠팡 상품 열기</a>' : ""}</div>`;
      })
      .join("");
}
function safeProduct(raw) {
  try {
    let u = new URL(raw);
    return u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      [
        "www.coupang.com",
        "coupang.com",
        "m.coupang.com",
        "link.coupang.com",
      ].includes(u.hostname)
      ? u.href
      : "";
  } catch {
    return "";
  }
}
function product(i) {
  let key = "item:" + namesForShop[i],
    url = safeProduct(state.links?.[key]);
  modal(
    basket[i],
    `<p class=note>쿠팡에서 상품의 공유 링크를 복사해 여기에 붙여 넣으세요. 같은 재료를 살 때 가족 모두 다시 열 수 있어요.</p><form id=productForm><label>쿠팡 상품 링크<input maxlength=2048 placeholder="https://link.coupang.com/…" value="${esc(url)}"></label><button class="wide solid">상품 링크 저장</button></form>${url ? '<button class="wide pill" id=unlink>저장한 링크 삭제</button>' : ""}<div id=matches></div>`,
  );
  $("productForm").onsubmit = (e) => {
    e.preventDefault();
    let raw = e.target
        .querySelector("input")
        .value.trim()
        .match(/https:\/\/[^\s]+/i)?.[0],
      link = safeProduct(raw);
    if (!link) return alert("쿠팡 상품의 https 링크를 확인해 주세요.");
    save((s) => {
      s.links ??= {};
      s.links[key] = link;
    });
  };
  if (url) $("unlink").onclick = () => save((s) => delete s.links[key]);
}
function price(i) {
  let l = basket[i];
  modal(
    l,
    '<form id=cost><label>구매할 전체 금액 (원)<input type=number min=0 max=99999999 inputmode=numeric value="' +
      esc(state.prices?.[week()]?.[l]) +
      '"></label><button class="solid wide">저장</button></form>',
  );
  $("cost").onsubmit = (e) => {
    e.preventDefault();
    let v = e.target.querySelector("input").value;
    save((s) => {
      s.prices ??= {};
      s.prices[week()] ??= {};
      if (v) s.prices[week()][l] = +v;
      else delete s.prices[week()][l];
    });
  };
}
function check(el) {
  let label = el.parentNode.textContent.trim();
  save((s) => {
    s.check ??= {};
    let l = new Set(s.check[week()] || []);
    el.checked ? l.add(label) : l.delete(label);
    s.check[week()] = [...l];
  });
}
function members() {
  if (!ready) return;
  modal(
    "누구의 별점을 남길까요?",
    state.names
      .map(
        (n, i) =>
          `<button class="wide ${person === i ? "solid" : "soft"}" onclick="choose(${i})">${esc(n)}</button>`,
      )
      .join("") +
      '<button class="wide pill" onclick="box.close();go(3)">가족 설정</button>',
  );
}
function choose(i) {
  person = i;
  try {
    localStorage.setItem(key + "me", i);
  } catch {}
  box.close();
  render();
}
function family() {
  app.innerHTML = `<h1>우리 가족</h1><div class=note>${local ? "파일 버전은 이 브라우저에만 저장돼요. 가족 공유는 사이트에서 사용하세요." : "이 밥상에 참여한 가족과 식단·레시피·별점을 공유해요. 각 기기에서 오른쪽 위 이름을 눌러 평가할 사람을 선택하세요. 누구든 아이의 별점을 대신 입력할 수 있어요."}</div><form id=settings><h3>가족 이름</h3><div class=grid>${state.names.map((n, i) => "<label>" + ["어른 1", "어른 2", "24개월", "36개월"][i] + '<input name=n required maxlength=10 value="' + esc(n) + '"></label>').join("")}</div><label>추천에서 제외할 재료<input name=avoid maxlength=300 value="${esc(state.avoid)}" placeholder="예) 우유, 달걀, 연어"></label><small>입력한 단어가 이름이나 재료에 있는 메뉴만 걸러요. 기존 식단은 그대로 유지됩니다. 알레르기는 제품 성분과 대체 명칭도 직접 확인하세요.</small><button class="solid wide">설정 저장</button></form><h3>아이와 함께 먹을 때</h3><p>분량은 가족 전체의 조리 예시예요. 아이의 식욕과 발달에 따라 덜어 주세요. 고기와 달걀은 완전히 익히고 뼈와 가시는 제거하세요. 단단한 재료는 익혀 으깨고, 아이가 앉아 먹는 동안 곁에서 지켜봐 주세요.</p><a href="https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/choking-hazards.html" target="_blank" rel=noopener>CDC 질식 예방 안내</a><div id="access"></div><h3>기록 보관</h3><button class="soft wide" onclick="backup()">전체 기록 내려받기</button><button class="pill wide" onclick="$('importer').click()">백업 불러오기</button><input hidden id=importer type=file accept=".json" onchange="restore(this)">`;
  if (!local) window.familyStore.controls($("access"));
  $("settings").onsubmit = (e) => {
    e.preventDefault();
    let f = new FormData(e.target);
    save((s) => {
      s.names = f.getAll("n").map((x, i) => x.trim() || s.names[i]);
      s.avoid = f.get("avoid");
    });
  };
}
function backup() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(state)], { type: "application/json" }),
  );
  a.download = "단단이밥상-" + week() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function valid(s) {
  if (!s || typeof s !== "object") return false;
  let ok = (id) =>
    typeof id === "string" &&
    /^r([0-9]|1[0-9]|2[0-3])$|^u[a-f0-9-]{36}$/.test(id);
  return (
    typeof s.avoid === "string" &&
    Array.isArray(s.names) &&
    s.names.length === 4 &&
    s.names.every((n) => typeof n === "string") &&
    Object.entries(s.r).every(
      ([id, r]) =>
        ok(id) &&
        r.id === id &&
        [0, 1, 2].includes(r.type) &&
        /^\d{1,4}$/.test(r.time) &&
        [r.name, r.ing, r.steps, r.tip].every((x) => typeof x === "string"),
    ) &&
    Object.values(s.p).every(
      (p) =>
        Array.isArray(p) &&
        p.length === 21 &&
        p.every((id) => ok(id) && (s.r[id] || seed.find((r) => r.id === id))),
    ) &&
    Object.values(s.v).every(
      (v) =>
        Array.isArray(v) &&
        v.length === 4 &&
        v.every((x) => Number.isInteger(x) && x >= 0 && x <= 5),
    ) &&
    Object.values(s.check || {}).every(Array.isArray)
  );
}
async function restore(input) {
  if (!input.files.length) return;
  try {
    let s = JSON.parse(await input.files[0].text());
    if (!valid(s)) throw Error();
    if (confirm("가족 전체의 현재 기록을 이 백업으로 교체할까요?"))
      save((a) => {
        for (let k of [
          "names",
          "avoid",
          "p",
          "v",
          "r",
          "check",
          "prices",
          "links",
        ])
          a[k] = s[k];
      });
  } catch {
    alert("단단이밥상 백업 파일을 확인해 주세요.");
  }
  input.value = "";
}
if (local) sync();
else window.dispatchEvent(new Event("meal-ready"));
