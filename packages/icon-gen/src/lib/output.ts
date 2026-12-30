import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/** Length of the hash in a file name. */
const HASH_LENGTH = 8;

/**
 * Create the name of an output file.
 * @param name - Name of the file without the extension.
 * @param ext - Extension of the file, e.g. `.ico`.
 * @param data - Content of the file.
 * @param hash - `true` to add the hash of the content to the name, e.g. `app.1a2b3c4d.ico`.
 * @returns Name of the file.
 */
export const createFileName = (
  name: string,
  ext: string,
  data: Uint8Array,
  hash?: boolean,
): string => {
  if (!hash) {
    return name + ext;
  }

  // It is not for the security but for the cache busting, so the head of the digest is enough.
  // The name consists only of the hexadecimal, so it never affects the path.
  const digest = crypto.createHash("sha256").update(data).digest("hex");
  return `${name}.${digest.slice(0, HASH_LENGTH)}${ext}`;
};

/**
 * Write an output file.
 * The name is decided from the content before writing, so no file is renamed or removed
 * except the incomplete one when it failed to write.
 * @param dir - Path of the output directory.
 * @param name - Name of the file without the extension.
 * @param ext - Extension of the file, e.g. `.ico`.
 * @param data - Content of the file.
 * @param hash - `true` to add the hash of the content to the name.
 * @returns Path of the written file.
 */
export const writeOutputFile = async (
  dir: string,
  name: string,
  ext: string,
  data: Uint8Array,
  hash?: boolean,
): Promise<string> => {
  const dest = path.join(dir, createFileName(name, ext, data, hash));
  try {
    await fs.promises.writeFile(dest, data);
  } catch (err) {
    fs.rmSync(dest, { force: true });
    throw err;
  }

  return dest;
};
