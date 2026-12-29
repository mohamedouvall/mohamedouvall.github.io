import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

// Earlier drafts remain in the source folder. Only the current assets ship.
const archived = new Set(
  [
    "orderlens/overview.png",
    "sellerlens/dashboard.png",
    ...[
      "drone_field.jpg",
      "field-edge.webp",
      "field-test.png",
      "field-wide-view.webp",
      "sard-examples.webp",
      "wisard-examples.webp",
    ].map((file) => "search-rescue-uav/" + file),
  ].map((file) => path.normalize("public/images/projects/" + file)),
);

export async function prepareMedia(out) {
  fs.cpSync("public", out, {
    recursive: true,
    filter: (file) => !archived.has(path.normalize(file)),
  });
  const images = new Map();
  const root = path.join("public", "images");
  const files = fs
    .readdirSync(root, { recursive: true })
    .filter((f) => /\.(png|jpe?g|svg|webp)$/i.test(f));
  for (const file of files) {
    if (archived.has(path.join(root, file))) continue;
    const src = "/images/" + file.replaceAll("\\", "/");
    const image = sharp(out + src);
    const { width, height } = await image.metadata();
    const sizes = [];
    if (src.endsWith(".svg") && src.includes("/projects/")) {
      await sharp(out + src, { density: 144 })
        .resize(1200, 630, { fit: "contain", background: "#eef1ef" })
        .flatten({ background: "#eef1ef" })
        .png()
        .toFile(out + src + ".png");
    }
    // Downsample photographs only. Preserve full-resolution plots and screenshots.
    if (
      /^\/images\/(about|projects\/search-rescue-uav)\//.test(src) &&
      width > 700 &&
      !src.endsWith("flight-poster.jpg")
    ) {
      const widths = src.includes("drone-on-field")
        ? [200, 480, 880]
        : [480, 880];
      for (const size of widths) {
        if (width < size * 1.2) continue;
        const candidate = src + "." + size + ".webp";
        await image
          .clone()
          .resize({ width: size })
          .webp({ quality: 83 })
          .toFile(out + candidate);
        sizes.push(candidate + " " + size + "w");
      }
    }
    images.set(src, { width, height, sizes });
  }
  // Only static <img> elements participate. Image viewers can change their source.
  return (html) =>
    html.replace(/<img\b[^>]*\bsrc="(\/images\/[^"]+)"[^>]*>/g, (tag, src) => {
      const meta = images.get(src);
      if (!meta) throw Error("Unknown image: " + src);
      const { width, height, sizes } = meta;
      if (
        tag.includes('alt=""') &&
        !tag.includes('class="cover"') &&
        !tag.includes('width="')
      ) {
        return tag.replace("<img ", '<img loading="lazy" ');
      }
      const dims = tag.includes(' width="')
        ? ""
        : ` width="${width}" height="${height}"`;
      const layout = tag.includes(' sizes="')
        ? ""
        : ' sizes="(max-width: 760px) 92vw, (max-width: 1380px) 45vw, 630px"';
      const variants = sizes.length
        ? ` srcset="${[...sizes, src + " " + width + "w"].join(", ")}"${layout}`
        : "";
      return tag.slice(0, -1) + dims + variants + ">";
    });
}
