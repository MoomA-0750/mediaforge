# HANDOFF（2026-12-07 夜 時点・「今の状態」として上書き）

## 目的
mediaforge（ffmpeg / ImageMagick / yt-dlp のローカル Web UI、FastAPI + 単一 index.html）の依存更新・堅牢化・systemd 同梱・M3 Expressive 化。認証なし・0.0.0.0 待ち受けは本人の意図なので変えない。

## 今どこまでできたか
- 依存を最新に固定（`requirements.txt` 直接 / `requirements.lock` 全固定、`.venv`、`run.sh` は .venv の python）。fastapi 0.165.0 / uvicorn 0.54.0 / psutil 7.2.2 / aiofiles 25.1.0 / python-multipart 0.0.34
- yt-dlp 2026.10.26（pipx）。URL は http(s) のみ、`--` を挟む
- `DELETE /api/output-files` は outputs/downloads/uploads 内のみ（外は 403）。ブラウズ・読み出しは制限しない（意図）
- main.py の堅牢化（yt-dlp タイムアウト、JSON エラー処理、`/api/system` の非ブロック化、Task 参照保持、永続化の原子的書き込み、ダウンロード名のエンコード）
- Tailwind 3.4.17 とフォントを `static/vendor/` に同梱（外部通信なし）
- README・CONTEXT 更新（旧名 ffmpeg_studio は README のみにあり修正済み。ADR に旧名なし）
- systemd user unit を登録・起動済み（`systemd/install.sh`、`mediaforge.service` は enabled / active、http 200 確認、Linger=yes 済み）。操作は README 参照
- M3 Expressive の上書き層を `static/index.html` の `<style>` 末尾に追加（形・動き・state layer・switch・slider・nav）。Tailwind の radius も拡大。CRF/Bitrate 切替の未選択表示、スマホ下部ナビの切れ、select の省略も対応。確認は Video・Download（ダーク／ライト・デスクトップ／スマホ幅）のみ

- 全画面を点検済み（Home/Video/Download/Image/Files/Queue/Settings、12-03 に Trim/Crop/GIF をダーク・ライト×PC・スマホ、未選択・読み込み後で撮影）
- 12-03 の修正: Trim の波形が PC 幅で左3割しか描かれない（本数固定80本→幅に合わせる＋justify-between）／タイムライン両端のつまみが半分切れる（M3E 層で `#trim-timeline` を overflow:visible、波形・選択範囲は角丸を継承）／GIF の開始時間・長さの入力例「00:00:00」「5」が、空欄＝先頭から全体という実際の動作と食い違う（入力例を「先頭から」「全体」に）
- スマホで下部ナビが中身を隠して見えるのは全体撮り（fullPage）のときだけ。スクロールしきれば隠れない（確認済み）

- 12-05: 画面の日本語の文言を共通の決まりに合わせて見直した（丁寧語・短いボタン・数字や英字との間隔）。前後の一覧は `docs/ui-wording-ja.md`。commit 1d0f8f8、systemd に反映済み・GIF/Download を撮って崩れなしを確認。push はしていない（夜間モード、朝以降も温める指示）

- 12-07: **日本語・英語の両対応を作った（本人の依頼）。ブランチ `feat/i18n`、worktree は `~/Documents/git-cloned/mediaforge-i18n`。未反映・未 push**
  - 中身: `static/i18n.js`＋`static/i18n/{ja,en}.json`、設定に「言語（自動・日本語・English）」、画面に出る API エラーに `code`、`tests/test_i18n.py`。README の「言語」に使い方
  - 独立レビュー（change-reviewer）済み、指摘は反映した。直していないもの: 辞書が二つとも読めないと JS が出す文言は鍵のまま／削除・ffprobe・サムネイルの API エラーは英語のまま（画面にほぼ出ない）
  - 確認: 試験が通る。127.0.0.1:7861 で ja / en / fr、PC 幅と 360px の全画面、ジョブ・ファイル情報・ダイアログ・エラー文

## 残っていること
- `feat/i18n` の反映と push（本人の確認待ち。確認一覧に記録）
- 以下は前からの挙動（直すかは任意）
  - ファイル名をエスケープせず HTML・onclick に入れている所がある（`'` や `<` を含む名前で壊れる）
  - **不具合（確認済み）: 既定の libopenh264 は `-crf` を無視するので、Video の品質スライダーが効かない**（CRF 0 と 51 で出力が同じサイズ。クロップも `-crf 23` を渡している）。直し方の候補は、このコーデックではビットレート指定にする／CRF が効くコーデックを既定にする
  - 「完了を消去」は2秒後の再取得で元に戻る（消すための API が無い）
  - 未選択でも Image の開始・ダウンロード開始・完了を消去が有効な色。GIF は設定とボタンが出る
  - ファイル一覧（360px）で ffmpeg の札が付く行のサイズ表示がボタンに隠れる
  - 時刻表記の不揃い、ダウンロードの絞り込み欄に矢印が無い、GIF アイコンが小さい、スマホ上部の「--」（温度）に見出しが無い、クロップの X/Y/幅/高さの見出しだけ大文字化されない

## 次のセッションが最初にやること
1. `git status` と `git log main..feat/i18n` で状態を確認
2. 本人が了承していれば: `git merge feat/i18n && systemctl --user restart mediaforge && git worktree remove ../mediaforge-i18n && git push`（HANDOFF と README も確認）
3. 戻すとき: merge commit を `git revert -m 1`（fast-forward になった場合は該当 commit を revert）して再起動

## 本人の判断（解決済み）
- フォントは Inter のまま（Roboto Flex にはしない）。M3E 化の commit は push 済み

## 触ってはいけないもの・注意
- **このフォルダの `static/` は稼働中のサービスがそのまま配信する。反映したくない変更は worktree で作る**
- 画面の文言は直接書かず辞書へ（両言語）。`python3 -m unittest discover tests`
- Web アプリで配布物（版）は無いので appshelf には載せていない
- 画面の撮り方: uploads/ に ffmpeg の testsrc2 で試験動画を作り、Playwright で `trimFilesChanged([{path,name}])` などを呼ぶと中身ありの画面になる（撮り終えたら動画は消す）
- 待ち受け 0.0.0.0・認証なしは意図。変えない
- systemd のサービスは動かしたままにしてある（`systemctl --user restart mediaforge` で `index.html`・`main.py` の変更が反映される。止めるなら `./systemd/install.sh uninstall`）
- M3E を戻す: `git revert ccefc63`（その後のナビ調整は 76f42c1）。M3E はブロックごと消せば元に戻る
- `.venv`・`completed_outputs.json`・`uploads/ outputs/ downloads/` は .gitignore 済み
- sudo はパスワードなし無効（`passwordless-sudo check` = off）

## 資料
README.md（起動・systemd・API・構成）／CONTEXT.md（用語）／docs/adr/（キュー・バッチの決定）
