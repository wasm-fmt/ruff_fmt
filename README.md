[![Test](https://github.com/wasm-fmt/ruff_fmt/actions/workflows/test.yml/badge.svg)](https://github.com/wasm-fmt/ruff_fmt/actions/workflows/test.yml)

# Python formatter for WebAssembly

Format Python with [Ruff](https://github.com/astral-sh/ruff).
Use the JavaScript API or [load the component](#component-hosts) in a host such as Wasmtime.

## Install

[![npm](https://img.shields.io/npm/v/@wasm-fmt/ruff_fmt?color=3572A5)](https://www.npmjs.com/package/@wasm-fmt/ruff_fmt)

```bash
npm install @wasm-fmt/ruff_fmt
```

[![jsr.io](https://jsr.io/badges/@fmt/ruff-fmt?color=3572A5)](https://jsr.io/@fmt/ruff-fmt)

```bash
npx jsr add @fmt/ruff-fmt
```

## Usage

### Node.js, Deno and Bun

```javascript
import { format } from "@wasm-fmt/ruff_fmt";

const input = `x = {  'a':37,'b':42,

'c':927}

y = 'hello ''world'
z = 'hello '+'world'
a = 'hello {}'.format('world')
class foo  (     object  ):
  def f    (self   ):
    return       37*-+2
  def g(self, x,y=42):
      return y
def f  (   a ) :
  return      37+-+a[42-x :  y**3]`;

const formatted = format(input, "main.py", {
	indent_style: "space",
	indent_width: 4,
	line_width: 88,
	quote_style: "double",
	magic_trailing_comma: "respect",
});
console.log(formatted);
```

### Web

Call `init()` once before formatting. It fetches `ruff_fmt_bg.wasm` relative to the web module.

```javascript
import init, { format } from "@wasm-fmt/ruff_fmt/web";

await init();

const input = `x = {  'a':37,'b':42,

'c':927}`;

const formatted = format(input, "main.py");
console.log(formatted);
```

### Vite

```javascript
import init, { format } from "@wasm-fmt/ruff_fmt/vite";

await init();
console.log(format("x=42\n"));
```

## npm entry points

- `.` selects `./node` for Node.js and Bun, `./bundler` for Deno and Webpack, and `./esm` by default.
- `./node` loads the core from disk on import.
- `./esm` and `./bundler` require support for Wasm source phase imports (`import source`).
- `./web` and `./vite` expose `init()` and `initSync(bytesOrModule)`.
- `./factory` exports `createFormatter(bytesOrModule)` to create an independent instance from the core Wasm.
- `./wasm` resolves to `ruff_fmt_bg.wasm`, the core used by the JavaScript bindings.
- `./component` resolves to `ruff_fmt.component.wasm` for Component Model hosts.

JSR exposes `@fmt/ruff-fmt` and its `/node`, `/esm`, `/bundler`, `/web` and `/factory` subpaths.

## Component hosts

Choose a [GitHub release](https://github.com/wasm-fmt/ruff_fmt/releases) that includes `ruff_fmt.component.wasm`
or extract `package/ruff_fmt.component.wasm` from the npm tarball.
Load this file directly in Wasmtime. It embeds `ruff_fmt_bg.wasm` and runs without Node.js.

The component implements the [Bridge `plugin` world](https://github.com/wasm-fmt/bridge/blob/v0.2.1/wit/bridge.wit)
from `wasm-fmt:bridge@0.2.0` and requires no host imports.

Call `formatter.format` with `ranges` set to `none` for a whole file. Set `config` to `none` for defaults
or encode a JSON object such as `{"quote_style":"single"}` as UTF-8 bytes for the `inline` variant.

## Range formatting

`formatRanges` takes half-open UTF-8 byte ranges.

```javascript
import { formatRanges } from "@wasm-fmt/ruff_fmt";

const source = "x=1\ny=2\n";
const formatted = formatRanges(source, [{ start: 0, end: 3 }]);
```

Pass one range to format part of the file. An empty list leaves the source unchanged.
Ruff rejects multiple ranges in one call.

## Build from source

Install Rust with rustup, Node.js (see `.node-version`) and [just](https://just.systems/).
Run these commands from the repository root to build both Wasm files and the JS bindings in `pkg/`.

```sh
npm install --ignore-scripts --no-package-lock
version=$(node -p 'require("./package.json").devDependencies["@wasm-fmt/bindgen"]')
cargo install wasm-fmt-component --locked --version "$version"
just build
just test-node
```

## dprint plugin

The dprint plugin from this repository is deprecated. Use the [Ruff plugin for dprint](https://dprint.dev/plugins/ruff).
