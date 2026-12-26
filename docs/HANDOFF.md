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
- 公開清單 `webApps`：首次上線透過 `publish-app.mjs de-nebenkosten-check --publish --queue` 投遞至 `directory_queue`，待 `webApps` 專屬窗口以 `flush` 收錄並加上 `data-region="DE"` 與 `Beta` 標記。

## 已知限制與下一步

- 本工具為通用 BGB / BetrKV 規則檢核，無法自動讀取 PDF 掃描件、個別租約特約條款或聯邦州特定國定假日（僅計算 § 193 BGB 週六日順延，國定假日於提示中註記提醒）。
- 轉正（移除 `Beta` 標記）前須完成 5 角色黑盒假人驗貨（Persona QA）。
