# alex-lin-lab.com 首頁

列出專案與筆記的靜態首頁，沒有框架、後端與資料庫；內容都在 `site/assets/projects.json`

## 本機預覽

需要 Docker Desktop

```bash
npm run dev
```

開啟 http://localhost:8090 ；「開啟專案」在本機會顯示 404，正式站才有那些路徑

## 新增專案

1. 圖片放進 `site/assets/images/`，建議 1280×800（16:10）的 PNG 或 WebP；截圖使用測試資料
2. 在 `projects.json` 對應學期的 `projects` 加一筆，可以複製現有的專案再修改
3. 執行 `npm test`，會檢查欄位、圖片路徑與重複代號
4. commit、push，再依[部署說明](docs/部署說明.md)上線

| 欄位 | 說明 |
| --- | --- |
| `id` | 小寫英數與 `-`，不可重複；`https://alex-lin-lab.com/#id` 會直接打開該專案的說明 |
| `status` | `running` 運作中、`ended` 已結束（不顯示「開啟專案」） |
| `login` | 是否顯示「需要登入」 |
| `tint` | 圖片底色：`green`、`blue`、`amber`、`rose`、`violet`、`teal`，深淺兩種色系都已配好 |
| `url`、`repo` | 專案網址與 GitHub；`repo` 可以省略 |
| `steps`、`tech`、`note` | 側欄的運作步驟、技術概要與補充；`note` 可以省略 |

新學期加在 `semesters` 的**最前面**。第一個學期顯示大圖卡片，其他學期自動改成精簡清單。「個人練習」不是學期，設定了 `featured` 所以固定顯示大圖卡片，放在 `semesters` 的最後面

## 筆記與個人簡介

筆記加在 `notes`。個人簡介目前是 `null`，不會顯示；改成下面的格式就會出現在標題下方：

```json
"profile": {
  "intro": "一段簡介",
  "links": [{ "name": "GitHub", "url": "https://github.com/alexlin083" }]
}
```

這是公開頁面，不放學號、密碼、主機 IP；組員姓名要先徵得同意
