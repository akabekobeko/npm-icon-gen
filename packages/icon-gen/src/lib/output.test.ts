import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createFileName, writeOutputFile } from "./output.js";
import { createTempDir, removeTempDir, sha256 } from "./testUtils.js";

let dir = "";

beforeEach(() => {
  dir = createTempDir();
});

afterEach(() => {
  removeTempDir(dir);
});

test("createFileName: without hash", () => {
  const data = Buffer.from("icon");
  expect(createFileName("app", ".ico", data)).toBe("app.ico");
  expect(createFileName("app", ".ico", data, false)).toBe("app.ico");
});

test("createFileName: hash is the head of SHA-256 of the content", () => {
  const data = Buffer.from("icon");
  const name = createFileName("favicon-32", ".png", data, true);
  expect(name).toBe(`favicon-32.${sha256(data).slice(0, 8)}.png`);
  expect(name).toMatch(/^favicon-32\.[0-9a-f]{8}\.png$/);

  // It depends only on the content
  expect(createFileName("favicon-32", ".png", Buffer.from("icon"), true)).toBe(name);
  expect(createFileName("favicon-32", ".png", Buffer.from("icon2"), true)).not.toBe(name);
});

test("writeOutputFile", async () => {
  const data = Buffer.from("icon");
  const plain = await writeOutputFile(dir, "app", ".ico", data);
  const hashed = await writeOutputFile(dir, "app", ".ico", data, true);

  expect(plain).toBe(path.join(dir, "app.ico"));
  expect(hashed).toBe(path.join(dir, createFileName("app", ".ico", data, true)));
  expect(fs.readFileSync(plain).equals(data)).toBe(true);
  expect(fs.readFileSync(hashed).equals(data)).toBe(true);
});

test("writeOutputFile: existing file of the name without hash is not touched", async () => {
  const existing = path.join(dir, "app.ico");
  fs.writeFileSync(existing, "existing");

  await writeOutputFile(dir, "app", ".ico", Buffer.from("icon"), true);
  expect(fs.readFileSync(existing, "utf8")).toBe("existing");
  expect(fs.readdirSync(dir).length).toBe(2);
});

// The owner of the file on Windows and the root can open a read-only file
const canOpenReadOnly = process.platform === "win32" || process.getuid?.() === 0;

test.skipIf(canOpenReadOnly)(
  "writeOutputFile: existing file is kept when it failed to open",
  async () => {
    const existing = path.join(dir, "app.ico");
    fs.writeFileSync(existing, "existing", { mode: 0o444 });

    await expect(writeOutputFile(dir, "app", ".ico", Buffer.from("icon"))).rejects.toThrow();
    expect(fs.readFileSync(existing, "utf8")).toBe("existing");
  },
);

test("writeOutputFile: failed to write", async () => {
  await expect(
    writeOutputFile(path.join(dir, "not-exists"), "app", ".ico", Buffer.from("icon")),
  ).rejects.toThrow();
});
