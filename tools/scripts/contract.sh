#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
cargo_home="${CARGO_HOME:-$HOME/.cargo}"
# Use the rustup proxy when ~/.cargo/bin is not on PATH (pinned rust-toolchain.toml).
if [ -d "$cargo_home/bin" ]; then export PATH="$cargo_home/bin:$PATH"; fi
# Pinned toolchain (rust-toolchain.toml) + stable path remap keep the
# committed WASM byte-identical so contract-derived IDs do not drift.
export RUSTFLAGS="--remap-path-prefix=$cargo_home=/workspace/scratch/24e42e1998fe/build/cargo"
cargo build --release --locked --target wasm32-unknown-unknown -p fimgur-media-object -p fimgur-social-object -p fimgur-view-object -p fimgur-user-vault
mkdir -p packages/contract-artifacts/dist
cp target/wasm32-unknown-unknown/release/fimgur_media_object.wasm packages/contract-artifacts/dist/freeimg-media-object.wasm
cp target/wasm32-unknown-unknown/release/fimgur_social_object.wasm packages/contract-artifacts/dist/freeimg-social-object.wasm
cp target/wasm32-unknown-unknown/release/fimgur_view_object.wasm packages/contract-artifacts/dist/freeimg-view-object.wasm
cp target/wasm32-unknown-unknown/release/fimgur_user_vault.wasm packages/contract-artifacts/dist/freeimg-user-vault.wasm
for wasm in packages/contract-artifacts/dist/freeimg-media-object.wasm packages/contract-artifacts/dist/freeimg-social-object.wasm packages/contract-artifacts/dist/freeimg-view-object.wasm; do
  node -e 'const m=new WebAssembly.Module(require("fs").readFileSync(process.argv[1])); console.log(process.argv[1],WebAssembly.Module.exports(m).map(e=>e.name).join(","));for(const n of ["validate_state","update_state","summarize_state","get_state_delta"])if(!WebAssembly.Module.exports(m).some(e=>e.name===n))process.exit(1)' "$wasm"
done
node -e 'const m=new WebAssembly.Module(require("fs").readFileSync(process.argv[1])); console.log(process.argv[1],WebAssembly.Module.exports(m).map(e=>e.name).join(","));for(const n of ["process"])if(!WebAssembly.Module.exports(m).some(e=>e.name===n))process.exit(1)' packages/contract-artifacts/dist/freeimg-user-vault.wasm
