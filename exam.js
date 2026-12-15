// 模擬考計時、計分；作答只存在這台瀏覽器。術語表搜尋也在這裡。
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const box = $('#termSearch');
  if (box) box.addEventListener('input', () => {
    const k = box.value.trim().toLowerCase(); let n = 0;
    $$('.term').forEach(t => { t.hidden = !!k && !t.dataset.k.includes(k); n += !t.hidden; });
    $('#termCount').textContent = n ? `${n} 個術語` : '沒有符合的術語，換個字試試。';
  });
  const exam = $('[data-exam]'); if (!exam) return;
  const KEY = 'istqb-exam-' + exam.dataset.exam, qs = $$('.eq'), clock = $('#clock');
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  st.a = st.a || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
  const picked = q => $$('input:checked', q).map(i => +i.value);
  const count = () => { $('#answered').textContent = `已答 ${qs.filter(q => picked(q).length === q.dataset.correct.split(',').length).length}／40`; };
  qs.forEach((q, i) => (st.a[i] || []).forEach(v => { const x = $(`input[value="${v}"]`, q); if (x) x.checked = true; }));
  exam.addEventListener('change', e => {
    const q = e.target.closest('.eq'), max = q.dataset.correct.split(',').length;
    if (max > 1 && picked(q).length > max) { e.target.checked = false; $('.verdict', q).textContent = `這題只能選 ${max} 項，先取消一個。`; return; }
    if (max > 1 && !st.done) $('.verdict', q).textContent = '';
    st.a[qs.indexOf(q)] = picked(q); save(); count();
  });
  const grade = scroll => {
    const ch = {}; let ok = 0;
    qs.forEach(q => {
      const want = q.dataset.correct, right = picked(q).join(',') === want, c = q.dataset.ch;
      ch[c] = ch[c] || [0, 0]; ch[c][1]++; if (right) { ok++; ch[c][0]++; }
      q.classList.toggle('is-right', right); q.classList.toggle('is-wrong', !right);
      $('.verdict', q).textContent = right ? '答對了' : picked(q).length ? '答錯了' : '沒有作答'; $('details', q).open = !right;
      $$('input', q).forEach(i => i.disabled = true);
    });
    const r = $('#result'); r.hidden = false;
    $('#score').textContent = `${ok}／40，${ok >= 26 ? '達到及格標準（26 題）' : `還差 ${26 - ok} 題及格`}`;
    $('#byChapter').innerHTML = Object.entries(ch).map(([c, [a, b]]) => `<tr><td>第 ${c} 章</td><td>${a}／${b}</td></tr>`).join('');
    $('#submit').hidden = $('#start').hidden = true; if (scroll) r.scrollIntoView({ block: 'center' });
  };
  let timer;
  const tick = () => {
    const s = Math.max(0, Math.round((st.end - Date.now()) / 1000));
    clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (!s) finish();
  };
  const finish = () => { clearInterval(timer); st.done = true; save(); grade(true); };
  $('#start').onclick = () => { st.end = Date.now() + 36e5; save(); $('#start').hidden = true; tick(); timer = setInterval(tick, 1000); };
  $('#submit').onclick = () => {
    const left = qs.filter(q => !picked(q).length).length;
    if (!left || confirm(`還有 ${left} 題沒作答，要交卷嗎？`)) finish();
  };
  $('#retry').onclick = () => { if (confirm('清除這一回的作答，重新開始？')) { localStorage.removeItem(KEY); location.reload(); } };
  $('#onlyWrong').onclick = e => { e.target.textContent = document.body.classList.toggle('only-wrong') ? '顯示全部題目' : '只看答錯的題目'; };
  count();
  if (st.done) grade(false); else if (st.end) { $('#start').hidden = true; tick(); if (!st.done) timer = setInterval(tick, 1000); }
})();
