# HANDOFF（2026-12-08 朝 時点・「今の状態」として上書き）

## 目的
mediaforge（ffmpeg / ImageMagick / yt-dlp のローカル Web UI、FastAPI + 単一 index.html）を本人用に保守する。直近の依頼の日本語・英語の両対応は、反映・push まで終わった。認証なし・0.0.0.0 待ち受けは本人の意図なので変えない。

## 今どこまでできたか
### 日英両対応（本人の依頼、12-07）: **反映・push 済み**（12-08 朝、本人の了承）
- merge commit `352b3a0`（`feat/i18n` のブランチと worktree は削除済み）。systemd のサービスは再起動済み
- 中身: `static/i18n.js`＋`static/i18n/{ja,en}.json`、設定に「言語（自動・日本語・English）」、画面に出る API エラーに `code`/`params`、`tests/test_i18n.py`、README の「言語」
- 決めたこと:
  - 「自動」は `navigator.languages` の**先頭だけ**を見る（日本語なら ja、他と判定不能は en）
  - 切り替えは再読み込みなし（選んだファイルや入力を保つ）
  - HTML に直接書く既定の文言は英語（辞書が読めないときに英語が出る。試験が en.json との一致を見る）
  - ffmpeg などの出力と利用者のファイル名は訳さない
- 反映後の確認: 試験 7 件、7860 を ja / en / fr で開いて表示言語を確認（コンソールのエラーは元からの favicon.ico の 404 だけ）
- 直していないもの: 辞書が二つとも読めないと JS が出す文言は鍵のまま／削除・ffprobe・サムネイルの API エラーは英語のまま（画面にほぼ出ない）

### それ以前（`main` に反映済み・systemd で稼働中）
- 依存の版固定（`requirements.txt` / `requirements.lock`、`.venv`）、yt-dlp 2026.10.26（pipx、URL は http(s) のみ・`--` を挟む）
- 堅牢化（出力の削除は outputs/downloads/uploads 内のみ。ブラウズ・読み出しは制限しないのが意図）、Tailwind とフォントを `static/vendor/` に同梱
- systemd user unit（enabled / active、Linger=yes）。M3 Expressive の見た目（push 済み。フォントは Inter のままと本人が決めた）
- 12-03 の画面の不具合修正、12-05 の日本語の文言見直し（1d0f8f8、反映・push 済み。前後の一覧は `docs/ui-wording-ja.md`）

## 本人の判断待ち（phase-board の確認一覧にある）
- （任意）CRF が効かない不具合を直すか（下の「残っていること」。12-08 の反映の依頼では対象外）

## 残っていること
- 以下は両対応より前からの挙動（直すかは任意）
  - **不具合（確認済み）: 既定の libopenh264 は `-crf` を無視するので、Video の品質スライダーが効かない**（CRF 0 と 51 で出力が同じサイズ。クロップも `-crf 23` を渡している）。直し方の候補は、このコーデックではビットレート指定にする／CRF が効くコーデックを既定にする
  - ファイル名をエスケープせず HTML・onclick に入れている所がある（`'` や `<` を含む名前で壊れる）
  - 「完了を消去」は2秒後の再取得で元に戻る（消すための API が無い）
  - 未選択でも Image の開始・ダウンロード開始・完了を消去が有効な色。GIF は未選択でも設定とボタンが出る
  - ファイル一覧（360px）で ffmpeg の札が付く行のサイズ表示がボタンに隠れる
  - 時刻表記の不揃い、ダウンロードの絞り込み欄に矢印が無い、GIF アイコンが小さい、スマホ上部の「--」（温度）に見出しが無い、クロップの X/Y/幅/高さの見出しだけ大文字化されない

## 次のセッションが最初にやること
- 決まった作業は無い。依頼が来たら `git status` を確認して始める
- 両対応を戻すとき: `git revert -m 1 352b3a0 && systemctl --user restart mediaforge`、その後 push

## 触ってはいけないもの・注意
- **このフォルダの `static/` は稼働中のサービスがそのまま配信する（再起動しなくても反映される）。反映したくない変更は worktree で作る**。`main.py` の反映には `systemctl --user restart mediaforge`（キューは消える）
- 画面の文言は直接書かず辞書へ、両言語を同じ commit で
- 画面の撮り方: uploads/ に ffmpeg の testsrc2 で試験動画を作り、Playwright で `trimFilesChanged([{path,name}])` などを呼ぶ。言語は `browser.newContext({locale})` で変える。試験サーバーは別の worktree で `.venv`（このフォルダのもの）を使い 127.0.0.1 の別ポートで起動する。撮り終えたら動画と出力は消す
- 裏で動かしている作業は無い（試験サーバーは全部終了。7860 の systemd サービスは動かしたまま）
- 待ち受け 0.0.0.0・認証なしは意図。Web アプリなので appshelf には載せていない
- M3E を戻す: `git revert ccefc63`（ナビ調整は 76f42c1）。サービスを外す: `./systemd/install.sh uninstall`
- `.venv`・`completed_outputs.json`・`uploads/ outputs/ downloads/` は .gitignore 済み。sudo はパスワードなし無効
- /home の空きは約 17GB（12-07）。大きな生成物を残さない

## 資料
README.md（起動・systemd・API・構成。言語の節もここ）／CONTEXT.md（用語）／docs/adr/（キュー・バッチの決定）／docs/ui-wording-ja.md
