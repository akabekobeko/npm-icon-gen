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
import generatePNG, { type ImageInfo, type RenderOptions, verifyRenderOptions } from "./png.js";

/**
 * Source of the icon.
 * - `string`: Path of the SVG file or the PNG files directory.
 * - `Uint8Array` (`Buffer`): Binary of the SVG file.
 * - `Uint8Array[]` (`Buffer[]`): Binaries of the PNG files, the size of an each image is detected from its content.
 */
export type IconSource = string | Uint8Array | Uint8Array[];

/** Override of the images of the specific sizes. */
export type IconOverride = {
  /** Path or binary of the SVG file to render the images of `sizes`. */
  src: string | Uint8Array;
  /** Sizes of the images to override. The sizes that are not required by the icons are ignored. */
  sizes: number[];
  /** Padding for the images of this override. Default is `padding` of the options. */
  padding?: number;
  /** Background color for the images of this override. Default is `background` of the options. */
  background?: string;
};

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

  /**
   * Padding of an each side as a ratio of the image size, `0` or more and less than `0.5`.
   * e.g. `0.1` renders the SVG to 80% of the image size and centers it, which is the safe zone of
   * the maskable icon of PWA. It is applied to the images rendered from SVG, not to the PNG sources.
   */
  padding?: number;

  /**
   * Background color in the CSS format, e.g. `#fff`. The image becomes opaque.
   * The transparent pixels of the SVG and the padding are filled with it. Default is transparent.
   * It is applied to the images rendered from SVG, not to the PNG sources.
   */
  background?: string;

  /**
   * Render the images of the specific sizes from another SVG instead of `src`.
   * e.g. A simplified design for the small sizes. The same size must not be specified more than once.
   */
  overrides?: IconOverride[];

  /**
   * `true` to add the hash of the content to the names of all the output files,
   * e.g. `favicon-32.1a2b3c4d.png` and `favicon.1a2b3c4d.ico`. Default is `false`.
   * The name changes only when the content changes, so the files can be delivered as immutable.
   * The files of the previous hashes are not removed.
   */
  hash?: boolean;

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

  const { hash } = options;
  const results: string[] = [];
  if (options.icns) {
    results.push(await generateICNS(images, dir, logger, { ...options.icns, hash }));
  }

  if (options.ico) {
    results.push(await generateICO(images, dir, logger, { ...options.ico, hash }));
  }

  if (options.favicon) {
    const files = await generateFavicon(images, dir, logger, { ...options.favicon, hash });
    for (const file of files) {
      results.push(file);
    }
  }

  return results;
};

/**
 * Read the images from the PNG files directory.
 * @param pngDirPath - Absolute path of the PNG files directory.
 * @param sizes - Sizes of the required images.
 * @param dir - Path of the output files directory, only for the report.
 * @param logger - Logger.
 * @returns Information of the images.
 */
const readImagesFromPNG = (
  pngDirPath: string,
  sizes: number[],
  dir: string,
  logger: Logger,
): ImageInfo[] => {
  logger.log("Icon generator from PNG:");
  logger.log(`  src: ${pngDirPath}`);
  logger.log(`  dir: ${dir}`);

  const images = sizes.map((size) => ({ source: path.join(pngDirPath, `${size}.png`), size }));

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

  return images;
};

/**
 * Read the images from the binaries of the PNG files.
 * Unlike the PNG files directory, there is no file name, so the format and the size are verified by the content.
 * @param src - Binaries of the PNG files.
 * @param sizes - Sizes of the required images.
 * @param dir - Path of the output files directory, only for the report.
 * @param logger - Logger.
 * @returns Information of the images.
 */
const readImagesFromPNGBinaries = async (
  src: Uint8Array[],
  sizes: number[],
  dir: string,
  logger: Logger,
): Promise<ImageInfo[]> => {
  logger.log("Icon generator from PNG:");
  logger.log(`  src: ${src.length} binaries`);
  logger.log(`  dir: ${dir}`);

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
  for (const size of sizes) {
    const image = images.get(size);
    if (!image) {
      throw new Error(`PNG image of ${size}x${size} is required.`);
    }

    targets.push(image);
  }

  return targets;
};

/** Override whose SVG has been read. */
type LoadedOverride = {
  /** Path of the SVG file for the report, `undefined` if the source is a binary. */
  filePath?: string;
  /** Binary of the SVG file. */
  svg: Uint8Array;
  /** Options to render the SVG. */
  render: RenderOptions;
};

/**
 * Verify that the binary is a SVG.
 * @param svg - Binary to verify.
 * @param message - Error message when the binary is not a SVG.
 */
const verifySVG = async (svg: Uint8Array, message: string): Promise<void> => {
  const { format } = await sharp(svg).metadata();
  if (format !== "svg") {
    throw new Error(message);
  }
};

/**
 * Render the images from SVG.
 * The PNG images are rendered in memory, no temporary file is written.
 * @param filePath - Absolute path of the SVG file, `undefined` if the source is a binary.
 * @param svg - Binary of the SVG file.
 * @param sizes - Sizes of the required images.
 * @param dir - Path of the output files directory, only for the report.
 * @param render - Options to render the SVG.
 * @param logger - Logger.
 * @returns Information of the images.
 */
const readImagesFromSVG = async (
  filePath: string | undefined,
  svg: Uint8Array,
  sizes: number[],
  dir: string,
  render: RenderOptions,
  logger: Logger,
): Promise<ImageInfo[]> => {
  logger.log("Icon generator from SVG:");
  logger.log(`  src: ${filePath ?? "binary"}`);
  logger.log(`  dir: ${dir}`);

  if (filePath === undefined) {
    // A file is not restricted to keep the compatibility, but a binary has no file name to tell the format.
    // Restricting it to SVG also prevents the unintended decoders from processing an untrusted binary.
    await verifySVG(svg, "Input binary is not a SVG. Specify the PNG binaries as an array.");
  }

  return generatePNG(svg, sizes, logger, render);
};

