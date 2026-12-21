// Generate the public logo at build time from the original artwork.
const fs = require("node:fs");
const path = require("node:path");
const { PNG } = require("pngjs");

const root = path.resolve(__dirname, "..");
const source = PNG.sync.read(fs.readFileSync(path.join(root, "assets", "logo-full-source.png")));
if (source.width % 2 || source.height % 2) throw new Error("Logo dimensions must be even");
const output = new PNG({ width: source.width / 2, height: source.height / 2 });

// Average each 2x2 block using premultiplied alpha to preserve transparent edges.
for (let y = 0; y < output.height; y++) {
  for (let x = 0; x < output.width; x++) {
    let alpha = 0;
    const rgb = [0, 0, 0];
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 2; dx++) {
        const i = ((y * 2 + dy) * source.width + x * 2 + dx) * 4;
        const a = source.data[i + 3];
        alpha += a;
        for (let channel = 0; channel < 3; channel++) rgb[channel] += source.data[i + channel] * a;
      }
    }
    const out = (y * output.width + x) * 4;
    for (let channel = 0; channel < 3; channel++) output.data[out + channel] = alpha ? Math.round(rgb[channel] / alpha) : 0;
    output.data[out + 3] = Math.round(alpha / 4);
  }
}
const destination = path.join(root, "public", "logo-full.png");
fs.writeFileSync(destination, PNG.sync.write(output, { deflateLevel: 9 }));
