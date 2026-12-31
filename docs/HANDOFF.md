# de-nebenkosten-check 接手紀錄

## 目標與使用情境

- 專案名稱：`de-nebenkosten-check`（顯示名稱：`Nebenkosten-Prüfer` / `Nebenkosten Auditor`）。
- 地區分類：**(A) 類硬地區限定 App**，地區代碼 `DE`（公開清單 `webApps` 標記 `data-region="DE"`）。
- 目標對象與場景：在德國租屋的房客（含德國本地與外籍住戶）收到房東或物業公司（Hausverwaltung）寄來的年度水電雜費結算單（Nebenkostenabrechnung）時，可在手機或電腦本機快速檢查：
  1. 是否超過 § 556 Abs. 3 BGB 的 12 個月法定結算除斥期間（含 § 193 BGB 週末順延與最長 12 個月結算期檢核）。
  2. 是否夾帶 § 1 Abs. 2 BetrKV 不可轉嫁費用（管理費 Verwaltung、修繕維護 Reparatur/Instandhaltung、WEG 準備金 Rücklage、空屋 Leerstand、法律/欠租險）或 2024-07 起 TKG 終止轉嫁的 Kabel-TV、§ 2 Nr. 17 其他費用。
  3. 立即生成可編輯的德文正式異議信（Widerspruch）草稿，一鍵複製或下載 `.txt`。

## 使用者已確認的偏好、專案例外及原因

- **UI 語系豁免**：依 `../webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，產品內文 UI 僅實作 `de` 與 `en`，其餘語系自動回退至 `en`；公開清單 `tools/directory-names.json` 仍完整提供 18 語系簡短名稱並標註 `(DE)`／德國。
- **Beta 標記**：首版標記為 `v001 · Beta`（`version.js` 保持 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`）。
- **隱私與分享（R053 / R102）**：屬於成果／計算工具，於結果／信件區提供「Ergebnis teilen / Share result」，僅輸出不含租客／房東姓名與地址的非個資摘要與乾淨正式網址，絕不將個人帳單資料放進 URL 或 GoatCounter。
- **免責聲明**：結果區底部與「？」說明頁清楚標註「僅供本機試算參考，非正式法律／稅務意見」及依據法規（BGB § 556、BetrKV、HeizKV、TKG 07/2024）。

## 檔案分工、資料保存、版本與快取機制

- `index.html`、`style.css`、`app.js`、`locales.js`：純靜態前端（零外部執行期依賴），資料以 `de-nebenkosten-check.state.v1`（含 `schemaVersion: 1`）與 `de-nebenkosten-check.language` 存於本機 `localStorage`（全包 `try/catch`，損毀自動降級回預設態）。
- `sw.js`、`site.js`、`download.js`、`versions.js`、`version.js`、`offline.html`：沿用 `webapp-kit` 雙快取（瀏覽器自動查版 vs 主畫面手動更新）與離線單檔機制。

## 本機預覽、測試、建置及發布指令

```powershell
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ..\webapp-kit\tools\stability-lint.mjs de-nebenkosten-check
node ..\webapp-kit\tools\stability-smoke.mjs de-nebenkosten-check
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址與清單同步狀態

- 本機路徑：`C:\projects\webApp\de-nebenkosten-check`
- GitHub 儲存庫：`peterkuo/de-nebenkosten-check`（`main` 分支、公開、`main` 根目錄為 GitHub Pages 來源）
- 正式網址：`https://peterkuo.github.io/de-nebenkosten-check/`
- 發布狀態：`v001 · Beta` 已推送至 `origin/main`（程式交付提交 `4b3b2292c8a2548df76249a5d8176150225ae5bc`），GitHub Pages 部署成功（Deployment `8855503748`，`state: success`，`2026-12-26T03:53:19Z`；本機網路出站連線 `peterkuo.github.io:443` 逾時，線上頁面內容以 GitHub Pages 部署回報為準，實際實機瀏覽待外部網路核對）。
- 本機清單：`catalog.local` 已登記 `de-nebenkosten-check: "Nebenkosten-Prüfer (DE)"`。
- 公開清單 `webApps`：已透過 `publish-app.mjs de-nebenkosten-check --publish --queue` 投遞至 `directory_queue`（`id: 186`，`status: pending`），待 `webApps` 專屬窗口執行 `flush` 收錄並加上 `data-region="DE"` 與 `Beta` 標記。

## 已測項目與結果

- `node tools/prepare-preview.mjs`：PASS（產出 `v001` 與 `offline.html`）
- `node --test tools/verify.mjs`：PASS（19/19 全部通過，含 BGB § 556 期限、BetrKV 分類與 Widerspruch 產出測試）
- `node ..\webapp-kit\tools\stability-lint.mjs de-nebenkosten-check --strict`：PASS（0 error, 0 warn）
- `node ..\webapp-kit\tools\stability-smoke.mjs de-nebenkosten-check`：PASS（5/5 gates）
- 無頭 Edge CDP 實測（桌機 `1280×800` 與手機 `390×844`）：40 個可見互動控件通過 `elementFromPoint` 遮擋與最小觸控尺寸檢查、0 水平溢位、0 `console.error`/`pageerror`、範例載入→新增→重設 Undo→`de`/`en` 切換→「？」彈窗→重整持久化→`file://offline.html` 互動全數通過。

## 已知限制與下一步

- 本工具為通用 BGB / BetrKV 規則檢核，無法自動讀取 PDF 掃描件、個別租約特約條款或聯邦州特定國定假日（僅計算 § 193 BGB 週六日順延，國定假日於提示中註記提醒）。
- 轉正（移除 `Beta` 標記）前須完成 5 角色黑盒假人驗貨（Persona QA）。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。

