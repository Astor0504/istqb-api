// 模擬考計時、計分；作答只存在這台瀏覽器。術語表搜尋也在這裡。
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const box = $('#termSearch');
  if (box) {
    const terms = $$('.term');
    const show = hit => terms.reduce((n, t) => n + !(t.hidden = !hit(t)), 0);
    const search = () => {
      const k = box.value.trim().toLowerCase().replaceAll('回歸', '迴歸');
      let n = show(t => t.dataset.k.includes(k)), where = '';
      // 名稱都找不到，才往說明文字裡找
      if (!n) { n = show(t => t.textContent.toLowerCase().includes(k)); where = '說明裡提到的 '; }
      $('#termCount').textContent = n ? `${where}${n} 個術語` : `找不到「${box.value.trim()}」。試試中文全名或英文，例如：邊界值、boundary。`;
    };
    box.addEventListener('input', search);
    const q = new URLSearchParams(location.search).get('q');
    if (q) { box.value = q; search(); }
  }
  const exam = $('[data-exam]'); if (!exam) return;
  const KEY = 'istqb-exam-' + exam.dataset.exam, qs = $$('.eq'), clock = $('#clock');
  // 讀回上次的紀錄：格式不對的部分當作沒有，不能讓一筆壞紀錄害整回交不了卷
  const load = () => {
    let old; try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}
    const now = Date.now(), st = { a: {} };
    qs.forEach((q, i) => {
      const values = $$('input', q).map(x => x.value), kept = [old?.a?.[i]].flat(2).map(String).filter((v, k, all) => values.includes(v) && all.indexOf(v) === k);
      if (kept.length) st.a[i] = kept.slice(0, q.dataset.correct.split(',').length).map(Number);
    });
    if (old?.done === true) st.done = true;
    // 電腦時鐘被往回調時，剩餘時間會超過一小時：當作剩一小時，不要停掉計時
    if (Number.isFinite(old?.end) && old.end > 17e11 && old.end < now + 864e5) st.end = Math.min(old.end, now + 36e5);
    if (Array.isArray(old?.r)) st.r = old.r;
    return st;
  };
  const st = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
  const picked = q => $$('input:checked', q).map(i => +i.value);
  const isRight = q => picked(q).join(',') === q.dataset.correct;
  // st.r：重做錯題時，上次已答對、先收起來的題號（還原時再驗一次真的答對，不然會把答案亮出來）
  const todo = () => st.r ? qs.filter((q, i) => !st.r.includes(i)) : qs;
  const count = () => { $('#answered').textContent = `已答 ${todo().filter(q => picked(q).length === q.dataset.correct.split(',').length).length}／${todo().length}`; };
  qs.forEach((q, i) => (st.a[i] || []).forEach(v => { $(`input[value="${v}"]`, q).checked = true; }));
  st.r = st.r && !st.done ? st.r.filter(i => qs[i] && isRight(qs[i])) : undefined;
  const redoing = () => !!st.r && st.r.length > 0 && st.r.length < qs.length;
  exam.addEventListener('change', e => {
    const q = e.target.closest('.eq'), max = q.dataset.correct.split(',').length;
    if (max > 1 && picked(q).length > max) { e.target.checked = false; $('.verdict', q).textContent = `這題只能選 ${max} 項，先取消一個。`; return; }
    if (max > 1 && !st.done) $('.verdict', q).textContent = '';
    st.a[qs.indexOf(q)] = picked(q); save(); count();
  });
  const mark = q => {
    const right = isRight(q), want = q.dataset.correct.split(',');
    q.classList.toggle('is-right', right); q.classList.toggle('is-wrong', !right);
    $('.verdict', q).textContent = right ? '答對了' : picked(q).length ? '答錯了' : '沒有作答'; $('details', q).open = !right;
    $$('input', q).forEach(i => {
      const hit = want.includes(i.value), label = i.closest('label');
      label.classList.toggle('ok', hit); label.classList.toggle('no', i.checked && !hit); i.disabled = true;
    });
    return right;
  };
  const grade = () => {
    const ch = {}; let ok = 0;
    qs.forEach(q => {
      const c = q.dataset.ch;
      ch[c] = ch[c] || [0, 0, $('.eq-meta a', q)]; ch[c][1]++; if (mark(q)) { ok++; ch[c][0]++; }
    });
    $('#result').hidden = false;
    $('#score').textContent = `${ok}／40，${ok >= 26 ? '達到及格標準（26 題）' : `還差 ${26 - ok} 題及格`}`;
    $('#byChapter').innerHTML = Object.entries(ch).map(([c, [a, b, link]]) => `<tr><td>第 ${c} 章</td><td>${a}／${b}</td><td>${a < b && link ? `<a href="${link.getAttribute('href')}">複習第 ${c} 章</a>` : ''}</td></tr>`).join('');
    redo.textContent = `重做錯的 ${40 - ok} 題`; redo.hidden = $('#onlyWrong').hidden = ok === 40;
    $('.exam-bar').hidden = true;
  };
  // 只看錯題／重做錯題時，整章都答對的章節標題也一起收起來
  const onlyWrong = on => {
    document.body.classList.toggle('only-wrong', on);
    $('#onlyWrong').textContent = on ? '顯示全部題目' : '只看答錯的題目';
    $$('h2', exam).forEach(h => {
      let n = h.nextElementSibling, any = false;
      for (; n && n.matches('.eq'); n = n.nextElementSibling) any = any || !n.classList.contains('is-right');
      h.hidden = on && !any;
    });
  };
  // 重做到一半離開再回來，要看得出這是重做，也要能改做整份
  const note = document.createElement('div');
  note.className = 'redo-note'; note.hidden = true;
  note.innerHTML = '<span></span> <button class="btn" type="button">重新作答整份</button>';
  $('button', note).onclick = () => $('#retry').click();
  $('#result').after(note);
  const showRedoNote = () => { note.hidden = !redoing(); $('span', note).textContent = `正在重做上次沒答對的 ${todo().length} 題，答對的 ${qs.length - todo().length} 題先收起來。交卷後會算整份的分數。`; };
  // 重做錯題：只清掉答錯和沒作答的，答對的留著，再交卷就是新的總分
  const redo = document.createElement('button');
  redo.type = 'button'; redo.className = 'btn primary';
  redo.onclick = () => {
    const again = qs.filter(q => !isRight(q));
    again.forEach(q => {
      delete st.a[qs.indexOf(q)];
      q.classList.remove('is-wrong'); $('.verdict', q).textContent = ''; $('details', q).open = false;
      $$('input', q).forEach(i => { i.checked = i.disabled = false; i.closest('label').classList.remove('ok', 'no'); });
    });
    st.r = qs.flatMap((q, i) => again.includes(q) ? [] : [i]);
    delete st.done; delete st.end; save(); clearInterval(timer); clock.textContent = '60:00';
    $('#result').hidden = true; $('.exam-bar').hidden = $('#start').hidden = false;
    onlyWrong(true); showRedoNote(); count();
    again[0].tabIndex = -1; again[0].scrollIntoView({ block: 'start' }); again[0].focus({ preventScroll: true });
  };
  $('#onlyWrong').before(redo, ' ');
  $('#result thead tr').insertAdjacentHTML('beforeend', '<th>要補的</th>');
  let timer;
  const tick = () => {
    const s = Math.max(0, Math.round((st.end - Date.now()) / 1000));
    clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (!s) finish(true);
  };
  const finish = timeUp => {
    clearInterval(timer); st.done = true; delete st.r; save(); onlyWrong(false); showRedoNote(); grade(); count();
    if (timeUp) $('#score').textContent = `時間到，已自動交卷。${$('#score').textContent}`;
    const r = $('#result'); r.tabIndex = -1; r.scrollIntoView({ block: 'start' }); r.focus({ preventScroll: true });
  };
  $('#start').onclick = () => { st.end = Date.now() + 36e5; save(); $('#start').hidden = true; tick(); timer = setInterval(tick, 1000); clock.tabIndex = -1; clock.focus({ preventScroll: true }); };
  $('#submit').onclick = () => {
    const left = qs.filter(q => !picked(q).length).length;
    if (!left || confirm(`還有 ${left} 題沒作答，要交卷嗎？`)) finish();
  };
  $('#retry').onclick = () => { if (confirm('清除這一回的作答，重新開始？')) { try { localStorage.removeItem(KEY); } catch {} location.reload(); } };
  $('#onlyWrong').onclick = () => onlyWrong(!document.body.classList.contains('only-wrong'));
  count();
  if (redoing()) { st.r.forEach(i => mark(qs[i])); onlyWrong(true); showRedoNote(); }
  if (st.done) grade(); else if (st.end) { $('#start').hidden = true; tick(); if (!st.done) timer = setInterval(tick, 1000); }
})();
