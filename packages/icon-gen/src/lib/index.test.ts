import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, expect, test } from "vitest";
import generateIcon, { type ICONOptions } from "./index.js";
import { createTempDir, removeTempDir, SAMPLE_DIR, sha256 } from "./testUtils.js";

/** Names of the files generated with the default settings. */
const DEFAULT_FILE_NAMES = [
  "app.icns",
  "app.ico",
  "favicon-120.png",
  "favicon-128.png",
  "favicon-144.png",
  "favicon-152.png",
  "favicon-195.png",
  "favicon-228.png",
  "favicon-32.png",
  "favicon-57.png",
  "favicon-72.png",
  "favicon-96.png",
  "favicon.ico",
];

let dir = "";

beforeEach(() => {
  dir = createTempDir();
});

afterEach(() => {
  removeTempDir(dir);
});

test("generateIcon: from PNG directory, output is not changed", async () => {
  const results = await generateIcon(SAMPLE_DIR, dir, { report: false });
  expect(results.map((result) => path.basename(result)).sort()).toEqual(DEFAULT_FILE_NAMES);
  expect(fs.readdirSync(dir).sort()).toEqual(DEFAULT_FILE_NAMES);

  // The pixels are identical to the ones decoded with the previous implementation (pngjs 7.0.0).
  // The hashes of ICO were updated when the AND mask was added, and the one of ICNS when the ARGB blocks were added.
  const hashes = {
    "app.icns": "954f2740a6860b1384c9fa033bc16f8e67f6ff81a0a5284646f2855939216078",
    "app.ico": "ead7ce60d592d83e59dab16166e3fd420aafaba7fadd828808c715729b7f8484",
    "favicon.ico": "970c07f9273e7a4067b04d1f0c221a5ba6b205c21e55f7df1ac3fc8f027010b8",
  };
  for (const [name, hash] of Object.entries(hashes)) {
    expect(sha256(fs.readFileSync(path.join(dir, name)))).toBe(hash);
  }

  // Favicon PNG is a copy of the source file
  for (const size of [32, 57, 72, 96, 120, 128, 144, 152, 195, 228]) {
    const src = fs.readFileSync(path.join(SAMPLE_DIR, `${size}.png`));
    const dest = fs.readFileSync(path.join(dir, `favicon-${size}.png`));
    expect(dest.equals(src)).toBe(true);
  }
});

test("generateIcon: from SVG file", async () => {
  const results = await generateIcon(path.join(SAMPLE_DIR, "sample.svg"), dir, { report: false });
  expect(results.map((result) => path.basename(result)).sort()).toEqual(DEFAULT_FILE_NAMES);

  // ICO: 7 images
  const ico = fs.readFileSync(path.join(dir, "app.ico"));
  expect(ico.readUInt16LE(2)).toBe(1);
  expect(ico.readUInt16LE(4)).toBe(7);

  // ICNS: the size in the header matches the file size
  const icns = fs.readFileSync(path.join(dir, "app.icns"));
  expect(icns.toString("ascii", 0, 4)).toBe("icns");
  expect(icns.readUInt32BE(4)).toBe(icns.length);
});

test("generateIcon: only the specified icon is generated", async () => {
  const results = await generateIcon(SAMPLE_DIR, dir, { report: false, ico: { name: "sample" } });
  expect(results).toEqual([path.join(dir, "sample.ico")]);
  expect(fs.readdirSync(dir)).toEqual(["sample.ico"]);
});

test("generateIcon: input is not found", async () => {
  await expect(generateIcon(path.join(dir, "not-found"), dir)).rejects.toThrow(
    "Input file or directory is not found.",
  );
});

test("generateIcon: output directory is not found", async () => {
  await expect(generateIcon(SAMPLE_DIR, path.join(dir, "not-found"))).rejects.toThrow(
    "Output directory is not found.",
  );
});

/**
 * Read all generated files as a pair of the name and the hash.
 * @param target - Path of the directory.
 * @returns Hashes of the files.
 */
const readHashes = (target: string) =>
  fs
    .readdirSync(target)
    .sort()
    .map((name) => [name, sha256(fs.readFileSync(path.join(target, name)))]);

/**
 * Read the sample PNG files as binaries.
 * @param sizes - Sizes of the images.
 * @returns Binaries of the PNG files.
 */
