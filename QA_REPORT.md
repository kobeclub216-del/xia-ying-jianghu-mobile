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
| 前次遠端通過 | `9338599` 的 [整合分支 Actions](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/actions/runs/47542796464) 通過。擴充回歸的結果以新候選 SHA 的執行紀錄為準。 |
| 待實機 | 集中重測 iPhone Safari 的村莊 NPC、每日懸賞及高階區域。 |

產生測試失敗時記錄候選 SHA、入口、環境、重現、實際結果與影響範圍，並連回對應 Issue。

## A4-71／72 擴充回歸

- 由選角載入遊戲，返回選角後確認戰鬥計時器凍結。修正前計時器繼續更新，回歸已覆蓋此流程。
- Chromium 實際觸控進村、接取旅人委託及每日懸賞。用實際普攻擊殺一名測試怪，確認兩項任務同時計數。其餘擊殺以測試資料完成，領獎兩次驗證銀兩與聲望只增加一次。刷新後驗證進度、換日後每日任務清除，常駐任務與聲望保留。
- 寒霧嶺經傳送點進玄月古道，觸控寶箱與玄月奇遇，驗證一次性獎勵和等級限制。以固定亂數跑 Boss 死亡、掉落與拾取路徑，驗證寒霧劍 12%、玄月劍 8% 的門檻。以背包觸控裝卸兩套裝備，刷新後驗證四件套效果。
- 受擊飄字資料與實扣生命值一致。以新欄位驗證另一角色的聲望、套裝、任務與探索記錄獨立。
- 真機集中驗收保留村莊 NPC、世界地圖、受擊飄字可讀性與高階套裝介面。完整自然狩獵及所有掉落組合仍有待驗證。

本批回復基準為 [9338599 測試版](https://raw.githack.com/kobeclub216-del/xia-ying-jianghu-mobile/933859963a79d3a7dc6dddbc0d4d66041005fa4a/a4-59-playtest.html)。
