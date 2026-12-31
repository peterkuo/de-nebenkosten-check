# de-nebenkosten-check 多觀點產品評審報告（v2.0）

- **評審日期**：2026-12-27｜**批次**：B7-A（DE）｜**版本**：`v001 · Beta`
- **總分**：**90 / 100**（🏆 **推薦轉正候選 `candidate90`**｜補 1 行 `R105 !important` 並過 `PERSONA-QA` 即可摘除 Beta）

## 五維評分表

| 維度 | 分數 | 核心評語 |
|---|---:|---|
| 價值與痛點定位 | 94 | 100% 本機檢查德國 § 556 BGB 12 個月除斥期與 BetrKV 不可轉嫁費用，並產出德文 Widerspruch 異議信 |
| 視覺美學與克制 | 91 | 桌機四區雙欄對稱整潔，暖白紙面＋清晰步驟編號（1–4），無廉價裝飾 |
| 雙端佈局與互動 | 91 | 桌機（`shRatio=1.3`）與手機零溢位、零重疊、零過小按鈕，一鍵 `Load sample` 與快捷紅旗鈕極實用 |
| 規範與隱私底線 | 88 | `R110`、零 CDN、零錯誤、零上傳與離線全 PASS；僅缺 `R105 !important`（live `hidViol=0`） |
| 在地法規完整度 | 90 | 精準對應 § 556 BGB 除斥期、§ 2 BetrKV 不可轉嫁項目自動偵測與週末順延提示 |

## 合規與底線核查

- **R105 全域 `[hidden]`**：⚠️ 缺 `!important`（靜態 `R105=N`，實機 `hidViol=0`）
- **R110 雙導流與分享**：✅ PASS（`#otherApps` 僅置於「？」底部；`#shareSummary` 放主頁結果區且不含個資）
- **R042 / 穩定度**：✅ PASS（`console=0`、`page=0`、`failReq=0`、`extReq=0`、`CDN=0`、`NativeDlg=[]`、`Offline=Y`）
- **地區法規與免責**：✅ 標示 `DE · § 556 BGB / BetrKV` 與本機試算非法律意見免責

## 尊重 `KNOWLEDGE.md` 定位確認

- 尊重「不做 PDF OCR 上傳／雲端解析」的 Anti-Pattern，以及採單一 Nachzahlung/Guthaben 欄位搭配可疑分項加減的 80/20 設計。
- 尊重不內建 16 州地方假日表、改以週末順延＋地方假日提醒的輕量策略。

## 實機截圖觀察（桌機 1280×800 ＋ 手機 390×844）

- **桌機**：`shRatio=1.3` 雙欄一覽無遺：左欄步驟 1（期限與帳單餘額）＋步驟 2（分項＋快捷紅旗按鈕 `+ Admin fee / + Repair / + Reserve`），右欄步驟 3（稽核節省結果）＋步驟 4（可編輯德文異議信草稿），視覺秩序極佳。
- **手機**：`hdrH=83` 緊湊，首屏直接露出 `Load sample / Reset` 與步驟 1 表單，所有輸入框與按鈕皆 ≥ 44px、零截字。

## Top 2 高槓桿建議

1. **補齊 R105 底線（1 行 CSS）**：於 `style.css` 加入 `[hidden] { display: none !important; }`。
2. **首屏微優化（選配）**：目前初始帳單為空白 `0,00 €`，`Load sample` 鈕位置清楚已夠好；`PERSONA-QA` 時可確認新用戶是否一眼理解點 `Load sample` 或快捷紅旗即可試跑。