const readSamplePNGs = (sizes: number[]) =>
  sizes.map((size) => fs.readFileSync(path.join(SAMPLE_DIR, `${size}.png`)));

/** Sizes of all the sample PNG files. */
const SAMPLE_SIZES = [16, 24, 32, 48, 57, 64, 72, 96, 120, 128, 144, 152, 195, 228, 256, 512, 1024];

test("generateIcon: from SVG binary, output is identical to the one from the SVG file", async () => {
  const svgPath = path.join(SAMPLE_DIR, "sample.svg");
  const fromFile = path.join(dir, "file");
  const fromBinary = path.join(dir, "binary");
  fs.mkdirSync(fromFile);
  fs.mkdirSync(fromBinary);

  await generateIcon(svgPath, fromFile, { report: false });
  const results = await generateIcon(fs.readFileSync(svgPath), fromBinary, { report: false });

  expect(results.map((result) => path.basename(result)).sort()).toEqual(DEFAULT_FILE_NAMES);
  expect(readHashes(fromBinary)).toEqual(readHashes(fromFile));
});

test("generateIcon: from SVG, no temporary file is written", async () => {
  const before = fs.readdirSync(".").sort();
  const svg = fs.readFileSync(path.join(SAMPLE_DIR, "sample.svg"));
  await generateIcon(new Uint8Array(svg), dir, { report: false, ico: { sizes: [16] } });

  expect(fs.readdirSync(dir)).toEqual(["app.ico"]);
  expect(fs.readdirSync(".").sort()).toEqual(before);
});

test("generateIcon: from PNG binaries, output is identical to the one from the directory", async () => {
  const fromDir = path.join(dir, "dir");
  const fromBinaries = path.join(dir, "binaries");
  fs.mkdirSync(fromDir);
  fs.mkdirSync(fromBinaries);

  await generateIcon(SAMPLE_DIR, fromDir, { report: false });

  // The order of the binaries does not matter, the size is detected from the content
  const results = await generateIcon(readSamplePNGs(SAMPLE_SIZES).reverse(), fromBinaries, {
    report: false,
  });

  expect(results.map((result) => path.basename(result)).sort()).toEqual(DEFAULT_FILE_NAMES);
  expect(readHashes(fromBinaries)).toEqual(readHashes(fromDir));
});

test("generateIcon: from PNG binaries, only the required sizes are needed", async () => {
  const results = await generateIcon(readSamplePNGs([16, 32]), dir, {
    report: false,
    ico: { sizes: [16, 32] },
  });
  expect(results).toEqual([path.join(dir, "app.ico")]);
});

test("generateIcon: from PNG binaries, required size is missing", async () => {
  await expect(
    generateIcon(readSamplePNGs([16]), dir, { report: false, ico: { sizes: [16, 32] } }),
  ).rejects.toThrow("PNG image of 32x32 is required.");
  expect(fs.readdirSync(dir)).toEqual([]);
});

test("generateIcon: from PNG binaries, size is duplicated", async () => {
  await expect(
    generateIcon(readSamplePNGs([16, 16]), dir, { report: false, ico: { sizes: [16] } }),
  ).rejects.toThrow("Input image [1] is a duplicate of the size 16x16.");
});

test("generateIcon: from PNG binaries, image is not a square", async () => {
  const png = await sharp({
    create: { width: 16, height: 8, channels: 4, background: "#f00" },
  })
    .png()
    .toBuffer();
  await expect(generateIcon([png], dir, { report: false, ico: { sizes: [16] } })).rejects.toThrow(
    "Input image [0] is not a square, it is 16x8.",
  );
});

test("generateIcon: from PNG binaries, image is not a PNG", async () => {
  // ICNS and Favicon embed the binary as it is, so the other formats must be rejected
  const jpeg = await sharp({
    create: { width: 16, height: 16, channels: 3, background: "#f00" },
  })
    .jpeg()
    .toBuffer();
  await expect(generateIcon([jpeg], dir, { report: false, ico: { sizes: [16] } })).rejects.toThrow(
    "Input image [0] is not a PNG.",
  );

  const svg = fs.readFileSync(path.join(SAMPLE_DIR, "sample.svg"));
  await expect(generateIcon([svg], dir, { report: false, ico: { sizes: [16] } })).rejects.toThrow(
    "Input image [0] is not a PNG.",
  );
  expect(fs.readdirSync(dir)).toEqual([]);
});

