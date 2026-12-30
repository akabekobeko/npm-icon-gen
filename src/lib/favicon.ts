import fs from "node:fs";
import path from "node:path";
import generateICO from "./ico.js";
import type Logger from "./logger.js";
import { filterImagesBySizes, type ImageInfo } from "./png.js";

/** Options ot generate ICO file. */
export type FavOptions = {
  /** Prefix of an output PNG files. Start with the alphabet, can use `-` and `_`. This option is for PNG. The name of the ICO file is always `favicon.ico`. */
  name?: string;
  /** Size structure of PNG files to output. */
  pngSizes?: number[];
  /** Structure of an image sizes for ICO. */
  icoSizes?: number[];
  /** `false` to not output the PNG files. Default is `true`. */
  png?: boolean;
  /** `false` to not output the ICO file. Default is `true`. */
  ico?: boolean;
};

/** Sizes required for the PNG files. */
export const REQUIRED_PNG_SIZES = [32, 57, 72, 96, 120, 128, 144, 152, 195, 228];

/** Sizes required for ICO file. */
export const REQUIRED_ICO_SIZES = [16, 24, 32, 48, 64];

/** Sizes required for Favicon files. */
export const REQUIRED_IMAGE_SIZES = REQUIRED_PNG_SIZES.concat(REQUIRED_ICO_SIZES)
  .filter((a, i, self) => self.indexOf(a) === i)
  .sort((a, b) => a - b);

/** File name of Favicon file. */
const ICO_FILE_NAME = "favicon";

/** Prefix of PNG file names. */
const PNG_FILE_NAME_PREFIX = "favicon-";

/**
 * Write the image to the PNG file.
 * The image in memory is written as it is, the image file is copied.
 * @param image - Image information.
 * @param dir - Output destination The path of directory.
 * @param prefix - Prefix of an output PNG files. Start with the alphabet, can use `-` and `_`. This option is for PNG. The name of the ICO file is always `favicon.ico`.
 * @param logger - Logger.
 * @returns Path of generated PNG file.
 */
const copyImage = (
  image: ImageInfo,
  dir: string,
  prefix: string,
  logger: Logger,
): Promise<string> =>
  new Promise((resolve, reject) => {
    const dest = path.join(dir, `${prefix}${image.size}.png`);
    const { source } = image;
    if (typeof source !== "string") {
      fs.promises.writeFile(dest, source).then(() => {
        logger.log(`  Create: ${dest}`);
        resolve(dest);
      }, reject);
      return;
    }

    const reader = fs.createReadStream(source).on("error", (err) => {
      reject(err);
    });

    const writer = fs
      .createWriteStream(dest)
      .on("error", (err) => {
        reject(err);
      })
      .on("close", () => {
        logger.log(`  Create: ${dest}`);
        resolve(dest);
      });

    reader.pipe(writer);
  });

/**
 * Generate the FAVICON PNG file from the PNG images.
 * @param images - File information for the PNG files generation.
 * @param dir - Output destination the path of directory.
 * @param prefix - Prefix of an output PNG files. Start with the alphabet, can use `-` and `_`. This option is for PNG. The name of the ICO file is always `favicon.ico`.
 * @param sizes - Size structure of PNG files to output.
 * @param logger - Logger.
 * @returns Path of the generated files.
 */
export const generatePNG = async (
  images: ImageInfo[],
  dir: string,
  prefix: string,
  sizes: number[],
  logger: Logger,
): Promise<string[]> => {
  logger.log("Favicon:");

  const targets = filterImagesBySizes(images, sizes);
  const results = [];
  for (const image of targets) {
    results.push(await copyImage(image, dir, prefix, logger));
  }

  return results;
};

/**
 * Generate a FAVICON image files (ICO and PNG) from the PNG images.
 * PNG and ICO can be disabled individually with the options.
 * @param images - File information for the PNG files generation.
 * @param dir - Output destination the path of directory.
 * @param logger - Logger.
 * @param options - Options.
 * @returns Path of the generated files.
 */
const generateFavicon = async (
  images: ImageInfo[],
  dir: string,
  logger: Logger,
  options: FavOptions,
): Promise<string[]> => {
  const opt = {
    name: options.name && options.name !== "" ? options.name : PNG_FILE_NAME_PREFIX,
    pngSizes:
      options.pngSizes && 0 < options.pngSizes.length ? options.pngSizes : REQUIRED_PNG_SIZES,
    icoSizes:
      options.icoSizes && 0 < options.icoSizes.length ? options.icoSizes : REQUIRED_ICO_SIZES,
  };

  const results: string[] = [];
  if (options.png !== false) {
    results.push(...(await generatePNG(images, dir, opt.name, opt.pngSizes, logger)));
  }

  if (options.ico !== false) {
    results.push(
      await generateICO(filterImagesBySizes(images, opt.icoSizes), dir, logger, {
        name: ICO_FILE_NAME,
        sizes: opt.icoSizes,
      }),
    );
  }

  return results;
};

export default generateFavicon;
