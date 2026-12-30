# npm-icon-gen

[![Support Node of LTS](https://img.shields.io/badge/node-LTS-brightgreen.svg)](https://nodejs.org/)
[![npm version](https://badge.fury.io/js/icon-gen.svg)](https://badge.fury.io/js/icon-gen)
![test](https://github.com/akabekobeko/npm-icon-gen/actions/workflows/test.yml/badge.svg)

Generate an icon files from the **SVG** or **PNG** files.

## Support formats

Supported the output format of the icon are following.

| Platform | Icon                                |
| -------: | ----------------------------------- |
|  Windows | `app.ico` or specified name.        |
|    macOS | `app.icns` or specified name.       |
|  Favicon | `favicon.ico` and `favicon-XX.png`. |

## Installation

```
$ npm install icon-gen
```

Requires **Node.js 24** or later. This package is **ESM only**; use `import` instead of `require`.

## Usage

SVG and PNG are automatically selected from the `input` path. If the path indicates a file **SVG**, if it is a directory it will be a **PNG** folder.

### SVG

SVG files are rendering to PNG in [sharp](https://www.npmjs.com/package/sharp). Rendering is done in memory, no temporary file is written.

```js
import icongen from "icon-gen";

icongen("./sample.svg", "./icons", { report: true })
  .then((results) => {
    console.log(results);
  })
  .catch((err) => {
    console.error(err);
  });
```

Stopped using [svg2png](https://www.npmjs.com/package/svg2png) because of its dependency on [phantomjs](https://www.npmjs.com/package/phantomjs), which is deprecated.

The quality of PNG generated from SVG will change, so if you need the previous results, use `icon-gen v2.1.0` (old version).

```
$ npm install icon-gen@2.1.0
```

In the future, I may add SVG to PNG conversion by Chromium via [puppeteer-core](https://www.npmjs.com/package/puppeteer-core) in addition to [sharp](https://www.npmjs.com/package/sharp).

### PNG

Generate an icon files from the directory of PNG files.

```js
import icongen from "icon-gen";

icongen("./images", "./icons", { report: true })
  .then((results) => {
    console.log(results);
  })
  .catch((err) => {
    console.error(err);
  });
```

Required PNG files is below. Favicon outputs both the ICO and PNG files (see: [audreyr/favicon-cheat-sheet](https://github.com/audreyr/favicon-cheat-sheet)).

|     Name |      Size |   ICO    |   ICNS   | Fav ICO  | Fav PNG  |
| -------: | --------: | :------: | :------: | :------: | :------: |
|   16.png |     16x16 | &#10004; | &#10004; | &#10004; |          |
|   24.png |     24x24 | &#10004; |          | &#10004; |          |
|   32.png |     32x32 | &#10004; | &#10004; | &#10004; | &#10004; |
|   48.png |     48x48 | &#10004; |          | &#10004; |          |
|   57.png |     57x57 |          |          |          | &#10004; |
|   64.png |     64x64 | &#10004; | &#10004; | &#10004; |          |
|   72.png |     72x72 |          |          |          | &#10004; |
|   96.png |     96x96 |          |          |          | &#10004; |
|  120.png |   120x120 |          |          |          | &#10004; |
|  128.png |   128x128 | &#10004; | &#10004; |          | &#10004; |
|  144.png |   144x144 |          |          |          | &#10004; |
|  152.png |   152x152 |          |          |          | &#10004; |
|  195.png |   195x195 |          |          |          | &#10004; |
|  228.png |   228x228 |          |          |          | &#10004; |
|  256.png |   256x256 | &#10004; | &#10004; |          |          |
|  512.png |   512x512 |          | &#10004; |          |          |
| 1024.png | 1024x1024 |          | &#10004; |          |          |

To make it a special size configuration, please specify with `ico`,`icns` and `favicon` options.

### Buffer

If the source is already in memory, it can be specified as `Buffer` (`Uint8Array`) instead of the path. The source is not written to a file.

```js
import icongen from "icon-gen";

// SVG: Binary of the SVG file
const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" ...>');
await icongen(svg, "./icons", { report: true });

// PNG: Array of binaries of the PNG files
const pngs = [png16, png24, png32, png48, png64, png128, png256];
await icongen(pngs, "./icons", { report: true, ico: {} });
```

- A single binary must be **SVG**. The other formats are rejected.
- An array is a set of **PNG** instead of the directory. The size is detected from the content of each image, so the order does not matter. The image must be a square, the sizes must not be duplicated, and all the sizes required by the options must be included.
- Files referenced from the SVG binary (e.g. `<image href="./logo.png">`) are not loaded because the binary has no base path. Embed them as a data URI, or specify the path of the SVG file.
- A stream is not supported. Read it into a binary first, e.g. `buffer(stream)` of `node:stream/consumers`.
- The binary is decoded by [sharp](https://www.npmjs.com/package/sharp) the same as a file. If it comes from an untrusted source, limit the size of the binary before passing it.

## Node API

### icongen

**icongen** is promisify function.

`icongen(src, dest[, options])`

| Name    | Type                             | Description                                                                                                                                   |
| ------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| src     | `String`, `Buffer` or `Buffer[]` | Path of the **SVG file** or **PNG files directory** that becomes the source. Or binary of the **SVG file**, or binaries of the **PNG files**. |
| dest    | `String`                         | Destination directory path.                                                                                                                   |
| options | `Object`                         | see: _Options_.                                                                                                                               |

_Options:_

```js
const options = {
  report: true,
  ico: {
    name: "app",
    sizes: [16, 24, 32, 48, 64, 128, 256],
  },
  icns: {
    name: "app",
    sizes: [16, 32, 64, 128, 256, 512, 1024],
  },
  favicon: {
    name: "favicon-",
    pngSizes: [32, 57, 72, 96, 120, 128, 144, 152, 195, 228],
    icoSizes: [16, 24, 32, 48, 64],
    png: true,
    ico: true,
  },
};
```

If all image options (`ico`,`icns`, `favicon`) are omitted, all images are output with their default settings.

```js
// Output an all images with default settings
const options = {
  report: true,
};
```

If individual image option is omitted, default setting is used. If there is a format that you do not want to output, specify others and omit that image.

```js
// Without ICNS
const options = {
  report: true,
  ico: {}
  favicon: {}
}
```

| Name    | Type      | Description                                                        |
| ------- | --------- | ------------------------------------------------------------------ |
| report  | `Boolean` | Display the process reports. Default is `false`, disable a report. |
| ico     | `Object`  | Output setting of ICO file.                                        |
| icns    | `Object`  | Output setting of ICNS file.                                       |
| favicon | `Object`  | Output setting of Favicon file (PNG and ICO).                      |

_`ico`, `icns`_

| Name  | Type       | Default         | Description                  |
| ----- | ---------- | --------------- | ---------------------------- |
| name  | `String`   | `app`           | Name of an output file.      |
| sizes | `Number[]` | `[Defaults...]` | Structure of an image sizes. |

_`favicon`_

| Name     | Type       | Default         | Description                                                                                                                                            |
| -------- | ---------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| name     | `String`   | `favicon-`      | Prefix of an output PNG files. Start with the alphabet, can use `-` and `_`. This option is for PNG. The name of the ICO file is always `favicon.ico`. |
| pngSizes | `Number[]` | `[Defaults...]` | Size structure of PNG files to output.                                                                                                                 |
| icoSizes | `Number[]` | `[Defaults...]` | Structure of an image sizes for ICO.                                                                                                                   |
| png      | `Boolean`  | `true`          | `false` to not output the PNG files.                                                                                                                   |
| ico      | `Boolean`  | `true`          | `false` to not output the ICO file (`favicon.ico`).                                                                                                    |

Favicon outputs both the PNG files and `favicon.ico` by default. An empty array of the sizes means the default sizes, so specify `png: false` or `ico: false` to output only one of them.

```js
// Only PNG files of the specified sizes: icons-16.png, icons-48.png, icons-128.png
const options = {
  favicon: {
    name: "icons-",
    pngSizes: [16, 48, 128],
    ico: false,
  },
};
```

## CLI

```
Usage:  icon-gen [options]

Generate an icon from the SVG or PNG file.
If "--ico", "--icns", "--favicon" is not specified, everything is output in the standard setting.

Options:
  -i, --input <Path>           Path of the SVG file or PNG file directory.
  -o, --output <Path>          Path of the output directory.
  -r, --report                 Display the process reports, default is disable.
  --ico                        Output ICO file with default settings, option is "--ico-*".
  --ico-name <Name>            ICO file name to output.
  --ico-sizes [Sizes]          PNG size list to structure ICO file
  --icns                       Output ICNS file with default settings, option is "--icns-*".
  --icns-name <Name>           ICO file name to output.
  --icns-sizes [Sizes]         PNG size list to structure ICNS file
  --favicon                    Output Favicon files with default settings, option is "--favicon-*".
  --favicon-name <Name>        prefix of the PNG file. Start with the alphabet, can use "-" and "_"
  --favicon-png-sizes [Sizes]  Sizes of the Favicon PNG files
  --favicon-ico-sizes [Sizes]  PNG size list to structure Favicon ICO file
  --no-favicon-png             Do not output the Favicon PNG files
  --no-favicon-ico             Do not output the Favicon ICO file (favicon.ico)
  -v, --version                output the version number
  -h, --help                   output usage information

Examples:
  $ icon-gen -i sample.svg -o ./dist -r
  $ icon-gen -i ./images -o ./dist -r
  $ icon-gen -i sample.svg -o ./dist --ico --icns
  $ icon-gen -i sample.svg -o ./dist --ico --ico-name sample --ico-sizes 16,32
  $ icon-gen -i sample.svg -o ./dist --icns --icns-name sample --icns-sizes 16,32
  $ icon-gen -i sample.svg -o ./dist --favicon --favicon-name=favicon-  --favicon-png-sizes 16,32,128 --favicon-ico-sizes 16,32
  $ icon-gen -i sample.svg -o ./dist --favicon --favicon-png-sizes 16,48,128 --no-favicon-ico

See also:
  https://github.com/akabekobeko/npm-icon-gen
```

## Development

Tools are managed by [mise](https://mise.jdx.dev/). Node.js and [pnpm](https://pnpm.io/) are installed based on `mise.toml`.

```
$ mise install
$ pnpm install
$ pnpm build
$ pnpm test
$ pnpm check
```

| Script           | Description                                            |
| ---------------- | ------------------------------------------------------ |
| `pnpm build`     | Compile TypeScript to `dist`.                          |
| `pnpm typecheck` | Type check without emitting files.                     |
| `pnpm test`      | Run unit tests by [Vitest](https://vitest.dev/).       |
| `pnpm lint`      | Lint by [Biome](https://biomejs.dev/).                 |
| `pnpm format`    | Format by Biome.                                       |
| `pnpm check`     | Lint, format and organize imports by Biome (auto fix). |

### Release

Release notes are drafted automatically by [Release Drafter](https://github.com/release-drafter/release-drafter) every time a pull request is merged into `main`.

- Pull requests are labeled from the branch name prefix (`feat/`, `fix/`, `refactor/`, `docs/`, `chore/`) and grouped by that label in the release notes.
- The next version is a patch update by default. Add the `release:minor` label to a pull request to make it a minor update.
- A pull request with breaking changes must have the `release:major` label, which makes the next version a major update.

1. Update `version` in `package.json` to match the draft.
2. Publish the draft in [Releases](https://github.com/akabekobeko/npm-icon-gen/releases). The tag is created at the same time.
3. Run `pnpm publish`.

# ChangeLog

- [Releases](https://github.com/akabekobeko/npm-icon-gen/releases)

# License

- [MIT](LICENSE.txt)