test("generateIcon: from PNG binaries, element is not a binary", async () => {
  const src = [path.join(SAMPLE_DIR, "16.png")] as unknown as Uint8Array[];
  await expect(generateIcon(src, dir, { report: false, ico: { sizes: [16] } })).rejects.toThrow(
    "Input image [0] is not a binary.",
  );
});

test("generateIcon: binary is not a SVG", async () => {
  const [png] = readSamplePNGs([1024]);
  await expect(generateIcon(png as Buffer, dir, { report: false })).rejects.toThrow(
    "Input binary is not a SVG. Specify the PNG binaries as an array.",
  );

  await expect(generateIcon(Buffer.from("This is not an image."), dir)).rejects.toThrow();
  await expect(generateIcon(Buffer.alloc(0), dir)).rejects.toThrow();
  expect(fs.readdirSync(dir)).toEqual([]);
});

test("generateIcon: input type is invalid", async () => {
  for (const src of [undefined, null, 1, {}, new ArrayBuffer(8)]) {
    await expect(generateIcon(src as unknown as string, dir)).rejects.toThrow(
      "Input must be a path, a binary of SVG or an array of PNG binaries.",
    );
  }
});

/**
 * Read the sizes of the images in the ICO file.
 * @param filePath - Path of the ICO file.
 * @returns Sizes of the images.
 */
const readICOSizes = (filePath: string) => {
  const ico = fs.readFileSync(filePath);
  return Array.from({ length: ico.readUInt16LE(4) }, (_, index) => ico.readUInt8(6 + 16 * index));
};

test("generateIcon: favicon, sizes of ICO are required even if only the sizes of PNG are specified", async () => {
  // The default sizes of ICO
  const favicon = { pngSizes: [32] };
  await expect(generateIcon(readSamplePNGs([32]), dir, { report: false, favicon })).rejects.toThrow(
    "PNG image of 16x16 is required.",
  );

  await generateIcon(readSamplePNGs([16, 24, 32, 48, 64]), dir, { report: false, favicon });
  expect(fs.readdirSync(dir).sort()).toEqual(["favicon-32.png", "favicon.ico"]);
  expect(readICOSizes(path.join(dir, "favicon.ico"))).toEqual([16, 24, 32, 48, 64]);
});

test.each<[string, () => string | Uint8Array | Uint8Array[]]>([
  ["PNG directory", () => SAMPLE_DIR],
  ["PNG binaries", () => readSamplePNGs([16, 32, 128])],
  ["SVG file", () => path.join(SAMPLE_DIR, "sample.svg")],
])(
  "generateIcon: favicon from %s, specified sizes of PNG and ICO are output",
  async (_name, src) => {
    // 128 is not included in the default sizes of ICO, 16 is not included in the sizes of PNG
    const favicon = { pngSizes: [32], icoSizes: [16, 32, 128] };
    await generateIcon(src(), dir, { report: false, favicon });

    expect(fs.readdirSync(dir).sort()).toEqual(["favicon-32.png", "favicon.ico"]);
    expect(readICOSizes(path.join(dir, "favicon.ico"))).toEqual([16, 32, 128]);
  },
);

test("generateIcon: favicon, sizes of ICO are output even if only they are specified", async () => {
  const favicon = { icoSizes: [128, 256] };
  await generateIcon(SAMPLE_DIR, dir, { report: false, favicon });
  expect(readICOSizes(path.join(dir, "favicon.ico"))).toEqual([128, 0]);
});

test.each<[string, () => string | Uint8Array | Uint8Array[]]>([
  ["PNG directory", () => SAMPLE_DIR],
  // Sizes of ICO (e.g. 24) are not required
  ["PNG binaries", () => readSamplePNGs([16, 48, 128])],
  ["SVG file", () => path.join(SAMPLE_DIR, "sample.svg")],
])("generateIcon: favicon from %s, only PNG is output with `ico: false`", async (_name, src) => {
  const favicon = { name: "icons-", pngSizes: [16, 48, 128], ico: false };
  const results = await generateIcon(src(), dir, { report: false, favicon });

  const names = ["icons-128.png", "icons-16.png", "icons-48.png"];
  expect(results.map((result) => path.basename(result)).sort()).toEqual(names);
  expect(fs.readdirSync(dir).sort()).toEqual(names);
});

