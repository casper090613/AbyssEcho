# 專案圖表集

## 1. 畫面 / 架構設計圖（Flow）
```mermaid
flowchart TD
  Browser[使用者瀏覽器]
  subgraph Frontend
    Templ[Thymeleaf Templates]
    Static[Static CSS/JS]
  end
  subgraph Backend
    Controller[GameController]
    Service[BattleService / UserService / EventService]
    Repo[Spring Data Repositories]
    DB[(MySQL)]
  end
  Browser --> Templ
  Browser --> Static
  Templ --> Controller
  Controller --> Service
  Service --> Repo
  Repo --> DB
```

## 2. Prototype 純 demo（前端互動示意）
- 檔案：`prototype-demo/index.html`、`prototype-demo/styles.css`、`prototype-demo/script.js`
- 功能：本地前端示範戰鬥流程（不連後端）

## 3. 實際專案結構圖
```mermaid
flowchart TB
  root((勇者決鬥巨龍 / Java1))
  root --> pom[pom.xml]
  root --> src[src/main]
  src --> java[java/com/abyss/echo]
  src --> resources[resources]
  java --> controller[controller/GameController.java]
  java --> service[service/*.java]
  java --> entity[entity/*.java]
  resources --> templates[templates/*.html]
  resources --> static[static/css/styles.css]
  root --> target[target/...]
```

## 4. 資料庫關聯結構圖（ER）
```mermaid
erDiagram
  APP_USER {
    BIGINT id PK
    VARCHAR username
  }
  PLAYER_SAVE {
    BIGINT id PK
    BIGINT user_id FK
    VARCHAR name
    INT hp
    INT gold
  }
  BATTLE_RECORD {
    BIGINT id PK
    BIGINT user_id FK
    VARCHAR player_name
    VARCHAR monster_name
    DATETIME fought_at
  }
  APP_USER ||--o{ PLAYER_SAVE : "has"
  APP_USER ||--o{ BATTLE_RECORD : "has"
  PLAYER_SAVE }o--|| BATTLE_RECORD : "(optional)"
```


---

更多圖表我也可以輸出為 PDF/圖片，或把 Mermaid 轉成 PNG 檔案供簡報使用（需要你允許我產生檔案）。