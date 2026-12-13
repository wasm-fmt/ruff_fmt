set windows-shell := ["powershell.exe", "-NoLogo", "-Command"]
set shell := ["bash", "-cu"]

_default:
	@just --list -u

alias test := test-rust

[group('test')]
test-rust:
	cargo test

[group('test')]
test-bun:
	bun test test_bun

[group('test')]
test-deno:
	deno test test_deno --allow-read --parallel

[group('test')]
test-node:
	node --test "test_node/*.test.mjs"

[group('test')]
test-wasm: test-node test-deno test-bun

[group('test')]
test-all: test-rust test-wasm

build:
	cargo build --locked --target wasm32-unknown-unknown --release
	wasm-fmt-component build target/wasm32-unknown-unknown/release/ruff_fmt.wasm target/ruff_fmt_bg.wasm
	npm run build:bindings

fmt:
	cargo fmt --all
	taplo fmt .
	dprint fmt

check:
	cargo check --all
	cargo clippy --all -- -D warnings
	cargo fmt --all --check
	taplo fmt --check .
	dprint check
	deno check bindings/ruff_fmt_binding.js

audit:
	cargo audit

ready:
	just check
	just build
	just test-all
	cd pkg && npm pack --dry-run
	cd pkg && npx jsr publish --dry-run

# Follow the pinned Ruff release. Use --dry-run to preview the local version and tag.
version requested="":
	#!/usr/bin/env bash
	set -euo pipefail
	requested={{quote(requested)}}
	if [[ "$requested" == --dry-run ]]; then
		exec node ./scripts/ruff_version.mjs --dry-run
	fi

	version=$(node ./scripts/ruff_version.mjs "$requested")
	if git show-ref --quiet --verify "refs/tags/v$version"; then
		echo "Tag v$version already exists" >&2
		exit 1
	fi

	files=(Cargo.toml Cargo.lock package.json jsr.jsonc)
	if ! git diff --quiet HEAD -- "${files[@]}"; then
		echo "Commit pending changes to the version files first" >&2
		exit 1
	fi

	cargo set-version "$version"
	node ./scripts/sync_version.mjs "$version"
	git commit -m "$version" -- "${files[@]}"
	git tag -a "v$version" -m "$version"
