# Examples for icon-gen

Examples that refer to [icon-gen](../icon-gen) in this repository with `workspace:*`, so they always run with the current implementation.

## Installation

Run the following in the root directory of the repository. See the [README of the repository](../../README.md#development).

```
$ mise install
$ pnpm install
```

## Usage

`icon-gen` must be built before running the examples, because they refer to `packages/icon-gen/dist`. The following in the root directory builds it and runs all the examples.

```
$ pnpm examples
```

To run an example individually, build `icon-gen` in the root directory, then run the script in this directory. The icons are output to `icons`.

```
$ pnpm build
$ cd packages/examples
```

`js` is JavaScript. `ts` is TypeScript, executed directly by Node.js (type stripping, Node.js 24 or later).

Generate from SVG.

```
$ pnpm js:svg
$ pnpm ts:svg
```

Generate from PNG.

```
$ pnpm js:png
$ pnpm ts:png
```

Generate with the specified file names.

```
$ pnpm filename
```

## License

MIT
