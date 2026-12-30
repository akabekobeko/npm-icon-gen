import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import generateFavicon, {
  REQUIRED_ICO_SIZES as FAV_ICO_SIZES,
  REQUIRED_PNG_SIZES as FAV_PNG_SIZES,
  REQUIRED_IMAGE_SIZES as FAV_SIZES,
} from "./favicon.js";
import generateICNS, { REQUIRED_IMAGE_SIZES as ICNS_SIZES } from "./icns.js";
import generateICO, { REQUIRED_IMAGE_SIZES as ICO_SIZES } from "./ico.js";
import Logger from "./logger.js";
import generatePNG, { type ImageInfo } from "./png.js";

/**
 * Source of the icon.
 * - `string`: Path of the SVG file or the PNG files directory.
 * - `Uint8Array` (`Buffer`): Binary of the SVG file.
 * - `Uint8Array[]` (`Buffer[]`): Binaries of the PNG files, the size of an each image is detected from its content.
 */
export type IconSource = string | Uint8Array | Uint8Array[];

/** Options of icon generation. */
export type ICONOptions = {
  /** Output setting of ICO file. */
  ico?: {
    /** Name of an output file. */
    name?: string;
    /** Structure of an image sizes. */
    sizes?: number[];
  };

  /** Output setting of ICNS file. */
  icns?: {
    /** Name of an output file. */
    name?: string;
    /** Structure of an image sizes. */
    sizes?: number[];
  };

  /** Output setting of Favicon file (PNG and ICO). */
  favicon?: {
    /** Prefix of an output PNG files. Start with the alphabet, can use `-` and `_`. This option is for PNG. The name of the ICO file is always `favicon.ico`. */
    name?: string;
    /** Size structure of PNG files to output. */
    pngSizes?: number[];
    /** Structure of an image sizes for ICO. */
    icoSizes?: number[];
    /** `false` to not output the PNG files. Default is `true`. */
    png?: boolean;
    /** `false` to not output the ICO file (`favicon.ico`). Default is `true`. */
    ico?: boolean;
  };

  /** `true` to display the processing status of the tool to `stdout`. */
  report: boolean;
};

/**
 * Filter the sizes.
 * @param sizes - Original sizes.
 * @param filterSizes - Filter sizes.
 * @returns filtered sizes.
 */
const filterSizes = (sizes: number[] = [], filterSizes: number[] = []) => {
  if (filterSizes.length === 0) {
    return sizes;
  }

  return sizes.filter((size) => {
    for (const filterSize of filterSizes) {
      if (size === filterSize) {
        return true;
      }
    }

    return false;
  });
};

/**
 * Gets the size of the images needed to create an icon.
 * @param options - Options from command line.
 * @returns The sizes of the image.
 */
const getRequiredPNGImageSizes = (options: ICONOptions) => {
  let sizes: number[] = [];
  if (options.icns) {
    sizes = sizes.concat(filterSizes(ICNS_SIZES, options.icns.sizes));
  }

  if (options.ico) {
    sizes = sizes.concat(filterSizes(ICO_SIZES, options.ico.sizes));
  }

  if (options.favicon) {
    // Favicon generates the specified sizes as they are, the empty is the default the same as `generateFavicon`.
    // Both PNG and ICO are output unless disabled, so the sizes of ICO are required even if only the sizes of PNG are specified.
    const { pngSizes, icoSizes, png, ico } = options.favicon;
    if (png !== false) {
      sizes = sizes.concat(pngSizes && 0 < pngSizes.length ? pngSizes : FAV_PNG_SIZES);
    }

    if (ico !== false) {
      sizes = sizes.concat(icoSizes && 0 < icoSizes.length ? icoSizes : FAV_ICO_SIZES);
    }
  }

  // 'all' mode
  if (sizes.length === 0) {
    sizes = FAV_SIZES.concat(ICNS_SIZES).concat(ICO_SIZES);
  }

  // Always ensure the ascending order
  return sizes
    .filter((value, index, array) => array.indexOf(value) === index)
    .sort((a, b) => a - b);
};

/**
 * Generate an icon files.
 * @param images - Image file information.
 * @param dest - Destination directory path.
 * @param options - Options.
 * @param logger - Logger.
 * @returns Path of generated files.
 */
const generate = async (
  images: ImageInfo[],
  dest: string,
  options: ICONOptions,
  logger: Logger,
): Promise<string[]> => {
  if (!(images && 0 < images.length)) {
    throw new Error("Targets is empty.");
  }

  const dir = path.resolve(dest);
  fs.mkdirSync(dir, { recursive: true });

  const results: string[] = [];
  if (options.icns) {
    results.push(await generateICNS(images, dir, logger, options.icns));
  }

  if (options.ico) {
    results.push(await generateICO(images, dir, logger, options.ico));
  }

  if (options.favicon) {
    const files = await generateFavicon(images, dir, logger, options.favicon);
    for (const file of files) {
      results.push(file);
    }
  }

  return results;
};

/**
 * Generate an icon from PNG file.
 * @param src - Path of the PNG files directory.
 * @param dir - Path of the output files directory.
 * @param options - Options.
 * @param logger - Logger.
 * @returns Path of output files.
 */
