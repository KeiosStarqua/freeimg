#!/usr/bin/env bash
# Install pinned test tools locally. No sudo, service registration, or system changes.
set -euo pipefail
cd "$(dirname "$0")/../.."
[[ $(uname -sm) == "Linux x86_64" ]] || { echo 'Use the platform instructions in README.md.' >&2; exit 1; }
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p .bin
fetch_tool() {
  local name="$1" url="$2" hash="$3"
  curl -fLSs --retry 3 --proto '=https' --proto-redir '=https' "$url" -o "$work/$name.tgz"
  echo "$hash  $work/$name.tgz" | sha256sum -c -
  tar -xOzf "$work/$name.tgz" "$name" > "$work/$name"
  install -m 755 "$work/$name" ".bin/$name"
  ".bin/$name" --version
}
fetch_tool freenet https://github.com/freenet/freenet-core/releases/download/v1.0.0/freenet-x86_64-unknown-linux-musl.tar.gz c4b7d1bda2b5fc06fc01bbea9a247c70bbf64b13c7ea44df81d557377077affc
fetch_tool fdev https://github.com/freenet/freenet-core/releases/download/v1.0.0/fdev-x86_64-unknown-linux-musl.tar.gz 0e6ab0e18f6cead5db497001f8aad6f51393f63e241cacdf857400ee6659888f
