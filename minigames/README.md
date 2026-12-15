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