test("generateIcon: favicon, only ICO is output with `png: false`", async () => {
  // Sizes of PNG (e.g. 57) are not required
  const results = await generateIcon(readSamplePNGs([16, 24, 32, 48, 64]), dir, {
    report: false,
    favicon: { png: false },
  });

  expect(results).toEqual([path.join(dir, "favicon.ico")]);
  expect(fs.readdirSync(dir)).toEqual(["favicon.ico"]);
  expect(readICOSizes(path.join(dir, "favicon.ico"))).toEqual([16, 24, 32, 48, 64]);
});

test("generateIcon: favicon, `ico: false` does not affect the other icons", async () => {
  const results = await generateIcon(SAMPLE_DIR, dir, {
    report: false,
    ico: { sizes: [16] },
    favicon: { pngSizes: [32], ico: false },
  });

  expect(results.map((result) => path.basename(result)).sort()).toEqual([
    "app.ico",
    "favicon-32.png",
  ]);
});

test("generateIcon: favicon, both are output unless explicitly `false`", async () => {
  const favicon = { pngSizes: [32], icoSizes: [16], png: true, ico: undefined };
  await generateIcon(SAMPLE_DIR, dir, { report: false, favicon });
  expect(fs.readdirSync(dir).sort()).toEqual(["favicon-32.png", "favicon.ico"]);
});

test("generateIcon: favicon, both PNG and ICO are disabled", async () => {
  await expect(
    generateIcon(SAMPLE_DIR, dir, {
      report: false,
      ico: {},
      favicon: { png: false, ico: false },
    }),
  ).rejects.toThrow("Both PNG and ICO of Favicon are disabled. Omit `favicon` to not output it.");
  expect(fs.readdirSync(dir)).toEqual([]);
});

/**
 * Create a SVG filled with a single color.
 * @param color - Color of the fill.
 * @returns Binary of the SVG.
 */
const createSVG = (color: string) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${color}"/></svg>`,
  );

/** Color of the SVG for the source, RGBA. */
const BLUE = [0, 0, 255, 255];

/** Color of the SVG for the override, RGBA. */
const RED = [255, 0, 0, 255];

/**
 * Read the color of the top-left pixel of a PNG file.
 * @param filePath - Path of the PNG file.
 * @returns RGBA.
 */
