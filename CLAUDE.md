# ISTQB 證照站

## 部署
- **正式網址（Vercel）**: https://istqb.coachxue.com（舊網址 istqb-api-alpha.vercel.app 首頁會轉址）
- **Netlify 舊跳板**：2026-12-11 已棄用（`gleeful-gumption-2a8d84-istqb`，回 404 屬預期，不修、不重建）
- **GitHub**: Astor0504/istqb-api

## 環境變數（Vercel Production）
- `GROQ_API_KEY`：AI 教練用 Groq **免費方案**（不綁信用卡）。Astor 2026-12-15 要求網站不得呼叫付費 AI，**不要改回 Anthropic 或其他付費 API**；模型與長度限制在 `api/_ai.js`。沒設金鑰時回 503
- `AZURE_KEY`、`AZURE_REGION=eastasia`
- `ALLOWED_ORIGINS` — CORS 白名單已設定

## AI 模型（歷史）
2026-12-15 前用 Claude Sonnet（Haiku 在考題推理上準確度不夠）。現在只能用免費方案，回答品質可能較差，考題一律以頁面上寫好的解析為準。

## 內容慣例
- 題目解析要**先給答案，再給推理**（結論前置）
- 錯誤選項要逐一說明「為什麼錯」，不是只點出對的
- 相關知識連結用 anchor，不用另開頁（減少點擊決策成本）

## 參考資源（WebFetch 白名單已加）
- istqb.org、astqb.org、gasq.org、www.istqb.guru、testing101.net

## 模擬考與術語表（2026-12-15，`seo` 分支）
- `exam1–4.html`、`glossary.html` 是產生的，**不要手改**。改 `scripts/exams/exam*.json`、`scripts/glossary.json`，再依序跑 `python3 scripts/build_exams.py`、（工作站根目錄）`python3 tools/site_pages.py`、`python3 tools/seo_apply.py istqb`
- 樣式 `exam.css`、計時計分與術語搜尋 `exam.js`；作答只存 localStorage，不呼叫後端
- 題目必須原創，不可改寫官方樣題；配題、K 等級、計算題驗算用工作站的 `tools/doudou-sites/check2.py`
- 用語以課文為準：審查、演練導覽、檢閱、主持人、記錄者、引入／引出標準、錯誤推測、工作產品、測試計劃