/**
 * Verify the options of the overrides and read their SVG files.
 * It is synchronous, so that a mistake of the options is found before any image is read,
 * and the files are read with the current directory at the time of the call.
 * A file is read with the same path as the one checked, not with the normalized one,
 * because `..` after a symbolic link indicates a different file when it is normalized.
 * @param overrides - Overrides of the images.
 * @param render - Options to render the SVG, used unless the override has its own.
 * @returns Loaded overrides, and index of the override for an each size.
 */
const loadOverrides = (
  overrides: IconOverride[],
  render: RenderOptions,
): { loaded: LoadedOverride[]; indexes: Map<number, number> } => {
  if (!Array.isArray(overrides)) {
    throw new TypeError("`overrides` must be an array.");
  }

  const loaded: LoadedOverride[] = [];
  const indexes = new Map<number, number>();
  for (const [index, override] of overrides.entries()) {
    const src = override?.src;
    if (!(typeof src === "string" || src instanceof Uint8Array)) {
      throw new TypeError(`\`src\` of override [${index}] must be a path or a binary of SVG.`);
    }

    if (typeof src === "string" && !(fs.existsSync(src) && fs.statSync(src).isFile())) {
      throw new Error(`\`src\` of override [${index}] is not found.`);
    }

    const { sizes } = override;
    if (!(Array.isArray(sizes) && 0 < sizes.length)) {
      throw new TypeError(`\`sizes\` of override [${index}] must be a non-empty array.`);
    }

    for (const size of sizes) {
      if (!(Number.isInteger(size) && 0 < size)) {
        throw new TypeError(`\`sizes\` of override [${index}] must be positive integers.`);
      }

      if (indexes.has(size)) {
        throw new Error(`The size ${size} of override [${index}] is specified more than once.`);
      }

      indexes.set(size, index);
    }

    const own: RenderOptions = { padding: override.padding, background: override.background };
    verifyRenderOptions(own, `override [${index}]`);

    loaded.push({
      filePath: typeof src === "string" ? path.resolve(src) : undefined,
      svg: typeof src === "string" ? fs.readFileSync(src) : src,
      render: {
        padding: own.padding ?? render.padding,
        background: own.background ?? render.background,
      },
    });
  }

  return { loaded, indexes };
};

/**
 * Render the images of the overrides.
 * @param overrides - Loaded overrides.
 * @param indexes - Index of the override for an each size.
 * @param sizes - Sizes of the images required by the icons.
 * @param logger - Logger.
 * @returns Information of the images.
 */
const readImagesFromOverrides = async (
  overrides: LoadedOverride[],
  indexes: Map<number, number>,
  sizes: number[],
  logger: Logger,
): Promise<ImageInfo[]> => {
  const images: ImageInfo[] = [];
  for (const [index, override] of overrides.entries()) {
    // The sizes that are not required are ignored, because they depend on the icons to output
    const targets = sizes.filter((size) => indexes.get(size) === index);
    if (targets.length === 0) {
      continue;
    }

    logger.log(`Override [${index}]:`);
    logger.log(`  src: ${override.filePath ?? "binary"}`);
    images.push(...(await generatePNG(override.svg, targets, logger, override.render)));
  }

  return images;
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

  // The relative paths are resolved and the SVG files are read before the first `await`.
  // After that, the caller may have changed the current directory while the promise is pending.
  const dir = path.resolve(dest);
  const logger = new Logger(options.report);
  const render: RenderOptions = { padding: options.padding, background: options.background };
  verifyRenderOptions(render);
  if (!(options.hash === undefined || typeof options.hash === "boolean")) {
    // A string such as "false" would enable it silently
    throw new TypeError("`hash` must be a boolean.");
  }

  const overrides = loadOverrides(options.overrides ?? [], render);
  const srcPath = typeof src === "string" ? path.resolve(src) : undefined;
  const isSVG = isBinary || (typeof src === "string" && !fs.statSync(src).isDirectory());

  // The images of the overridden sizes are not required for the source
  const sizes = getRequiredPNGImageSizes(options);
  const srcSizes = sizes.filter((size) => !overrides.indexes.has(size));
  if (!isSVG && srcSizes.length === sizes.length && (render.padding || render.background)) {
    // The PNG sources are used as they are and no override is rendered,
    // so the options would be silently ignored
    throw new Error("`padding` and `background` are only for SVG, the source is PNG.");
  }
  const svg = typeof src === "string" && isSVG ? fs.readFileSync(src) : src;

  // All the overrides must be SVG even if their sizes are not required, unlike the source,
  // a file is also restricted because there is no compatibility to keep
  for (const [index, override] of overrides.loaded.entries()) {
    await verifySVG(override.svg, `\`src\` of override [${index}] is not a SVG.`);
  }

  let images: ImageInfo[];
  if (Array.isArray(src)) {
    images = await readImagesFromPNGBinaries(src, srcSizes, dir, logger);
  } else if (isSVG) {
    images = await readImagesFromSVG(srcPath, svg as Uint8Array, srcSizes, dir, render, logger);
  } else {
    images = readImagesFromPNG(srcPath as string, srcSizes, dir, logger);
  }

  images.push(
    ...(await readImagesFromOverrides(overrides.loaded, overrides.indexes, sizes, logger)),
  );
  images.sort((a, b) => a.size - b.size);

  return generate(images, dir, options, logger);
};

export default generateIcon;
