import fs from "node:fs";
import { Command, InvalidArgumentError, type OptionValues } from "commander";
import generateIcon, { type ICONOptions, type IconOverride } from "../lib/index.js";

/** Options of command line interface. */
type CLIOptions = {
  /** Path of the SVG file or PNG file directory. */
  input: string;
  /** Path of the output directory. */
  output: string;
  /** Options of the icon generation. */
  icon: ICONOptions;
};

/**
 * Parse the part related to icon generation from options obtained by commander.
 * @param opts - Options obtained by commander.
 * @returns Options of the icon generation.
 */
const parseIconOptions = (opts: OptionValues): ICONOptions => {
  const results: ICONOptions = { report: !!opts.report };
  if (opts.ico) {
    results.ico = {};
    if (opts.icoName) {
      results.ico.name = opts.icoName;
    }

    if (opts.icoSizes) {
      results.ico.sizes = opts.icoSizes;
    }
  }

  if (opts.icns) {
    results.icns = {};
    if (opts.icnsName) {
      results.icns.name = opts.icnsName;
    }

    if (opts.icnsSizes) {
      results.icns.sizes = opts.icnsSizes;
    }
  }

  if (opts.favicon) {
    results.favicon = {};
    if (opts.faviconName) {
      results.favicon.name = opts.faviconName;
    }

    if (opts.faviconPngSizes) {
      results.favicon.pngSizes = opts.faviconPngSizes;
    }

    if (opts.faviconIcoSizes) {
      results.favicon.icoSizes = opts.faviconIcoSizes;
    }

    // Negatable options of commander are `true` by default, only the explicit disabling is passed
    if (opts.faviconPng === false) {
      results.favicon.png = false;
    }

    if (opts.faviconIco === false) {
      results.favicon.ico = false;
    }
  }

  if (opts.override) {
    results.overrides = opts.override;
  }

  if (opts.padding !== undefined) {
    results.padding = opts.padding;
  }

  if (opts.background !== undefined) {
    results.background = opts.background;
  }

  if (opts.hash) {
    results.hash = true;
  }

  // Generate all with default settings
  if (!(results.ico || results.icns || results.favicon)) {
    results.ico = {};
    results.icns = {};
    results.favicon = {};
  }

  return results;
};

/**
 * Read the version of this package from `package.json`.
 * @returns Version string.
 */
const readVersion = (): string => {
  const url = new URL("../../package.json", import.meta.url);
  return JSON.parse(fs.readFileSync(url, "utf8")).version;
};

/**
 * Parse the sizes specification.
 * @param arg - Argument of command line interface.
 * @returns Size of PNG images.
 */
const parseSizes = (arg: string): number[] => arg.split(",").map((n) => Number(n));

/**
 * Parse the override specification, `<Path>:<Sizes>` e.g. `small.svg:16,24,32`.
 * It is split by the last `:`, so the path can contain `:` e.g. the drive letter of Windows.
 * @param arg - Argument of command line interface.
 * @param previous - Overrides parsed so far, the option can be specified more than once.
 * @returns Overrides of the images.
 */
const parseOverride = (arg: string, previous: IconOverride[] = []): IconOverride[] => {
  const pos = arg.lastIndexOf(":");
  const src = arg.slice(0, Math.max(pos, 0));
  const sizes = arg.slice(pos + 1);
  if (src === "" || !/^\d+(,\d+)*$/.test(sizes)) {
    throw new InvalidArgumentError('Specify as "<Path>:<Sizes>", e.g. "small.svg:16,24,32".');
  }

  return previous.concat({ src, sizes: parseSizes(sizes) });
};

/**
 * Parse the arguments of command line interface.
 * @param argv - Arguments of command line interface.
 * @returns Parsed options.
 */
