# 深淵回響（Abyss Echo）— AI 開發專案脈絡

## 專案定位
- 單機黑暗奇幻 Roguelike 網頁遊戲。
- 目標平台：桌面與手機瀏覽器。
- 技術：Java 21、Spring Boot 3.3.5、Spring MVC、Spring Data JPA、Thymeleaf、MySQL、Bootstrap 5、HTML/CSS/JavaScript。
- 專案根目錄：`Java1/`
- 網站入口：登入頁 `/`；後端使用 Thymeleaf 回傳頁面，不是純前後端分離 SPA。

## 專案禁止事項
- 不使用 React、Vue、WebSocket、Spring Security、Redis、Docker、JWT、微服務。
- 不自建 JSON REST API 取代現有 Thymeleaf MVC 流程，除非需求明確要求。
- 不把商業邏輯寫進 Controller 或 Repository。
- 不直接修改已完成且正常運作的功能；先局部修正並保持向下相容。
- 不一次產出整套未經驗證的程式碼；優先做最小可執行變更。

## 分層與職責
- `controller/`：接收 HTTP 請求、驗證流程、組裝 Thymeleaf Model。
- `service/`：遊戲規則、登入、存檔、戰鬥、事件及日誌邏輯。
- `repository/`：Spring Data JPA 資料存取，不寫商業邏輯。
- `entity/`：JPA 實體與遊戲狀態物件。
- `dto/`：表單與回傳資料結構。
- `engine/`：獨立遊戲引擎；新增規則時優先維持引擎職責清楚。
- `config/`：應用程式與 Web 設定。
- `exception/`：例外處理與資源不存在例外。
- `interceptor/`：登入攔截與請求前置處理。

## 核心套件與檔案
- 啟動類別：`src/main/java/com/abyss/echo/AbyssEchoApplication.java`
- 主要控制器：`controller/GameController.java`、`controller/IntroController.java`
- 核心服務：`service/UserService.java`、`service/EventService.java`、`service/BattleService.java`
- 核心實體：`entity/PlayerSave.java`、`entity/User.java`、`entity/Event.java`、`entity/Choice.java`、`entity/BattleState.java`、`entity/BattleRecord.java`
- 遊戲頁面：`resources/templates/login.html`、`intro.html`、`home.html`、`explore.html`、`battle.html`、`result.html`
- 靜態資源：`resources/static/css/`、`resources/static/js/`
- 初始事件：`resources/data.sql`
- 資料庫設定：`resources/application.properties`
- 專案規格：`PROJECT_SPEC.md`

## 主要 HTTP 路由
- `GET /`：登入頁。
- `POST /login`：登入或註冊；成功後建立 HTTP Session。
- `GET /logout`：清除 Session並返回登入頁。
- `GET /intro`：介紹頁。
- `GET /home`：主頁。
- `POST /home/new`：重置並開始新遊戲。
- `GET /explore`：探索頁與目前事件。
- `POST /explore/choice`：選擇事件選項。
- `GET /battle`：戰鬥頁；建立隨機怪物或最終 Boss。
- `POST /battle/attack`：執行一回合攻擊與怪物反擊。
- `POST /game/save`：將目前存檔寫入 MySQL。
- `POST /game/load`：載入目前使用者的存檔。
- `GET /result`：顯示戰鬥或結局結果。

注意：專案規格中的部分 `/api/*` 路徑是規劃內容；目前實作以 `/explore/choice`、`/battle/attack`、`/game/save` 等表單/頁面路由為準。

## 登入與 Session 狀態
- 使用者名稱儲存在 `AuthSession`，放在 HttpSession 的 `authUser`。
- 目前遊戲存檔放在 HttpSession 的 `playerSave`。
- 戰鬥暫存放在 HttpSession 的 `battleState`。
- 事件暫存放在 HttpSession 的 `currentEvent`。
- 屬性異動紀錄放在 `statChanges`，供探索頁顯示。
- 遊戲日誌由 `GameLogService` 維護。
- 使用者資料庫持久化由 JPA Repository 完成；戰鬥進行中狀態主要存在 Session，不是每回合寫入資料庫。

## 玩家資料 `PlayerSave`
- 識別與關聯：`id`、`name`、`user`
- 核心屬性：`hp`、`maxHp`、`attack`、`defense`、`sanity`、`gold`、`level`
- 流程欄位：`currentStage`、`currentEvent`、`gameState`
- 統計欄位：`eventCount`、`battleCount`、`monsterKills`、`bossKills`、`damageTaken`、`damageDealt`、`roundCount`
- 預設值：HP 100、最大 HP 100、攻擊 10、防禦 5、理智 50、黃金 20、等級 1、關卡 1。
- 初始遊戲狀態：`EXPLORING`。

