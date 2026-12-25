#!/usr/bin/env python3
"""從 scripts/exams/exam*.json 和 scripts/glossary.json 產生 exam1–4.html、glossary.html。
用法：python3 scripts/build_exams.py [--check]。改內容只改 JSON，重跑後再跑工作站的 tools/site_pages.py、tools/seo_apply.py。
"""
import html, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
esc = lambda s: html.escape(str(s), quote=True)
def rich(s): return re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', esc(s))
INDEX = open(f'{ROOT}/index.html', encoding='utf-8').read()
ICON = re.search(r'<link rel="icon"[^>]*<svg.*?</svg>">', INDEX, re.S)[0]
API = re.search(r'<meta name="api-base"[^>]*>', INDEX)[0]
TITLE = {f'u{i:02d}': re.search(r'<h1>(.*?)</h1>', open(f'{ROOT}/lessons/u{i:02d}.html', encoding='utf-8').read())[1] for i in range(1, 23)}
CH = {1: '測試基礎', 2: '軟體開發生命週期中的測試', 3: '靜態測試', 4: '測試分析與設計', 5: '管理測試活動', 6: '測試工具'}

def page(title, desc, body):
    return f'''<!doctype html>
<html lang="zh-TW"><head>
  {API}<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script>try{{document.documentElement.dataset.theme=localStorage.getItem('theme')==='light'?'light':'dark'}}catch(e){{}}</script>
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="exam.css"><script defer src="/_vercel/insights/script.js"></script>{ICON}</head><body>
<nav class="nav"><div class="brand"><a href="index.html" style="color:inherit;text-decoration:none;display:flex;align-items:center;gap:10px"><span class="dot"></span> ISTQB 學習地圖</a></div>
<div class="tools"><a class="btn" href="quiz.html">模擬考</a><a class="btn" href="glossary.html">術語表</a><button class="btn" id="themeBtn">🌙</button></div></nav>
<main class="exam-page">
{body}
</main>
<footer>ISTQB 學習地圖</footer>
<script src="search-index.js"></script>
<script src="app.js"></script><script src="exam.js"></script></body></html>
'''

def table(t): return '<div class="table-wrap" tabindex="0"><table><thead><tr>' + ''.join(f'<th scope="col">{esc(c)}</th>' for c in t['head']) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{esc(c)}</td>' for c in r) + '</tr>' for r in t['rows']) + '</tbody></table></div>'

def question(e, q):
    L = 'abcde'; c = sorted(q['correct']); kind = 'checkbox' if len(c) > 1 else 'radio'
    h = f'<section class="eq" id="q{q["n"]}" data-correct="{",".join(map(str, c))}" data-ch="{q["chapter"]}"><fieldset><legend>{q["n"]}. {rich(q["q"])}</legend>'
    if 'table' in q: h += table(q['table'])
    h += ''.join(f'<label><input type="{kind}" name="e{e}q{q["n"]}" value="{i}"><span>{L[i]}) {rich(o)}</span></label>' for i, o in enumerate(q['options']))
    h += f'</fieldset><p class="verdict" role="status"></p><details><summary>看答案與解析</summary><p><strong>答案：{"、".join(L[i] for i in c)}</strong></p><p>{rich(q["why"])}</p><ul>'
    h += ''.join(f'<li>{L[i]})：{rich(w)}</li>' for i, w in enumerate(q['why_not']) if w)
    return h + f'</ul><p class="eq-meta">{q["lo"]}（{q["k"]}）· 複習：<a href="lessons/{q["lesson"]}.html">{TITLE[q["lesson"]]}</a></p></details></section>'

