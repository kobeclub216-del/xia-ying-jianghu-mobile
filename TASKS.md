# 任務佇列

GitHub Issues 管理需求與狀態。此表提供分級、依賴及執行順序。按 P0、P1、P2、P3 排序，同級取最早且可執行的 Issue。已在其他分支處理的任務，先核對提交與測試再接手。

| 編號 | 優先 | 需求 | 依賴 | 完成條件 | 測試 |
| --- | --- | --- | --- | --- | --- |
| [#2](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/2) | P0 | 村莊空白、旅人與懸賞無法操作，含換日後任務頁碼 | 無 | 進村見 NPC，可接取與領獎，換日後頁碼有效，刷新保留且角色隔離 | 觸控進村與 NPC 流程，台灣午夜回歸，集中 iPhone 重測 |
| [#3](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/3) | P1 | 驗證稀有掉落、傷害飄字與套裝 | 驗證可先做，共用 runtime 修改須同步 #2 | 實扣 HP 與飄字一致，機率符合區間，套裝可裝卸及保存 | 固定亂數邊界、戰鬥、裝卸後讀檔 |
| [#4](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/4) | P1 | 整合回歸與集中驗收 | #2、#3 的候選修正 | 候選 SHA、測試報告、回復網址及 iPhone 驗收齊全 | CI 與 iPhone Safari 橫向實機 |
| [#1](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/1) | P1 | A4-71／72 版本整合 | #2、#3、#4 | 版本清單全部核對，候選可回復 | 核對同一提交的驗收證據 |

P0 為重大錯誤與不可遊玩問題，P1 為核心功能，P2 為內容擴充，P3 為美術與操作精修。P2、P3 待版本工作拆成可驗收 Issue 後排入。
