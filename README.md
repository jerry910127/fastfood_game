# 速食供應鏈經營大亨（手動版）

《速食供應鏈經營大亨》採用台灣正體中文，透過 Ruffle（WebAssembly）即可在瀏覽器中遊玩。

## 在本機遊玩

若已安裝 Python 3，請在專案根目錄執行 `python -m http.server 8000 --bind 127.0.0.1`，再用瀏覽器開啟 [http://127.0.0.1:8000/](http://127.0.0.1:8000/)。直接開啟 `index.html` 可能會讓瀏覽器無法載入遊戲。

## 部署到 GitHub Pages

1. 將專案檔案放在 GitHub 儲存庫的根目錄，保留 `fonts/` 和 `ruffle/` 的目錄結構。
2. 在儲存庫的 **Settings → Pages** 中，找到 **Build and deployment**。
3. 在 **Source** 下拉式選單中選擇 **Deploy from a branch**，將分支設為 `main`，資料夾設為 `/ (root)`，再按 **Save**。

## 遊戲字型

遊戲使用 Noto Sans TC 的字型子集，名稱為 `Fastfood UI Taiwan`。SWF 內嵌字型與 Ruffle 載入的 `fonts/cjk.ttf` 共用同一套字形。如需新增文字，請確認兩處都包含所需的字。詳見[字型授權條款](fonts/OFL.txt)。
