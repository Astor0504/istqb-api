# ISTQB CTFL 軟體測試證照學習站（ISTQB / RADAR）

準備 ISTQB 基礎級（CTFL v4.0.1）證照的線上學習網站：結構化講義、模擬測驗、考前速查，加上 AI 學習教練與中文語音朗讀。

**線上網址：** https://istqb.coachxue.com

## 畫面截圖

| 首頁 | 課程頁 | AI 學習教練 |
| :-: | :-: | :-: |
| <img src="docs/screenshots/01-home.webp" alt="ISTQB 學習站首頁" width="260"> | <img src="docs/screenshots/02-lesson.webp" alt="ISTQB 學習站課程頁" width="260"> | <img src="docs/screenshots/03-ai-coach.webp" alt="ISTQB 學習站AI 學習教練" width="260"> |

## 主要功能

- **22 課講義：** 從 ISTQB 認證介紹、軟體測試基礎，到測試工具與自動化，最後一課是模擬試題與解析。
- **模擬測驗與考前速查表：** 題目解析先給答案再給理由，錯誤選項逐一說明為什麼錯。
- **AI 學習教練：** 針對課程內容回答問題；考題一律以頁面上的解析為準。
- **語音朗讀：** Azure Speech 台灣中文語音（HsiaoChen、HsiaoYu、YunJhe）。
- **學習工具：** 筆記、全站搜尋、番茄鐘、明暗主題、學習進度。

## 使用技術

- **前端：** HTML、CSS、JavaScript
- **後端：** Node.js，部署為 Vercel Serverless Functions（/api/chat、/api/tts、/api/voices、/api/health）
- **AI：** Groq 免費方案（主模型 openai/gpt-oss-120b，失敗時改用 gpt-oss-20b）
- **語音：** Azure Speech
- **部署：** Vercel

## 資訊安全設計

- 所有金鑰只放在後端環境變數，前端程式不含任何金鑰。
- 每個 IP 每分鐘 60 次的請求上限、CORS 白名單、語音白名單（只允許中文 Neural 語音）、請求內容長度限制。
- 模型和回覆長度由後端決定，不接受前端指定。

## 我負責的部分

個人獨立專案，搭配 AI 程式助理開發：依 ISTQB 官方大綱整理 22 課講義與測驗、網站開發、AI 教練與語音功能串接、部署與維運。

## 本機執行

需要 Node.js 18 以上。
1.  複製環境變數範本：cp .env.example .env
2.  在 .env 填入 AZURE_KEY、GROQ_API_KEY
3.  啟動：npm start（或 node server.js）
4.  開啟 http://localhost:5173

## 環境變數

- **GROQ_API_KEY：** AI 教練必填（Groq 免費方案金鑰）
- **AZURE_KEY：** 語音朗讀必填
- **AZURE_REGION：** 預設 eastasia
- **ALLOWED_ORIGINS：** 正式環境的 CORS 白名單，以逗號分隔
- **RATE_LIMIT_RPM：** 每個 IP 每分鐘請求數，預設 60
- **PORT：** 預設 5173

## 營運成本

AI 教練用 Groq 免費方案、語音用 Azure Speech 免費額度（每月 50 萬字），一般使用下幾乎不產生費用。
