import sharp from "sharp";
import type Logger from "./logger.js";

/** Source of an image, path of the file or binary of the file in memory. */
export type ImageSource = string | Uint8Array;

/** Image information. */
export type ImageInfo = {
  /** Image size (width/height). */
  size: number;
  /** Source of a PNG image. */
  source: ImageSource;
};

/** Decoded PNG image. */
export type RawImage = {
  /** Pixels in 8bit RGBA, the coordinate structure is the Top/Left to Bottom/Right. */
  data: Buffer;
  /** Width of the image in pixels. */
  width: number;
  /** Height of the image in pixels. */
  height: number;
};

/**
 * Decode a PNG to 8bit RGBA pixels.
 * Regardless of the color type (palette, grayscale, without alpha) and the bit depth of the file,
 * the result is always normalized to 4 channels of 8bit.
 * @param source - Source of a PNG image.
 * @returns Decoded image.
 */
export const readPNG = async (source: ImageSource): Promise<RawImage> => {
  // sharp outputs 8bit sRGB by default, so only the alpha channel has to be added explicitly
  const { data, info } = await sharp(source)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return { data, width: info.width, height: info.height };
};

/**
 * Filter by size to the specified image information.
 * @param images - Image file information.
 * @param sizes - Required sizes.
 * @returns Filtered image information.
 */
export const filterImagesBySizes = (images: ImageInfo[], sizes: number[]) =>
  images
    .filter((image) => sizes.some((size) => image.size === size))
    .sort((a, b) => a.size - b.size);

/** Options to render the SVG. */
export type RenderOptions = {
  /**
   * Padding of an each side as a ratio of the image size, `0` or more and less than `0.5`.
   * e.g. `0.1` renders the SVG to 80% of the image size and centers it.
   */
  padding?: number;
  /**
   * Background color in the CSS format, e.g. `#fff`. The image becomes opaque.
   * The transparent pixels of the SVG and the padding are filled with it. Default is transparent.
   */
  background?: string;
};

/** Transparent color for the area that is not covered by the SVG. */
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

/**
 * Verify the options to render the SVG.
 * @param options - Options to verify.
 * @param name - Name of the owner of the options for the error message, e.g. "override [0]".
 */
export const verifyRenderOptions = (options: RenderOptions, name?: string): void => {
  const of = name ? ` of ${name}` : "";
  const { padding, background } = options;
  if (
    padding !== undefined &&
    !(typeof padding === "number" && Number.isFinite(padding) && 0 <= padding && padding < 0.5)
  ) {
    throw new TypeError(`\`padding\`${of} must be a number, 0 or more and less than 0.5.`);
  }

  if (background !== undefined) {
    if (typeof background !== "string") {
      throw new TypeError(`\`background\`${of} must be a string of the color.`);
    }

    try {
      // The color is parsed when the image is created, so an invalid one is found before rendering
      sharp({ create: { width: 1, height: 1, channels: 3, background } });
    } catch {
      throw new TypeError(`\`background\`${of} is not a valid color: "${background}".`);
    }
  }
};

/**
 * Render the SVG to a PNG in memory.
 * @param svg - Binary of the SVG file.
 * @param size - The size (width/height) of the image.
 * @param options - Options to render the SVG.
 * @param logger - Logger.
 * @returns Information of the rendered image.
 */
const generate = async (
  svg: Uint8Array,
  size: number,
  options: RenderOptions,
  logger: Logger,
): Promise<ImageInfo> => {
  logger.log(`  Render: ${size}x${size}`);

  // The SVG is rendered to the inside of the padding, at least 1 pixel
  const inner = Math.max(1, Math.round(size * (1 - (options.padding ?? 0) * 2)));
  const before = Math.floor((size - inner) / 2);
  const after = size - inner - before;

  // sharp runs the operations in its own order (flatten, resize, then extend) regardless of the order
  // of the calls. So the margins added by resize and extend are filled with the background directly,
  // and flatten fills the transparent pixels of the SVG. removeAlpha runs after them.
  const background = options.background ?? TRANSPARENT;
  let image = sharp(svg)
    .png({ compressionLevel: 9 })
    .resize(inner, inner, { fit: "contain", background });

  if (inner < size) {
    image = image.extend({ top: before, bottom: after, left: before, right: after, background });
  }

  if (options.background !== undefined) {
    // The margins have the alpha of the color (e.g. `rgba(255, 255, 255, 0.5)`), so remove the alpha channel
    // after all, it is applied after resize and extend. Otherwise the image would not be opaque.
    image = image.flatten({ background }).removeAlpha();
  }

  return { size, source: await image.toBuffer() };
};

/**
 * Render the SVG to the PNG images in memory.
 * No file is written, so the SVG given as a binary never touches the file system.
 * @param svg - Binary of the SVG file.
 * @param sizes - Required PNG image size.
 * @param logger - Logger.
 * @param options - Options to render the SVG.
 * @returns Information of the rendered images.
 */
export const generatePNG = async (
  svg: Uint8Array,
  sizes: number[],
  logger: Logger,
  options: RenderOptions = {},
): Promise<ImageInfo[]> => {
  logger.log("SVG to PNG:");

  const images: ImageInfo[] = [];
  for (const size of sizes) {
    images.push(await generate(svg, size, options, logger));
  }

  return images;
};

export default generatePNG;
