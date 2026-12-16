#!/bin/bash
# tmp で zip をビルドして GitHub Release として公開するスクリプト。
set -euo pipefail

version=$(jq -r .version manifest.json)
tag="v${version}"
app_name=$(basename "$PWD")
tmp_dir=$(mktemp -d)
trap 'rm -rf "$tmp_dir"' EXIT
zip_path="${tmp_dir}/${app_name}-v${version}.zip"

# Release を作ると tag は既定ブランチの先頭に付くため、
# 未コミット・未 push の内容が Release から漏れないようにする
if [ -n "$(git status --porcelain)" ]; then
  echo "エラー: コミットされていない変更があります" >&2
  exit 1
fi
if [ "$(git rev-parse HEAD)" != "$(git rev-parse '@{u}')" ]; then
  echo "エラー: push されていないコミットがあります" >&2
  exit 1
fi

# manifest.json と icons/ と src/ を tmp の zip に圧縮（テストファイルは含めない）
zip -r "$zip_path" manifest.json icons src -x "*.test.js" "*.DS_Store"

# 同じ tag で作り直せるように、既存の Release と tag を削除する
if gh release view "$tag" >/dev/null 2>&1; then
  gh release delete "$tag" --yes --cleanup-tag
fi
if git rev-parse --verify --quiet "refs/tags/${tag}" >/dev/null; then
  git tag -d "$tag" >/dev/null
fi

notes=$(cat <<NOTES
## 概要
現在のタブのURLとタイトルを \`<a href="URL" target="_blank">タイトル</a>\` 形式でクリップボードにコピーするChrome拡張機能です。
アイコンをクリックするだけでコピーされ、ポップアップは自動で閉じます。

## インストール方法
1. 添付の \`${app_name}-v${version}.zip\` をダウンロードして展開する
2. \`chrome://extensions/\` を開き、右上の「デベロッパーモード」をオンにする
3. 「パッケージ化されていない拡張機能を読み込む」をクリックする
4. 展開したディレクトリ（\`manifest.json\` がある場所）を選択する
NOTES
)

gh release create "$tag" "$zip_path" --title "$tag" --notes "$notes"
