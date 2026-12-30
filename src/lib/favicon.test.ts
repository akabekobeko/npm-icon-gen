import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import generateFavicon, {
  generatePNG,
  REQUIRED_IMAGE_SIZES,
  REQUIRED_PNG_SIZES,
} from "./favicon.js";
import Logger from "./logger.js";

/**
 * Delete a files.
 * @param paths - File paths.
 */
const deleteFiles = (paths: string[]) => {
  paths.forEach((path) => {
    try {
      const stat = fs.statSync(path);
      if (stat?.isFile()) {
        fs.unlinkSync(path);
      }
    } catch (err) {
      console.error(err);
    }
  });
};

test("generateFavicon", () => {
  const images = REQUIRED_IMAGE_SIZES.map((size) => {
    const filePath = path.join("./examples/data", `${size}.png`);
    return { size, source: filePath };
  });

  return generateFavicon(images, "./examples/data", new Logger(), {
    name: "",
    pngSizes: [],
    icoSizes: [],
  }).then((results) => {
    expect(results.length).toBe(11);
    deleteFiles(results);
  });
});

test("generatePNG", () => {
  const images = REQUIRED_PNG_SIZES.map((size) => {
    const filePath = path.join("./examples/data", `${size}.png`);
    return { size, source: filePath };
  });

  return generatePNG(images, "./examples/data", "favicon-", REQUIRED_PNG_SIZES, new Logger()).then(
    (results) => {
      expect(results.length).toBe(10);
      deleteFiles(results);
    },
  );
});
