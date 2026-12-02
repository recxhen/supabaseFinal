# supabaseFinal




# Codespaces 使用 Claude Code 快速步驟

### 1. 設定個人 Secret
1. 點 GitHub 右上角個人頭像 → **Settings** → 左側 **Codespaces** → **New secret**。
2. **Name**：填 `MYAI168_API_KEY`（勿填 `ANTHROPIC_API_KEY`）。
3. **Value**：貼上你的 MYAI168 金鑰。
4. **Repository access**：勾選本專案 → 點 **Add secret**。

### 2. 開啟 Codespace
- **第一次開**：在專案首頁點 **Code** → **Codespaces** → **Create codespace on main**，等建置完成。
- **已有舊的**：先 **Pull** 最新檔案 → 停止並重開 Codespace → 按 `Ctrl+Shift+P`（Mac：`Cmd+Shift+P`）執行 **Codespaces: Rebuild Container**。

### 3. 使用 Claude
1. 點編輯器右上角或左側邊欄的 **Claude 圖示**（若問 `Trust this folder` 選 **Yes**）。
2. 輸入任意問題測試，有回覆即完成（若跳登入視窗請按 **Cancel**，回頭檢查步驟 1 與 2）。