const generateIconFromPNG = (
  src: string,
  dir: string,
  options: ICONOptions,
  logger: Logger,
): Promise<string[]> => {
  const pngDirPath = path.resolve(src);
  const destDirPath = path.resolve(dir);
  logger.log("Icon generator from PNG:");
  logger.log(`  src: ${pngDirPath}`);
  logger.log(`  dir: ${destDirPath}`);

  const images = getRequiredPNGImageSizes(options)
    .map((size) => path.join(pngDirPath, `${size}.png`))
    .map((filePath) => {
      const size = Number(path.basename(filePath, ".png"));
      return { source: filePath, size };
    });

  let notExistsFile = null;
  images.some((image) => {
    const stat = fs.statSync(image.source);
    if (!stat?.isFile()) {
      notExistsFile = path.basename(image.source);
      return true;
    }

    return false;
  });

  if (notExistsFile) {
    throw new Error(`"${notExistsFile}" does not exist.`);
  }

  return generate(images, dir, options, logger);
};

/**
 * Generate an icon from the binaries of the PNG files.
 * Unlike the PNG files directory, there is no file name, so the format and the size are verified by the content.
 * @param src - Binaries of the PNG files.
 * @param dir - Path of the output files directory.
 * @param options - Options.
 * @param logger - Logger.
 * @returns Path of output files.
 */
const generateIconFromPNGBinaries = async (
  src: Uint8Array[],
  dir: string,
  options: ICONOptions,
  logger: Logger,
): Promise<string[]> => {
  logger.log("Icon generator from PNG:");
  logger.log(`  src: ${src.length} binaries`);
  logger.log(`  dir: ${path.resolve(dir)}`);

  const images = new Map<number, ImageInfo>();
  for (const [index, source] of src.entries()) {
    if (!(source instanceof Uint8Array)) {
      throw new TypeError(`Input image [${index}] is not a binary.`);
    }

    const { format, width, height } = await sharp(source).metadata();
    if (format !== "png") {
      throw new Error(`Input image [${index}] is not a PNG.`);
    }

    if (width !== height) {
      throw new Error(`Input image [${index}] is not a square, it is ${width}x${height}.`);
    }

    if (images.has(width)) {
      throw new Error(`Input image [${index}] is a duplicate of the size ${width}x${height}.`);
    }

    images.set(width, { size: width, source });
  }

  const targets: ImageInfo[] = [];
  for (const size of getRequiredPNGImageSizes(options)) {
    const image = images.get(size);
    if (!image) {
      throw new Error(`PNG image of ${size}x${size} is required.`);
    }

    targets.push(image);
  }

  return generate(targets, dir, options, logger);
};

/**
 * Generate an icon from SVG.
 * The PNG images are rendered in memory, no temporary file is written.
 * @param src - Path or binary of the SVG file.
 * @param dir - Path of the output files directory.
 * @param options - Options from command line.
 * @param logger - Logger.
 * @returns Path of generated files.
 */
const generateIconFromSVG = async (
  src: string | Uint8Array,
  dir: string,
  options: ICONOptions,
  logger: Logger,
): Promise<string[]> => {
  const isFile = typeof src === "string";
  const destDirPath = path.resolve(dir);
  logger.log("Icon generator from SVG:");
  logger.log(`  src: ${isFile ? path.resolve(src) : "binary"}`);
  logger.log(`  dir: ${destDirPath}`);

  if (!isFile) {
    // A file is not restricted to keep the compatibility, but a binary has no file name to tell the format.
    // Restricting it to SVG also prevents the unintended decoders from processing an untrusted binary.
    const { format } = await sharp(src).metadata();
    if (format !== "svg") {
      throw new Error("Input binary is not a SVG. Specify the PNG binaries as an array.");
    }
  }

  const svg = isFile ? fs.readFileSync(path.resolve(src)) : src;
  const images = await generatePNG(svg, getRequiredPNGImageSizes(options), logger);
  return generate(images, destDirPath, options, logger);
};

/**
 * Generate an icon from SVG or PNG.
 * @param src - Path of the SVG file or the PNG files directory, or binary of the SVG file, or binaries of the PNG files.
 * @param dest - Path of the output files directory.
 * @param options - Options.
 * @returns Path of generated files.
 */
const generateIcon = async (
  src: IconSource,
  dest: string,
  options: ICONOptions = { ico: {}, icns: {}, favicon: {}, report: false },
): Promise<string[]> => {
  const isBinary = src instanceof Uint8Array;
  if (!(typeof src === "string" || isBinary || Array.isArray(src))) {
    throw new TypeError("Input must be a path, a binary of SVG or an array of PNG binaries.");
  }

  if (typeof src === "string" && !fs.existsSync(src)) {
    throw new Error("Input file or directory is not found.");
  }

  if (!fs.existsSync(dest)) {
    throw new Error("Output directory is not found.");
  }

  // Output all by default if no icon is specified
  if (!(options.ico || options.icns || options.favicon)) {
    options.ico = {};
    options.icns = {};
    options.favicon = {};
  }

  // Without this, nothing is required and it would fall back to the sizes of all the icons
  if (options.favicon?.png === false && options.favicon.ico === false) {
    throw new Error("Both PNG and ICO of Favicon are disabled. Omit `favicon` to not output it.");
  }

  const logger = new Logger(options.report);
  if (Array.isArray(src)) {
    return generateIconFromPNGBinaries(src, dest, options, logger);
  }

  if (isBinary || !fs.statSync(src).isDirectory()) {
    return generateIconFromSVG(src, dest, options, logger);
  }

  return generateIconFromPNG(src, dest, options, logger);
};

export default generateIcon;