const readColor = async (filePath: string) => {
  const { data } = await sharp(filePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return [...data.subarray(0, 4)];
};

/**
 * Read the color of the first pixel of the images in the ICO file.
 * @param filePath - Path of the ICO file.
 * @returns RGBA of an each image, in the order of the directory.
 */
const readICOColors = (filePath: string) => {
  const ico = fs.readFileSync(filePath);
  return Array.from({ length: ico.readUInt16LE(4) }, (_, index) => {
    // Pixels are BGRA and follow `BITMAPINFOHEADER` (40 bytes)
    const pos = ico.readUInt32LE(6 + 16 * index + 12) + 40;
    return [ico[pos + 2], ico[pos + 1], ico[pos], ico[pos + 3]];
  });
};

test("generateIcon: overrides, images of the specified sizes are rendered from another SVG", async () => {
  const overridePath = path.join(dir, "small.svg");
  fs.writeFileSync(overridePath, createSVG("#f00"));
  const dest = path.join(dir, "dest");
  fs.mkdirSync(dest);

  // Path and binary can be mixed, 24 is ignored because it is not required
  const results = await generateIcon(createSVG("#00f"), dest, {
    report: false,
    ico: { sizes: [16, 32, 48, 64] },
    favicon: { pngSizes: [32, 128], ico: false },
    overrides: [
      { src: overridePath, sizes: [16, 24] },
      { src: createSVG("#f00"), sizes: [32] },
    ],
  });

  expect(results.map((result) => path.basename(result)).sort()).toEqual([
    "app.ico",
    "favicon-128.png",
    "favicon-32.png",
  ]);
  expect(readICOSizes(path.join(dest, "app.ico"))).toEqual([16, 32, 48, 64]);
  expect(readICOColors(path.join(dest, "app.ico"))).toEqual([RED, RED, BLUE, BLUE]);
  expect(await readColor(path.join(dest, "favicon-32.png"))).toEqual(RED);
  expect(await readColor(path.join(dest, "favicon-128.png"))).toEqual(BLUE);
});

test("generateIcon: overrides, all the icons use the overridden images", async () => {
  const results = await generateIcon(createSVG("#00f"), dir, {
    report: false,
    icns: { sizes: [16, 512] },
    ico: { sizes: [16, 256] },
    overrides: [{ src: createSVG("#f00"), sizes: [16] }],
  });
  expect(results.map((result) => path.basename(result)).sort()).toEqual(["app.icns", "app.ico"]);
  expect(readICOColors(path.join(dir, "app.ico"))).toEqual([RED, BLUE]);

  // `is32` (16px) of ICNS is RLE of an each channel (R, G, B) after the header (8 bytes)
  const icns = fs.readFileSync(path.join(dir, "app.icns"));
  const is32 = icns.indexOf("is32", 8, "ascii");
  const body = icns.subarray(is32 + 8, is32 + icns.readUInt32BE(is32 + 4));
  const values: number[] = [];
  for (let pos = 0; pos < body.length; ) {
    const control = body[pos++] ?? 0;
    if (control < 0x80) {
      // Literal
      values.push(...body.subarray(pos, pos + control + 1));
      pos += control + 1;
    } else {
      // Run
      values.push(...Array<number>(control - 125).fill(body[pos++] ?? 0));
    }
  }

  const pixels = 16 * 16;
  expect(values.length).toBe(pixels * 3);
  expect(new Set(values.slice(0, pixels))).toEqual(new Set([255]));
  expect(new Set(values.slice(pixels))).toEqual(new Set([0]));
});

test("generateIcon: overrides, overridden sizes are not required for the PNG sources", async () => {
  const options = {
    report: false,
    ico: { sizes: [16, 32, 48] },
    overrides: [{ src: createSVG("#f00"), sizes: [16, 32] }],
  };

  // PNG binaries without 16 and 32
  const fromBinaries = path.join(dir, "binaries");
  fs.mkdirSync(fromBinaries);
  await generateIcon(readSamplePNGs([48]), fromBinaries, options);
  expect(readICOSizes(path.join(fromBinaries, "app.ico"))).toEqual([16, 32, 48]);
  expect(readICOColors(path.join(fromBinaries, "app.ico")).slice(0, 2)).toEqual([RED, RED]);

  // PNG directory without 16.png and 32.png
  const pngDir = path.join(dir, "png");
  const fromDir = path.join(dir, "dir");
  fs.mkdirSync(pngDir);
  fs.mkdirSync(fromDir);
  fs.copyFileSync(path.join(SAMPLE_DIR, "48.png"), path.join(pngDir, "48.png"));
  await generateIcon(pngDir, fromDir, options);
  expect(sha256(fs.readFileSync(path.join(fromDir, "app.ico")))).toBe(
    sha256(fs.readFileSync(path.join(fromBinaries, "app.ico"))),
  );
});

test("generateIcon: overrides, output is not changed without the matched sizes", async () => {
  const without = path.join(dir, "without");
  const withOverrides = path.join(dir, "with");
  fs.mkdirSync(without);
  fs.mkdirSync(withOverrides);

  await generateIcon(SAMPLE_DIR, without, { report: false });
  await generateIcon(SAMPLE_DIR, withOverrides, {
    report: false,
    overrides: [{ src: createSVG("#f00"), sizes: [999] }],
  });
  expect(readHashes(withOverrides)).toEqual(readHashes(without));
});

test.each<[string, unknown, string]>([
  ["not an array", {}, "`overrides` must be an array."],
  ["element is null", [null], "`src` of override [0] must be a path or a binary of SVG."],
  [
    "src is invalid",
    [{ src: 1, sizes: [16] }],
    "`src` of override [0] must be a path or a binary of SVG.",
  ],
  [
    "src is not found",
    [{ src: "./not-found.svg", sizes: [16] }],
    "`src` of override [0] is not found.",
  ],
  ["src is a directory", [{ src: SAMPLE_DIR, sizes: [16] }], "`src` of override [0] is not found."],
  [
    "src is not a SVG",
    [{ src: fs.readFileSync(path.join(SAMPLE_DIR, "16.png")), sizes: [16] }],
    "`src` of override [0] is not a SVG.",
  ],
  [
    "sizes is missing",
    [{ src: createSVG("#f00") }],
    "`sizes` of override [0] must be a non-empty array.",
  ],
  [
    "sizes is empty",
    [{ src: createSVG("#f00"), sizes: [] }],
    "`sizes` of override [0] must be a non-empty array.",
  ],
  [
    "size is not a positive integer",
    [
      { src: createSVG("#f00"), sizes: [16] },
      { src: createSVG("#f00"), sizes: [32, 0] },
    ],
    "`sizes` of override [1] must be positive integers.",
  ],
  [
    "size is not an integer",
    [{ src: createSVG("#f00"), sizes: [16.5] }],
    "`sizes` of override [0] must be positive integers.",
  ],
  [
    "size is specified more than once",
    [
      { src: createSVG("#f00"), sizes: [16, 32] },
      { src: createSVG("#f00"), sizes: [32] },
    ],
    "The size 32 of override [1] is specified more than once.",
  ],
])("generateIcon: overrides, %s", async (_name, overrides, message) => {
  const options = { report: false, ico: { sizes: [16] }, overrides } as ICONOptions;
  await expect(generateIcon(SAMPLE_DIR, dir, options)).rejects.toThrow(message);
  expect(fs.readdirSync(dir)).toEqual([]);
});

test("generateIcon: overrides, file must be a SVG", async () => {
  // Unlike the source, a file is also restricted to SVG
  const overrides = [{ src: path.join(SAMPLE_DIR, "16.png"), sizes: [16] }];
  await expect(
    generateIcon(SAMPLE_DIR, dir, { report: false, ico: { sizes: [16] }, overrides }),
  ).rejects.toThrow("`src` of override [0] is not a SVG.");
  expect(fs.readdirSync(dir)).toEqual([]);
});

test("generateIcon: overrides, all of them are verified even if the sizes are not required", async () => {
  const png = fs.readFileSync(path.join(SAMPLE_DIR, "16.png"));
  const overrides = [
    { src: createSVG("#f00"), sizes: [16] },
    { src: png, sizes: [999] },
  ];
  await expect(
    generateIcon(SAMPLE_DIR, dir, { report: false, ico: { sizes: [16] }, overrides }),
  ).rejects.toThrow("`src` of override [1] is not a SVG.");
  expect(fs.readdirSync(dir)).toEqual([]);
});

test("generateIcon: overrides, file is read with the same path as the one checked", async () => {
  // `link/../small.svg` is `real/small.svg` for the file system, but `small.svg` if the path is normalized
  const dest = path.join(dir, "dest");
  fs.mkdirSync(dest);
  fs.mkdirSync(path.join(dir, "real", "sub"), { recursive: true });
  fs.symlinkSync(path.join(dir, "real", "sub"), path.join(dir, "link"), "dir");
  fs.writeFileSync(path.join(dir, "real", "small.svg"), createSVG("#f00"));
  fs.writeFileSync(path.join(dir, "small.svg"), createSVG("#00f"));

  const overrides = [{ src: `${path.join(dir, "link")}/../small.svg`, sizes: [16] }];
  await generateIcon(createSVG("#00f"), dest, { report: false, ico: { sizes: [16] }, overrides });
  expect(readICOColors(path.join(dest, "app.ico"))).toEqual([RED]);
});

test.each<[string, (cwd: string) => string]>([
  ["SVG file", () => "src.svg"],
  ["PNG directory", () => "png"],
])("generateIcon: relative paths are resolved at the call, source is %s", async (_name, src) => {
  // The caller may change the current directory while the promise is pending
  const cwd = process.cwd();
  const work = fs.realpathSync(dir);
  const other = path.join(work, "other");
  for (const name of ["dest", "png", "other", "other/dest", "other/png"]) {
    fs.mkdirSync(path.join(work, name));
  }

  fs.writeFileSync(path.join(work, "src.svg"), createSVG("#00f"));
  fs.writeFileSync(path.join(work, "small.svg"), createSVG("#f00"));
  fs.copyFileSync(path.join(SAMPLE_DIR, "32.png"), path.join(work, "png", "32.png"));

  try {
    process.chdir(work);
    const promise = generateIcon(src(work), "dest", {
      report: false,
      ico: { sizes: [16, 32] },
      overrides: [{ src: "small.svg", sizes: [16] }],
    });
    process.chdir(other);

    expect(await promise).toEqual([path.join(work, "dest", "app.ico")]);
  } finally {
    process.chdir(cwd);
  }

  expect(fs.readdirSync(path.join(work, "dest"))).toEqual(["app.ico"]);
  expect(fs.readdirSync(path.join(other, "dest"))).toEqual([]);
  expect(readICOColors(path.join(work, "dest", "app.ico"))[0]).toEqual(RED);
});