- 2026-12-29 v003 本機候選修正 DE-NEBENKOSTEN-CHECK-P1-001 倒置的帳期直接寫進異議信。原例、恢復、離線與工具檢查見 T3 wave2 回條。未提交、未發布，待獨立複驗。

- 2026-12-29 v003 本機候選修正 DE-NEBENKOSTEN-CHECK-P1-001 倒置的帳期直接寫進異議信 / DE-NEBENKOSTEN-CHECK-P1-002 缺收件日仍判定準時送達。原例、恢復、離線與工具檢查見 T3 wave2 回條。未提交、未發布，待獨立複驗。

- T3 phase9 v003，本機靜態修正 css-top-gap-double-safe-area、header-language-select、moreapps-id-nonstandard、missing-data-region。網頁與離線測試見 phase9/T3/de-nebenkosten-check.json。LAW_META 與複核提示待查證，未找到原有 reviewDue，未推定日期或更動公式。未提交或發布，待獨立複驗。

## 2027-01-01 `v003` A 軌 `calculator-kit` 同位取代完成

- **單庫自足產物（純 L1 描述檔，`modules: {}`）**：
  - 新增 `calc-kit.js`、`calc-descriptor.js`、`tools/calculator-kit/descriptor.json`、`tools/calculator-kit/calculator-kit.lock.json`、`tools/calculator-kit/calc-kit.css`、`tools/calculator-kit/runtime/*.mjs`、`tools/oracles/index.json`、`tools/batch-profile.json`、`tools/batch-probes.mjs`。
  - 已將 `calc-kit.js` 與 `calc-descriptor.js` 接線 `index.html`、`sw.js` 預快取與重建 `offline.html`（`file://offline.html` 實測通過）。
  - 完整承接既有未提交之 T3 wave2（`P1-001`/`P1-002`）與 phase9（`data-region="DE"`、`#moreApps`、`dialog #language`、`--top-gap: 12px`）修正；並移除 `app.js` 末尾暫時 IIFE 補丁，改由 `calculator-kit` 正規狀態機撤回與恢復。
- **Parity Matrix 摘要**：
  - `preserved`：§ 556 BGB 12 個月除斥期與 § 193 BGB 週末順延、最長 12 個月結算期、租客 12 個月異議期、BetrKV § 1–2 / TKG 2024-07 自動分類與 5 快捷紅旗鈕、明細列刪除 Undo、可編輯德文 `Widerspruch` 異議信、`.txt` 下載、非個資分享、`de`/`en` 雙語、`state.v1` 與 `language` 儲存相容。
  - `improved`：金額運算全數改為 `BigInt` 歐分；匯出 `LAW_META`（`reviewDue: 2027-01-15`，未順延）與過期低調黃條（`#lawReviewBanner`）；剪貼簿雙重拒絕唯讀可選文字框備援（`#copyFallbackBox`）；R161 `@media screen` 版 `[hidden]` 與 R170 `minmax(0, 1fr)` / `size="1"`；手機 `<header>` 壓縮至 `44px`。
  - `corrected`：
    - `DE-NEBENKOSTEN-CHECK-P1-001`：倒置或空帳期撤回判定、清空異議信並停用複製／下載／分享，恢復後即時復原。
    - `DE-NEBENKOSTEN-CHECK-P1-002`：缺收件日時絕不誤判準時送達；收件日早於帳期結束日亦觸發警告與撤回。
    - `LAW-SPEC.md` § 3.3 守恆與遲到超扣轉 Guthaben：`expiredClaimReduction = (isLate && adjusted > 0) ? adjusted : 0`，`enforceable = adjusted - expiredClaimReduction`（修復舊版在 `isLate && billed > 0 && nonAlloc > 0` 下的帳面不守恆與 Guthaben 被吃掉的缺陷）。
- **驗收結果（`v003`）**：
  - `check-law-spec.mjs de-nebenkosten-check --require-r0-verified`：PASS（`R0-VERIFIED`，2 來源、5 spot checks）。
  - `verify-calc-app.mjs de-nebenkosten-check --require-law-spec --smoke`：PASS（8/8 獨立 Oracles、R230 8/8 probes、`stability-lint --strict` **0 error / 0 warn**、`stability-smoke` **8/8 gates**）。
  - `node --test tools/verify.mjs`：PASS（19/19，含 `LAW_META`、`P1-001`、`P1-002`、§ 193 BGB 與 Guthaben 守恆斷言）。
  - 三方對拍（舊 `HEAD:app.js` × `calculator-kit` × 獨立 `Date.UTC`+`BigInt` Oracle）：2,000 組全數符合獨立 Oracle（1,493 完全一致、507 筆確認修復上述 `isLate && billed > 0 && nonAlloc > 0` 舊 Bug、0 退步、0 未決）、6,000 次不變量 0 失敗、2,736 個跨世紀日曆端點 0 失敗、8/8 突變攔截、雙向遷移回退演練 PASS（含損毀 `v2` 保護）。
  - 雙端隔離無頭 Chrome CDP 實測與截圖自評：桌機 `1280×800`（`hdrH: 44px`, `shRatio: 1.3`, 0 溢位）與手機 `390×844`（`hdrH: 44px`, 0 溢位）、`file://offline.html` 通過；自評 **93 / 100（0 P0 / 0 P1）**。註：轉正摘除 `Beta` 前仍須補跑獨立唯讀評審團 2.1 與 5 角色假人驗貨（`PERSONA-QA`）。
