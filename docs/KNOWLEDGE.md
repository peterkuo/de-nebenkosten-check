# de-nebenkosten-check 專案知識庫

> 最後壓縮日期：2026-12-26
> 本檔為 `de-nebenkosten-check` 專案專屬知識（純標準 Markdown、隨專案 Git 保存）。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓德國租屋族（本地與外籍住戶）在收到 Nebenkostenabrechnung 時，100% 在本機快速檢查 12 個月法定除斥期（§ 556 BGB）與不可轉嫁費用（BetrKV），並立即產出可直接寄出的德文 Widerspruch 異議信草稿。

### 🏛️ 不可動憲法原則
- 嚴格地區限定：`DE`（(A) 類硬法規地區限定，公開清單標記 `data-region="DE"`）。
- 100% 本機零上傳：帳單金額、日期、房東／租客姓名與地址絕不離開使用者瀏覽器，亦絕不寫入分享連結或 GoatCounter 統計。
- 清楚法律免責聲明：結果區與「？」說明頁必附「僅供本機試算參考，非正式法律／稅務意見」及依據法規版本。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-26`｜為何介面只做 `de` 與 `en`｜依 `languages.md` (A) 類硬地區限定 App 豁免條款，Beta 與開發期只做德文＋英文，其餘語系回退英文，避免無謂翻譯成本；但 `tools/directory-names.json` 仍維持 18 語系簡稱以利 `webApps` 公開清單批次收錄｜日後轉正時可評估是否維持 DE+EN 或補齊 18 語。
- `2026-12-26`｜§ 193 BGB 國定假日限制｜德國各聯邦州（Bundesland）國定假日不同，前端不內建 16 州假日表，僅自動處理週六／週日順延至週一並註記提示；若結算期限剛好落在 12/31 跨年或地方假日，使用者仍應留意該州假日｜未來可視需求加入州別選擇。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-26`｜單一金額欄位（Nachzahlung + / Guthaben −）搭配逐項加減｜80% 租客只需看帳單最末行的補繳金額與可疑分項即可計算調整後應付金額，不強迫重複輸入整張水電預繳明細｜多欄逐項加總精算表格。
- `2026-12-26`｜`version.js` 保持純 `v001`、UI 頁首另外接 `· Beta by TaiOne`｜確保 `prepare-preview.mjs`、`sw.js`、`releaseOf()`、`publish.mjs` 的嚴格正則 `/^const RELEASE = '(v\d+)';$/` 正常通過。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-26`｜不做 PDF OCR 上傳或雲端解析｜違反 100% 本機零上傳與零外部執行期依賴原則。

## 📥 第四層：近期討論收件區（待壓縮）

- `2027-01-01`｜`calculator-kit` 純 L1 同位取代完成（`v003`）｜核心計算遷移至單庫自足 `calc-kit.js`＋`calc-descriptor.js`（純 L1 描述檔、`modules: {}`），使用 `1900-01-01` 基準與 `date.tenure`/`date.days` 精確計算閏年跨度與 § 193 BGB 週末順延（無自訂日期插件）。金額全轉 `BigInt` 歐分並修正舊版在 `isLate && billed > 0 && nonAlloc > 0` 下的帳面不守恆與 Guthaben 被吃掉問題（對齊 `docs/LAW-SPEC.md` § 3.3）。`LAW_META` 保留 `reviewDue: 2027-01-15`（未順延）並加上過期黃條與唯讀複製備援框。
- `2027-01-01`｜`stability-lint` `LAW_META` 靜態解析備註｜`app.js` 不可僅寫 `Object.freeze({ ...CalcDescriptor.LAW_META })`，須同時明列 6 個必要欄位字面值（並由 `verify.mjs` 鎖定與 `CalcDescriptor.LAW_META` 逐欄相等），方能通過 `--strict` 0 警告。
