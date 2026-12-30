import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import generateFavicon, {
  generatePNG,
  REQUIRED_IMAGE_SIZES,
  REQUIRED_PNG_SIZES,
} from "./favicon.js";
import Logger from "./logger.js";
import { createTempDir, removeTempDir, sampleImages } from "./testUtils.js";

let dir = "";

beforeEach(() => {
  dir = createTempDir();
});

afterEach(() => {
  removeTempDir(dir);
});

test("generateFavicon", async () => {
  const results = await generateFavicon(sampleImages(REQUIRED_IMAGE_SIZES), dir, new Logger(), {
    name: "",
    pngSizes: [],
    icoSizes: [],
  });

  expect(results.length).toBe(11);
  expect(fs.readdirSync(dir).sort()).toEqual(results.map((result) => path.basename(result)).sort());
});

test("generatePNG", async () => {
  const results = await generatePNG(
    sampleImages(REQUIRED_PNG_SIZES),
    dir,
    "favicon-",
    REQUIRED_PNG_SIZES,
    new Logger(),
  );

  expect(results.length).toBe(10);
  expect(fs.readdirSync(dir).sort()).toEqual(results.map((result) => path.basename(result)).sort());
});
