# 深淵回響（Abyss Echo）MVP 專案規格

## 專案目標
使用 Java Spring Boot + MySQL 製作一款單機黑暗奇幻 Roguelike 網頁遊戲。

---

## 技術

- Java 21
- Spring Boot 3
- Spring Data JPA
- Thymeleaf
- MySQL
- Bootstrap 5
- HTML/CSS/JavaScript

---

## 禁止使用

- React
- Vue
- WebSocket
- Spring Security
- Redis
- Docker
- JWT
- 微服務

---

## 專案架構

controller

service

repository

entity

engine

config

dto

---

## 頁面

1. Login
2. Home
3. Explore
4. Battle
5. Result

---

## 資料表

users

player_save

events

choices

battle_records

---

## API

POST /api/login

POST /api/register

POST /api/game/start

GET /api/explore/event

POST /api/explore/choice

POST /api/battle/start

POST /api/battle/action

GET /api/battle/state

POST /api/game/save

GET /api/result

---

## 遊戲流程

登入

↓

開始遊戲

↓

探索

↓

事件

↓

戰鬥

↓

Boss

↓

結局

---

## 核心玩法

玩家擁有：

- HP
- Attack
- Defense
- Gold
- Sanity
- Level

事件包含多個 Choice。

Choice 可以影響：

HP

Gold

Sanity

Attack

Defense

---

## 美術

Dark Fantasy

黑色

深藍

金色

禁止可愛風格。

---

## 開發原則

每一步都必須可以執行。

不要一次生成全部程式。

不要修改已完成功能。

遵守 MVC。

Repository 不要寫商業邏輯。

Service 不要直接操作 HTML。

Controller 保持精簡。
