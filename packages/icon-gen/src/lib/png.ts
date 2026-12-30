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

/**
 * Render the SVG to a PNG in memory.
 * @param svg - Binary of the SVG file.
 * @param size - The size (width/height) of the image.
 * @param logger - Logger.
 * @returns Information of the rendered image.
 */
const generate = async (svg: Uint8Array, size: number, logger: Logger): Promise<ImageInfo> => {
  logger.log(`  Render: ${size}x${size}`);

  const source = await sharp(svg)
    .png({ compressionLevel: 9 })
    .resize(size, size, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .toBuffer();

  return { size, source };
};

/**
 * Render the SVG to the PNG images in memory.
 * No file is written, so the SVG given as a binary never touches the file system.
 * @param svg - Binary of the SVG file.
 * @param sizes - Required PNG image size.
 * @param logger - Logger.
 * @returns Information of the rendered images.
 */
export const generatePNG = async (
  svg: Uint8Array,
  sizes: number[],
  logger: Logger,
): Promise<ImageInfo[]> => {
  logger.log("SVG to PNG:");

  const images: ImageInfo[] = [];
  for (const size of sizes) {
    images.push(await generate(svg, size, logger));
  }

  return images;
};

export default generatePNG;
