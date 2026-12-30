import fs from "node:fs";
import generateICO from "./ico.js";
import type Logger from "./logger.js";
import { writeOutputFile } from "./output.js";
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
  /** `true` to add the hash of the content to the names of the output files. */
  hash?: boolean;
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

/** File extension of PNG file. */
const PNG_FILE_EXTENSION = ".png";

/**
 * Write the image to the PNG file.
 * The image is written as it is, without re-encoding.
 * @param image - Image information.
 * @param dir - Output destination The path of directory.
 * @param prefix - Prefix of an output PNG files. Start with the alphabet, can use `-` and `_`. This option is for PNG. The name of the ICO file is always `favicon.ico`.
 * @param logger - Logger.
 * @param hash - `true` to add the hash of the content to the name of the file.
 * @returns Path of generated PNG file.
 */
const copyImage = async (
  image: ImageInfo,
  dir: string,
  prefix: string,
  logger: Logger,
  hash?: boolean,
): Promise<string> => {
  const { source } = image;
  const data = typeof source === "string" ? await fs.promises.readFile(source) : source;
  const dest = await writeOutputFile(dir, `${prefix}${image.size}`, PNG_FILE_EXTENSION, data, hash);
  logger.log(`  Create: ${dest}`);
  return dest;
};

/**
 * Generate the FAVICON PNG file from the PNG images.
 * @param images - File information for the PNG files generation.
 * @param dir - Output destination the path of directory.
 * @param prefix - Prefix of an output PNG files. Start with the alphabet, can use `-` and `_`. This option is for PNG. The name of the ICO file is always `favicon.ico`.
 * @param sizes - Size structure of PNG files to output.
 * @param logger - Logger.
 * @param hash - `true` to add the hash of the content to the names of the files.
 * @returns Path of the generated files.
 */
export const generatePNG = async (
  images: ImageInfo[],
  dir: string,
  prefix: string,
  sizes: number[],
  logger: Logger,
  hash?: boolean,
): Promise<string[]> => {
  logger.log("Favicon:");

  const targets = filterImagesBySizes(images, sizes);
  const results = [];
  for (const image of targets) {
    results.push(await copyImage(image, dir, prefix, logger, hash));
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
    results.push(...(await generatePNG(images, dir, opt.name, opt.pngSizes, logger, options.hash)));
  }

  if (options.ico !== false) {
    results.push(
      await generateICO(filterImagesBySizes(images, opt.icoSizes), dir, logger, {
        name: ICO_FILE_NAME,
        sizes: opt.icoSizes,
        hash: options.hash,
      }),
    );
  }

  return results;
};

export default generateFavicon;