## 遊戲流程
1. 玩家登入或註冊。
2. 建立或載入 `PlayerSave`。
3. `/explore` 隨機取得事件並顯示三個選項。
4. 選擇事件後套用屬性異動，關卡與回合數增加。
5. `currentStage` 從 1 走到 5；到達 5 時進入 Boss 狀態。
6. `/battle` 建立一般怪物或 `Abyss Lord`。
7. 每次攻擊都計算玩家傷害、怪物反擊與死亡狀態。
8. Boss 戰勝利設為 `VICTORY`；失敗設為 `GAME_OVER`。
9. `/result` 顯示結局、傷害、擊殺與關卡統計。

## `GameState`
- `MENU`
- `EXPLORING`
- `EVENT`
- `BATTLE`
- `BOSS`
- `GAME_OVER`
- `VICTORY`

## 事件與選項
- 事件類型：`STORY`、`BATTLE`、`TREASURE`、`SHOP`、`HEAL`。
- 選項結果類型：`HP`、`GOLD`、`ATTACK`、`DEFENSE`、`SANITY`。
- JPA 實體欄位實際為 `Choice.resultType` 與 `Choice.resultValue`。
- `EventService.applyChoice()` 將結果套用至玩家；所有數值下限為 0。
- 初始事件由 `src/main/resources/data.sql` 產生。

## 戰鬥規則
- 傷害公式：`max(1, 攻擊力 - 防禦力 + 隨機浮動)`；浮動為 -2 到 +2。
- 一般怪物：惡靈、深淵爬蟲、古老守衛，實際數值由 `BattleService.createRandomMonster()` 決定。
- 最終 Boss：名稱 `Abyss Lord`；HP 180、攻擊 22、防禦 9。
- 勝利時目前額外獲得固定 50 金幣及等級 +1；一般怪物與 Boss 分別更新擊殺統計。
- 戰鬥紀錄儲存至 `battle_records/battle_record`，包含玩家快照與怪物快照。

## 資料庫
- 資料庫：`abyss_echo`
- 字元集：`utf8mb4`
- 連線設定可由環境變數覆蓋：
  - `DB_URL`
  - `DB_USERNAME`
  - `DB_PASSWORD`
  - `PORT`
- 預設連線：MySQL `localhost:3306/abyss_echo`
- 預設使用者：`root`
- 密碼：只從環境變數 DB_PASSWORD 讀取，不寫在任何檔案
- JPA 設定：`spring.jpa.hibernate.ddl-auto=update`
- 啟動時會執行 `data.sql`；`spring.sql.init.mode=always`

重要：`db/create_abyss_echo.sql` 的舊 choices 欄位仍是 `delta_hp/delta_gold/delta_sanity/delta_attack/delta_defense/next_event_id`。目前 Spring JPA 實體使用的是 `result_type/result_value`，因此進行資料庫初始化或修改時應以實體與 `data.sql` 為主要基準，並先確認實際表結構。

## 實體資料表對應
- `User`：`users`
- `PlayerSave`：`player_save`
- `Event`：`events`
- `Choice`：`choices`
- `BattleRecord`：`battle_records`（實體註解以程式為準）

## 美術與介面方向
- 暗黑奇幻：深黑、深藍、暗金。
- 禁止可愛風格；文字、光影與圖示需維持詭異、莊嚴、沉重氛圍。
- 保持可讀性與鍵盤、手機操作便利性。
- 頁面修改時需同步檢查對應 Thymeleaf attributes 與 JS/CSS selector。

## 修改時的工作流程
1. 先確認需求是前端、流程、資料庫還是部署問題。
2. 找出實際程式與表單/路由，不依據過時規格猜測。
3. 做最小變更；不重構已正常運作的程式。
4. 同步檔案包含 Java Controller、Service、Entity、Thymeleaf Template、CSS、JS。
5. 修改後執行 Maven 編譯或專案測試。
6. 回報變更檔案、驗證結果與尚未處理的風險。

## 回覆開發需求時的預期格式
- 說明判斷與修改範圍。
- 優先列出需要修改的實際檔案。
- 不猜測資料庫欄位或 API；先檢查實體、Repository 與 SQL。
- 提供可執行的最小變更。
- 修改後說明如何啟動與驗證。

## 啟動方式
- 在 `Java1/` 執行 Maven 包裝器或 Maven：`mvn spring-boot:run`
- 預先啟動 MySQL，建立或確認 `abyss_echo` 資料庫。
- 預設瀏覽網址：`http://localhost:8080/`
