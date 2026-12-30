import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, expect, test } from "vitest";
import generateIcon from "./index.js";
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
  // The hashes of ICO were updated when the AND mask was added.
  const hashes = {
    "app.icns": "166f7a914a1b1aa06cf170552eebddde780891ed592a26520a9207ad90530dde",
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
