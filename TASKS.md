# 任務佇列

GitHub Issues 管理需求與狀態。此表提供分級、依賴及執行順序。按 P0、P1、P2、P3 排序，同級取最早且可執行的 Issue。已在其他分支處理的任務，先核對提交與測試再接手。

| 編號 | 優先 | 需求 | 依賴 | 完成條件 | 測試 |
| --- | --- | --- | --- | --- | --- |
| [#2](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/2) | P0 | 村莊空白、旅人與懸賞無法操作，含換日後任務頁碼 | 無 | 進村見 NPC，可接取與領獎，換日後頁碼有效，刷新保留且角色隔離 | 觸控進村與 NPC 流程，台灣午夜回歸，集中 iPhone 重測 |
| [#3](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/3) | P1 | 驗證稀有掉落、傷害飄字與套裝 | 驗證可先做，共用 runtime 修改須同步 #2 | 實扣 HP 與飄字一致，機率符合區間，套裝可裝卸及保存 | 固定亂數邊界、戰鬥、裝卸後讀檔 |
| [#4](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/4) | P1 | 整合回歸與集中驗收 | #2、#3 的候選修正 | 候選 SHA、測試報告、回復網址及 iPhone 驗收齊全 | CI 與 iPhone Safari 橫向實機 |
| [#1](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/1) | P1 | A4-71／72 版本整合 | #2、#3、#4 | 版本清單全部核對，候選可回復 | 核對同一提交的驗收證據 |
| [#8](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/8) | P1 | 企劃：[首趟委託與三職獎勵規格](docs/A4-73-first-commission-spec.md) | 無 | 規格已交付，狀態表、獎勵、舊存檔與部門驗收齊備 | 依 A73-01 至 A73-08 驗收候選 |
| [#9](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/9) | P1 | 程式：首趟委託、地圖指引、裝備回饋 | #8；有共用修正時同步 #2、#3 | 三職可走完，領獎可重試且只發一次，刷新及隔離正常 | 既有 Node 與觸控回歸 |
| [#11](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/11) | P1 | QA：核心循環回歸與集中實機 | 案例可先準備；候選依 #9、#10，發布依 #4 | 固定候選、回復連結與 QA 證據 | CI、自然狩獵流程、iPhone 橫向 |
| [#7](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/7) | P1 | 總監：A4-73 初入江湖整合 | #8、#9、#10、#11；發布依 #4 | 同一候選提交通過並保留回復版本 | 檢核 Issue 與 CI |
| [#10](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/10) | P2 | 美術：任務狀態及地圖指引版面 | 素材盤點可先做；定稿依 #8，接入依 #9 | 四種狀態可辨識且觸控安全區通過 | iPhone 橫向示意與候選驗證 |
| [#17](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/17) | P1 | 新手成長與三職首趟實測 | #14 已整合至開發分支 | 已交付三職首趟與同趟過渡基線、成長提示及補給複測腳本；已收錄完整赤松除患與直行斷崖的對照，補上場景任務進度。收錄斷崖與寒霧探索基線、同區懸賞提示及寒霧 Lv.18 路線；以三職寒霧對照評估既有武學與額外補給，再測玄月古道 Lv.22 | 依職業執行觸控流程 |
| [#16](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/16) | P2 | 狩獵區表格化與內容資料驗證 | #14 已整合至開發分支 | 現有配置一致，新增內容可驗證引用 | 比對出怪資料、Actions 觸控回歸 |
| [#20](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/20) | P1 | 任務追蹤顯示區域及交付對象 | #14 的任務入口 | 顯示地點與指定 NPC，追蹤頁保留原有交付規則 | Node 與 Chromium 觸控回歸 |
| [#22](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/22) | P1 | 任務追蹤查看步行路線 | #20 已整合 | 地圖正確標示目的地和下一站 | Chromium 觸控及存檔回歸 |
| [#24](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/24) | P1 | 場景延續任務導引及清單返回 | #22 已整合 | 跨圖更新、保留頁碼及可取消導引 | Node、Chromium 觸控、iPhone 橫向 |
| [#26](https://github.com/kobeclub216-del/xia-ying-jianghu-mobile/issues/26) | P1 | 竹林村補給購買與快捷用藥回饋 | 沿用現有商店及藥品規則 | 兩種藥列於購買首頁，價格與持有量可讀，快捷列與背包顯示無法用藥的原因 | Chromium 觸控與存檔回歸，iPhone 橫向待集中驗收 |

#1–#4 的現版阻塞優先處理。A4-73 可先做依賴已滿足的工作，發布依現版集中實機結果。

P0 為重大錯誤與不可遊玩問題，P1 為核心功能，P2 為內容擴充，P3 為美術與操作精修。後續工作拆成可驗收 Issue 後排入。

## V4-Codex C01 佇列

| 批次 | 交付範圍 | 狀態 |
| --- | --- | --- |
| C01-1 核心穩定 | 一般委託接取與獎勵即時保存、拒寫復原；沿用 #2、#3、#9 的既有修正 | 本地回歸通過 |
| C01-2 地圖與探索 | 傳送、復活、寶箱與奇遇的保存，補 #11 觸控案例 | 本地回歸通過 |
| C01-3 成長與戰鬥 | 已加區域委託接續及玄月自然腳本。沿用 #17 寒霧基線，補防具與既有武學配置對照 | 觸控回歸通過，劍俠寒霧段逾時，玄月自然樣本待測 |
| C01-4 整合驗收 | 三職武學觸控與存檔、固定提交、Actions、回復入口 | 本地武學回歸通過，#4／#11 真機待驗 |

## V4-Codex C02 佇列

| 優先與方向 | 依賴 | 交付與狀態 |
| --- | --- | --- |
| P1 三職自然基線（A、B） | C01、#17 | 以實際瀏覽器存檔分段續測，記錄時間、戰鬥、武學、藥品與錢包。已取得三職新角至玄月完整樣本，分段紀錄見 QA_REPORT.md。 |
| P1 寒霧至玄月成長（B、C、D） | 區域委託與一次性探索 | 已完成秦遠的兩條地誌支線與四處地標，遊俠自然完成地誌回報。 |
| P1 武學、頭目與裝備（E、F） | 既有門派、怪物和強化規則 | 三職武學與強化回歸通過，已修正交易、突破拒寫及裝備 ID 重用。 |
| P1 整合（G） | 候選回歸及 #11 | 角色隔離、續測、橫向觸控回歸通過，#11 待 iPhone 集中驗收。 |
| P2 下一區、核心數值與正式美術 | 既有路線需驗收、製作人確認 | C02 保留獨立的美術交接。新區與重大成長改版先行審查。 |

## C03 任務佇列

| 依賴 | 交付 | 狀態 |
| --- | --- | --- |
| C02 `0311a96`、#17、#11 | 野外普通狩獵範圍、三職在線狩獵、補給及掉落限制 | 本地三職觸控已過 |
| 在線稀有規則 | 赤松至玄月手動挑戰、階段機制及一次性結算 | 已通過三職玄月觸控及存檔拒寫 |
| 現有裝備表及挑戰表 | 完整裝備與美術缺件統計、取得來源驗證 | 已與 runtime 核對 92 件 |
| 核心過測 | 離線收益及在線互斥、時間與存檔風險 | 本地觸控和重登回歸通過 |
| 實機及新區企劃 | 落星隘已實裝及觸控回歸；正式美術與後續秘境待排 | #11 集中真機待驗 |
