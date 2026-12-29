#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
cargo_home="${CARGO_HOME:-$HOME/.cargo}"
# Use the rustup proxy when ~/.cargo/bin is not on PATH (pinned rust-toolchain.toml).
if [ -d "$cargo_home/bin" ]; then export PATH="$cargo_home/bin:$PATH"; fi
# Pinned toolchain (rust-toolchain.toml) + stable path remap keep the
# committed WASM byte-identical so contract-derived IDs do not drift.
export RUSTFLAGS="--remap-path-prefix=$cargo_home=/workspace/scratch/24e42e1998fe/build/cargo"
cargo build --release --locked --target wasm32-unknown-unknown -p fimgur-media-object
mkdir -p packages/contract-artifacts/dist
cp target/wasm32-unknown-unknown/release/fimgur_media_object.wasm packages/contract-artifacts/dist/fimgur-media-object.wasm
node -e 'const m=new WebAssembly.Module(require("fs").readFileSync(process.argv[1])); console.log(process.argv[1],WebAssembly.Module.exports(m).map(e=>e.name).join(","));if(!WebAssembly.Module.exports(m).some(e=>e.name==="update_state"))process.exit(1)' packages/contract-artifacts/dist/fimgur-media-object.wasm
