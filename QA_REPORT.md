# 品質測試與版本保護

## 驗證入口

- 邏輯回歸執行 `node tests/a4-71-regional-quests.cjs`。涵蓋任務、台灣午夜、掉落機率及套裝數值。
- 瀏覽器回歸執行 `tests/browser-smoke.cjs`。先驗證原有三個存檔測試頁，再從實際遊戲入口操作。角色測試使用獨立瀏覽器環境。戰鬥與晚期地圖位置由測試資料安排，傳送、NPC 及任務使用觸控操作。
- 本機在倉庫根目錄啟動 `python3 -m http.server 8765 --bind 127.0.0.1`，另開命令列安裝 `playwright@1.58.2`（建議安裝於暫存目錄）、以 Playwright 安裝 Chromium，並用 `NODE_PATH` 指向該目錄的 `node_modules` 後執行 `node tests/browser-smoke.cjs`。

## 整合及回復

本批回復基準為 [開發分支提交 30ca2a5](https://raw.githack.com/kobeclub216-del/xia-ying-jianghu-mobile/30ca2a57cc9fd2da4ab6faff23631ecce174fae6/a4-59-playtest.html)，其 [既有 Actions 回歸](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/actions/runs/47285951002) 已通過。此基準的 iPhone Safari 驗收仍待確認。

候選使用固定 SHA 的 `a4-59-playtest.html`。先確認候選提交所有回歸通過，才由總監更新整合分支及測試連結。若整合後出現回歸，立即切回前一個已驗證 SHA 的測試網址，保留問題提交以便追蹤。需要回復程式時，在功能分支建立 revert 並走一樣的測試流程。沿用同一網站來源可讀取該來源的角色存檔。涉及格式變更時，先驗證前後版本可讀性再推進。

## 本批紀錄

| 結果 | 範圍 |
| --- | --- |
| 通過 | 71 項區域與戰鬥數值回歸，包含每日懸賞移除後仍停在有效頁碼 |
| 失敗後修正 | Chromium 進村時 NPC 陰影呼叫 `ellipse` 少一個參數，畫面迴圈拋錯。補上起始角度後重跑通過。 |
| 通過 | Chromium 的 30 項存檔頁測試。遊戲入口、創角、普攻、裝備、觸控進村、旅人、任務領獎防重領、刷新繼續及舊存檔隔離皆通過。 |
| CI 初次失敗 | `ubuntu-latest` 選到 Playwright 1.58.2 未支援的 Ubuntu 26.04。候選改用 Ubuntu 24.04 與固定版本的 Chromium 套件。 |
| 待遠端執行 | GitHub Actions 結果以候選 SHA 的執行紀錄為準。 |
| 待實機 | 集中重測 iPhone Safari 的村莊 NPC、每日懸賞及高階區域。 |

產生測試失敗時記錄候選 SHA、入口、環境、重現、實際結果與影響範圍，並連回對應 Issue。