export const parseArgv = (argv: string[]): CLIOptions => {
  const program = new Command();
  program
    .usage("icon-gen [options]")
    .description(
      'Generate an icon from the SVG or PNG file.\nIf "--ico", "--icns", "--favicon" is not specified, everything is output in the standard setting.',
    )
    .option("-i, --input <Path>", "Path of the SVG file or PNG file directory.")
    .option("-o, --output <Path>", "Path of the output directory.")
    .option("-r, --report", "Display the process reports, default is disable.")
    .option("--ico", 'Output ICO file with default settings, option is "--ico-*".')
    .option("--ico-name <Name>", "ICO file name to output.")
    .option("--ico-sizes [Sizes]", "PNG size list to structure ICO file", parseSizes)
    .option("--icns", 'Output ICNS file with default settings, option is "--icns-*".')
    .option("--icns-name <Name>", "ICO file name to output.")
    .option("--icns-sizes [Sizes]", "PNG size list to structure ICNS file", parseSizes)
    .option("--favicon", 'Output Favicon files with default settings, option is "--favicon-*".')
    .option(
      "--favicon-name <Name>",
      'prefix of the PNG file. Start with the alphabet, can use "-" and "_"',
    )
    .option("--favicon-png-sizes [Sizes]", "Sizes of the Favicon PNG files", parseSizes)
    .option(
      "--favicon-ico-sizes [Sizes]",
      "PNG size list to structure Favicon ICO file",
      parseSizes,
    )
    .option(
      "--override <Path:Sizes>",
      "Render the images of the sizes from another SVG file, can be specified more than once",
      parseOverride,
    )
    .option(
      "--padding <Ratio>",
      "Padding of an each side as a ratio of the image size, 0 or more and less than 0.5 (SVG only)",
      Number,
    )
    .option(
      "--background <Color>",
      'Background color in the CSS format, e.g. "#fff", the image becomes opaque (SVG only)',
    )
    .option(
      "--hash",
      'Add the hash of the content to the names of the output files, e.g. "favicon.1a2b3c4d.ico"',
    )
    .option("--no-favicon-png", "Do not output the Favicon PNG files")
    .option("--no-favicon-ico", "Do not output the Favicon ICO file (favicon.ico)")
    .version(readVersion(), "-v, --version");

  program.on("--help", () => {
    console.log(`
Examples:
  $ icon-gen -i sample.svg -o ./dist -r
  $ icon-gen -i ./images -o ./dist -r
  $ icon-gen -i sample.svg -o ./dist --ico --icns
  $ icon-gen -i sample.svg -o ./dist --ico --ico-name sample --ico-sizes 16,32
  $ icon-gen -i sample.svg -o ./dist --icns --icns-name sample --icns-sizes 16,32
  $ icon-gen -i sample.svg -o ./dist --favicon --favicon-name=favicon- --favicon-png-sizes 16,32,128 --favicon-ico-sizes 16,32
  $ icon-gen -i sample.svg -o ./dist --favicon --favicon-png-sizes 16,48,128 --no-favicon-ico
  $ icon-gen -i sample.svg -o ./dist --ico --icns --override small.svg:16,24,32
  $ icon-gen -i sample.svg -o ./dist --favicon --favicon-name maskable- --favicon-png-sizes 192,512 --no-favicon-ico --padding 0.1 --background "#fff"
  $ icon-gen -i sample.svg -o ./dist --favicon --hash -r

See also:
  https://github.com/akabekobeko/npm-icon-gen`);
  });

  // Print help and exit if there are no arguments
  if (argv.length < 3) {
    program.help();
  }

  program.parse(argv);
  const opts = program.opts();
  return {
    input: opts.input,
    output: opts.output,
    icon: parseIconOptions(opts),
  };
};

/**
 * Run the tool based on command line arguments.
 * @param argv - Arguments of command line interface.
 * @returns Path of generated files.
 */
const exec = (argv: string[]): Promise<string[]> => {
  const options = parseArgv(argv);
  return generateIcon(options.input, options.output, options.icon);
};

export default exec;
