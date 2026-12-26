# de-nebenkosten-check 專案規則

此為獨立的 GitHub Pages Web App（`Nebenkosten-Prüfer` / `Nebenkosten Auditor`）。先讀共用規範 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。用繁體中文溝通。

## 本專案特有需求與地區定位

- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，地區代碼（ISO 3166-1 alpha-2）：`DE`（德國）。公開清單 `webApps` 標記為 `data-region="DE"`。
- **語系政策（豁免條款）**：依 `../webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，產品內文 UI 僅提供目標國母語 **`de`（Deutsch）** 與 **`en`（English）**；其餘瀏覽器語系一律安全回退至 `en`。公開清單 `tools/directory-names.json` 仍維持完整 18 語系簡短名稱並標註 `(DE)`／德國。
- **核心領域範圍**：依據德國《民法典》§ 556 BGB（12 個月結算除斥期間 *Ausschlussfrist*、最長 12 個月結算期、租客 12 個月異議期、§ 193 BGB 假日順延）與《營運費用條例》BetrKV（§ 1 Abs. 2 不可轉嫁之管理費／修繕維護／WEG 準備金、§ 2 Nr. 15 TKG 2024-07 有線電視轉嫁終止、§ 2 Nr. 17 其他費用合約明列要求），純本機試算並產出可編輯的德文正式異議信（Widerspruch）草稿。
- **隱私與免責底線**：100% 本機運行、零上傳、不將租客／房東姓名與地址寫入網址參數或 GoatCounter 統計；分享功能僅輸出不含個資的摘要；畫面結果區與「？」說明頁清楚標示「僅供本機試算參考，非正式法律／稅務意見」及依據法規。
- **版本狀態**：首版發布標記為 `v001 · Beta`（`version.js` 維持標準格式 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`）。轉正移除 `Beta` 標記前須通過 5 角色黑盒假人驗貨（Persona QA）。
