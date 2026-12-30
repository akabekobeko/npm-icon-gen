# icon-gen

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

### Overrides

The images of the specific sizes can be rendered from another SVG instead of the source, e.g. a simplified design for the small sizes that is hard to see when the large one is scaled down.

```js
import icongen from "icon-gen";

// 16, 24 and 32 are rendered from small.svg, the others are rendered from large.svg
await icongen("./large.svg", "./icons", {
  ico: {},
  icns: {},
  overrides: [{ src: "./small.svg", sizes: [16, 24, 32] }],
});
```

- `src` is the path or the binary (`Buffer`) of the **SVG file**.
- It works with any source. For the PNG directory and the PNG binaries, the images of the overridden sizes are not required.
- The sizes that are not required by the icons to output are ignored.
- The same size must not be specified more than once.

### Padding and background

The images rendered from SVG can have the padding and the background color, e.g. the [maskable icon](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Define_app_icons#support_masking) of PWA that requires the content in the safe zone (80% of the center) on the opaque background.

```js
import icongen from "icon-gen";

// maskable-192.png and maskable-512.png: the SVG is rendered to 80% of the size on the white background
await icongen("./sample.svg", "./icons", {
  favicon: { name: "maskable-", pngSizes: [192, 512], ico: false },
  padding: 0.1,
  background: "#fff",
});
```

- `padding` is the ratio of an each side to the image size, `0` or more and less than `0.5`. `0.1` renders the SVG to 80% of the image size and centers it.
- `background` is the color in the CSS format (e.g. `#fff`, `white`, `rgb(255, 255, 255)`). The transparent pixels of the SVG and the padding are filled with it, and the image becomes opaque. The alpha of the color is ignored. Without it, the padding is transparent.
- They are applied to all the icons to output (ICO, ICNS and Favicon). Run it separately to output the icons with and without the padding at the same size.
- They are only for the images rendered from SVG. The PNG sources are used as they are, so it is an error to specify them without SVG.
- An override can have its own `padding` and `background`, which take precedence. e.g. To add the padding only to the large sizes:

```js
await icongen("./sample.svg", "./icons", {
  favicon: { pngSizes: [32, 192, 512], ico: false },
  overrides: [{ src: "./sample.svg", sizes: [192, 512], padding: 0.1, background: "#fff" }],
});
```

### Hash

The hash of the content can be added to the names of the output files, e.g. to deliver the Favicon files as immutable (`Cache-Control: immutable`).

```js
import icongen from "icon-gen";

// e.g. favicon-32.1a2b3c4d.png, favicon.5e6f7a8b.ico
const results = await icongen("./sample.svg", "./icons", {
  favicon: { pngSizes: [32] },
  hash: true,
});
```

- The name is `<Name>.<Hash>.<Extension>`. The hash is the first 8 characters of SHA-256 of the file in hexadecimal, so the name changes only when the content changes. It is for the cache busting, not for the security.
- It is applied to all the icons to output (ICO, ICNS and Favicon). The ICO file of Favicon is also renamed, so refer to it with `<link rel="icon">` because the browsers request `/favicon.ico` by default.
- Get the names from the paths returned by `icongen`, or from the report (`-r`) of the CLI.
- The files of the previous hashes are not removed. Clean the output directory if necessary.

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

| Name       | Type       | Description                                                                                                          |
| ---------- | ---------- | -------------------------------------------------------------------------------------------------------------------- |
| report     | `Boolean`  | Display the process reports. Default is `false`, disable a report.                                                   |
| ico        | `Object`   | Output setting of ICO file.                                                                                          |
| icns       | `Object`   | Output setting of ICNS file.                                                                                         |
| favicon    | `Object`   | Output setting of Favicon file (PNG and ICO).                                                                        |
| overrides  | `Object[]` | Render the images of the specific sizes from another SVG. see: _Overrides_.                                          |
| padding    | `Number`   | Padding of an each side as a ratio of the image size, `0` or more and less than `0.5`. Default is `0`. For SVG only. |
| background | `String`   | Background color in the CSS format. The image becomes opaque. Default is transparent. For SVG only.                  |
| hash       | `Boolean`  | Add the hash of the content to the names of the output files. Default is `false`. see: _Hash_.                       |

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

_`overrides`_

| Name       | Type                 | Description                                                                               |
| ---------- | -------------------- | ----------------------------------------------------------------------------------------- |
| src        | `String` or `Buffer` | Path or binary of the **SVG file** to render the images of `sizes`.                       |
| sizes      | `Number[]`           | Sizes of the images to override. The sizes that are not required are ignored.             |
| padding    | `Number`             | Padding for the images of this override. Default is `padding` of the options.             |
| background | `String`             | Background color for the images of this override. Default is `background` of the options. |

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
  --override <Path:Sizes>      Render the images of the sizes from another SVG file, can be specified more than once
  --padding <Ratio>            Padding of an each side as a ratio of the image size, 0 or more and less than 0.5 (SVG only)
  --background <Color>         Background color in the CSS format, e.g. "#fff", the image becomes opaque (SVG only)
  --hash                       Add the hash of the content to the names of the output files, e.g. "favicon.1a2b3c4d.ico"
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
  $ icon-gen -i sample.svg -o ./dist --ico --icns --override small.svg:16,24,32
  $ icon-gen -i sample.svg -o ./dist --favicon --favicon-name maskable- --favicon-png-sizes 192,512 --no-favicon-ico --padding 0.1 --background "#fff"
  $ icon-gen -i sample.svg -o ./dist --favicon --hash -r

See also:
  https://github.com/akabekobeko/npm-icon-gen
```

## Examples

See [packages/examples](https://github.com/akabekobeko/npm-icon-gen/tree/main/packages/examples) for the examples of JavaScript and TypeScript.

## Development

This package is developed in the monorepo. See the [README of the repository](https://github.com/akabekobeko/npm-icon-gen#development).

## ChangeLog

- [Releases](https://github.com/akabekobeko/npm-icon-gen/releases)

## License

- [MIT](https://github.com/akabekobeko/npm-icon-gen/blob/main/LICENSE)
