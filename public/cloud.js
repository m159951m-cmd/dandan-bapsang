// Browser-only preview until a deployment has its own storage adapter.
const storageKey = 'dandan-browser-preview';
window.familyStore = {
  read: async () => JSON.parse(localStorage.getItem(storageKey) || '{}'),
  async write(rev, state) {
    const before = await this.read();
    if ((before.rev || 0) !== rev) return {status:409,ok:false};
    localStorage.setItem(storageKey, JSON.stringify({rev:rev+1,state}));
    return {status:200,ok:true};
  },
  controls(area) {area.textContent='미리보기 기록은 현재 브라우저에만 저장됩니다.'}
};
const notice = document.createElement('p');
notice.className = 'note';
notice.textContent = '미리보기 · 이 브라우저에만 저장됩니다.';
app.before(notice);
sync();

