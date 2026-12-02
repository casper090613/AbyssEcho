# 深淵回響（Abyss Echo）

暗黑奇幻塔防網頁遊戲，支援桌面與手機瀏覽器。

## 玩法

放置三種防禦塔（暗影箭塔、深淵爆裂塔、寒霜塔），抵擋 15 波敵人。
第 15 波為 Boss「Abyss Lord」。擊殺敵人可獲得金幣；基地血量歸零即失敗。

## 功能

- 註冊／登入（BCrypt、Session）
- 進度存讀檔（每波自動存檔、手動存檔）
- 怪物與 Boss 血條、Canvas 向量特效、Web Audio 合成音效
- 手機觸控操作

## 技術

Java 21、Spring Boot 3.3.5、Spring MVC、Spring Data JPA、Thymeleaf、MySQL、
HTML／CSS／JavaScript（Canvas）、Maven

## 啟動

1. 安裝 MySQL，建立資料庫 `abyss_echo`（使用 `utf8mb4`）。
2. 設定環境變數 `DB_URL`、`DB_USERNAME`、`DB_PASSWORD`；`PORT` 為選用。
3. 在專案根目錄執行：

   ```powershell
   mvn spring-boot:run
   ```

4. 開啟 <http://localhost:8080/>。

## API

- `GET /api/save`：讀取登入使用者的存檔。
- `POST /api/save`：寫入登入使用者的存檔，請以 `application/json` 傳送。

## 遊玩示範

連結<https://youtu.be/CrgncuP3zx8?si=bqm74Msib3HOekgN>
