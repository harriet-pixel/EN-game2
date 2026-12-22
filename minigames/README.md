# 小遊戲

每個小遊戲放在自己的資料夾，入口是 `index.html`，例如：

```
minigames/
  games.json
  word-match/
    index.html
    ...（圖片、音效等）
```

然後在 `games.json` 加一筆，網站的「小遊戲」頁就會出現它：

```json
[
  {"title": "單字配對", "description": "把單字和圖片配成一對", "icon": "🧩", "path": "minigames/word-match/index.html"}
]
```

- `title`：遊戲名稱（必填）
- `path`：入口檔案，必須在 `minigames/` 底下、以 `.html` 結尾（必填）
- `description`、`icon`：說明文字和圖示（選填）

## 共用的老師頭像

老師角色的頭像放在 `minigames/shared/teacher.webp`，所有小遊戲都用同一張。
遊戲裡直接引用即可（遊戲在 `minigames/<遊戲名>/index.html` 時，路徑是 `../shared/teacher.webp`）。
想換頭像時，只要替換這一個檔案，所有遊戲都會一起更新。

## 目前的小遊戲

- `balloon-adventure`：氣球大冒險
- `snakes-ladders`：蛇梯棋
- `gem-dig`：挖寶石（依匯入的圖片或文字自動生成棋盤，點格子抽寶石／星星）
- `tangyuan-stall`：冬夜湯圓攤（像素風顧客點餐，答題做湯圓，試吃給星星；累積星星會由顧客送出網站的服裝）

每個遊戲資料夾裡放 `index.html` 和 `preview.webp`（卡片縮圖，建議 640×400）。
在 `games.json` 的 `storage` 欄位登記遊戲用到的 localStorage 前綴與 IndexedDB 名稱，
「小遊戲」分頁的「匯出遊玩紀錄」才會一併備份。