def exam(d):
    n = d['id']; b = f'''<h1>ISTQB CTFL 模擬考 第 {n} 回</h1>
<p>40 題，60 分鐘，答對 26 題及格。題型比例照 CTFL v4.0.1 考試結構安排，題目由本站自行設計，不是官方考題。</p>
<p>想計時就按「開始計時」；想慢慢練，直接作答，隨時可以打開解析。作答紀錄只存在你的瀏覽器。</p>
<section class="exam-result" id="result" hidden><h2 style="margin-top:0">成績：<span id="score"></span></h2><table><thead><tr><th>章節</th><th>答對</th></tr></thead><tbody id="byChapter"></tbody></table><p><button class="btn" id="onlyWrong" type="button">只看答錯的題目</button> <button class="btn" id="retry" type="button">重新作答</button></p></section>
<div data-exam="{n}">'''
    last = 0
    for q in d['questions']:
        if q['chapter'] != last: last = q['chapter']; b += f'<h2>第 {last} 章：{CH[last]}</h2>'
        b += question(n, q) + '\n'
    b += '''<div class="exam-bar"><span id="clock" aria-label="剩餘時間">60:00</span><span id="answered">已答 0／40</span><button class="btn" id="start" type="button">開始計時</button><button class="btn primary" id="submit" type="button">交卷看成績</button></div></div>'''
    b += '<h2>其他回模擬考</h2><ul class="exam-list">' + ''.join(f'<li><a href="exam{i}.html">模擬考 第 {i} 回</a></li>' for i in range(1, 5) if i != n) + '</ul>'
    return page(f'ISTQB CTFL 模擬考第 {n} 回：40 題中文試題與解析', f'ISTQB Foundation Level（CTFL v4.0）中文模擬考第 {n} 回，共 40 題、限時 60 分鐘，交卷後看分章成績，每個選項都有解析，並連到對應課文複習。', b)

def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
def glossary(d):
    T = d['terms']; zh = {t['en']: t['zh'] for t in T}; b = f'''<h1>ISTQB 中英術語對照表</h1>
<p>CTFL v4.0.1 常考的 {len(T)} 個術語，用白話說明，並標出容易搞混的詞。標示「大綱關鍵字」的建議優先記熟。</p>
<p><label for="termSearch">搜尋中文或英文</label><input id="termSearch" type="search" autocomplete="off"></p><p id="termCount" role="status">{len(T)} 個術語</p>'''
    for t in T:
        k = ' '.join([t['en'], t['zh']] + t.get('zh_alt', [])).lower()
        b += f'<section class="term" id="{slug(t["en"])}" data-k="{esc(k)}"><h3>{esc(t["zh"])}<span lang="en">{esc(t["en"])}</span></h3><p>{esc(t["meaning"])}</p>'
        if t.get('zh_alt'): b += f'<p class="alt">也有人譯作：{esc("、".join(t["zh_alt"]))}</p>'
        if t.get('vs'): b += f'<p class="vs">別跟<a href="#{slug(t["vs"]["en"])}">{esc(zh[t["vs"]["en"]])}</a>搞混：{esc(t["vs"]["diff"])}</p>'
        b += f'<p class="alt">{"大綱關鍵字 · " if t.get("keyword") else ""}<a href="lessons/{t["lesson"]}.html">{TITLE[t["lesson"]]}</a></p></section>\n'
    return page('ISTQB 術語中英對照表：CTFL v4.0 關鍵字白話解釋', f'ISTQB CTFL v4.0.1 中英術語對照表，共 {len(T)} 個詞。用白話解釋缺陷、失效、確認測試、迴歸測試等考試關鍵字，標出容易搞混的詞，可搜尋中文或英文。', b)

def main(check):
    files = {f'exam{i}.html': exam(json.load(open(f'{ROOT}/scripts/exams/exam{i}.json', encoding='utf-8'))) for i in range(1, 5)}
    files['glossary.html'] = glossary(json.load(open(f'{ROOT}/scripts/glossary.json', encoding='utf-8'))); n = 0
    for name, t in files.items():
        p = f'{ROOT}/{name}'; old = open(p, encoding='utf-8').read() if os.path.exists(p) else ''
        for pat, tail in ((r'\n?<!-- seo:start -->.*?<!-- seo:end -->', '</head>'), (r'<!-- legal:start -->.*?<!-- legal:end -->', '</footer>')):
            m = re.search(pat, old, re.S)
            if m: t = t.replace(tail, m[0] + tail, 1)
        if t != old:
            n += 1
            if not check: open(p, 'w', encoding='utf-8').write(t)
    print(f'{len(files)} 頁，{"待更新" if check else "已更新"} {n} 頁'); return bool(check and n)
if __name__ == '__main__': sys.exit(main('--check' in sys.argv))
