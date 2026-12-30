import { expect, test } from "vitest";
import { parseArgv } from "./cli.js";

test("--input", () => {
  const argv = ["", "", "--input", "sample.svg"];
  const options = parseArgv(argv);
  expect(options.input).toBe("sample.svg");
});

test("-i", () => {
  const argv = ["", "", "-i", "sample.svg"];
  const options = parseArgv(argv);
  expect(options.input).toBe("sample.svg");
});

test("--output", () => {
  const argv = ["", "", "--output", "./"];
  const options = parseArgv(argv);
  expect(options.output).toBe("./");
});

test("-o", () => {
  const argv = ["", "", "-o", "./"];
  const options = parseArgv(argv);
  expect(options.output).toBe("./");
});

test("parseArgv: icon", () => {
  const argv = ["", "", "-i", "sample.svg"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    icns: {},
    ico: {},
    favicon: {},
  });
});

test("--ico", () => {
  const argv = ["", "", "--ico"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    ico: {},
  });
});

test("--ico-name", () => {
  const argv = ["", "", "--ico", "--ico-name", "sample"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    ico: { name: "sample" },
  });
});

test("--ico-sizes", () => {
  const argv = ["", "", "--ico", "--ico-sizes", "24,32"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    ico: { sizes: [24, 32] },
  });
});

test("--icns", () => {
  const argv = ["", "", "--icns"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    icns: {},
  });
});

test("--icns-name", () => {
  const argv = ["", "", "--icns", "--icns-name", "sample"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    icns: { name: "sample" },
  });
});

test("--icns-sizes", () => {
  const argv = ["", "", "--icns", "--icns-sizes", "24,32"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    icns: { sizes: [24, 32] },
  });
});

test("--favicon", () => {
  const argv = ["", "", "--favicon"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    favicon: {},
  });
});

test("--favicon-name", () => {
  const argv = ["", "", "--favicon", "--favicon-name", "sample"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    favicon: { name: "sample" },
  });
});

test("--favicon-png-sizes", () => {
  const argv = ["", "", "--favicon", "--favicon-png-sizes", "24,32"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    favicon: { pngSizes: [24, 32] },
  });
});

test("--favicon-ico-sizes", () => {
  const argv = ["", "", "--favicon", "--favicon-ico-sizes", "24,32"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    favicon: { icoSizes: [24, 32] },
  });
});

test("--no-favicon-ico", () => {
  const argv = ["", "", "--favicon", "--favicon-png-sizes", "16,48", "--no-favicon-ico"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    favicon: { pngSizes: [16, 48], ico: false },
  });
});

test("--no-favicon-png", () => {
  const argv = ["", "", "--favicon", "--no-favicon-png"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    favicon: { png: false },
  });
});

test("--override", () => {
  const argv = ["", "", "--ico", "--override", "small.svg:16,24,32"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    ico: {},
    overrides: [{ src: "small.svg", sizes: [16, 24, 32] }],
  });
});

test("--override: more than once, path with a colon", () => {
  const argv = [
    "",
    "",
    "--ico",
    "--override",
    "C:\\icons\\small.svg:16",
    "--override",
    "m.svg:32,48",
  ];
  const options = parseArgv(argv);
  expect(options.icon.overrides).toStrictEqual([
    { src: "C:\\icons\\small.svg", sizes: [16] },
    { src: "m.svg", sizes: [32, 48] },
  ]);
});

test("--padding, --background", () => {
  const argv = ["", "", "--ico", "--padding", "0.1", "--background", "#fff"];
  const options = parseArgv(argv);
  expect(options.icon).toStrictEqual({
    report: false,
    ico: {},
    padding: 0.1,
    background: "#fff",
  });
});

test("--hash", () => {
  const options = parseArgv(["", "", "-i", "sample.svg", "--favicon", "--hash"]);
  expect(options.icon).toStrictEqual({ report: false, favicon: {}, hash: true });
});

test("--hash: not specified", () => {
  const options = parseArgv(["", "", "-i", "sample.svg", "--favicon"]);
  expect(options.icon.hash).toBeUndefined();
});
