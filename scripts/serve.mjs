import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve("dist");
http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    let file = path.resolve(root, "." + url.pathname);
    if (!file.startsWith(root + path.sep) && file !== root) {
      res.writeHead(400).end();
      return;
    }
    if (fs.statSync(file, { throwIfNoEntry: false })?.isDirectory())
      file = path.join(file, "index.html");
    if (!fs.existsSync(file)) {
      file = path.join(root, "404.html");
      res.statusCode = 404;
    }
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html; charset=utf-8",
        ".xml": "application/xml; charset=utf-8",
        ".txt": "text/plain; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".mjs": "text/javascript; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".png": "image/png",
        ".webp": "image/webp",
        ".mp4": "video/mp4",
        ".jpg": "image/jpeg",
        ".svg": "image/svg+xml",
        ".woff2": "font/woff2",
        ".pdf": "application/pdf",
      }[path.extname(file)] || "application/octet-stream",
    );
    if (path.extname(file) === ".mp4") {
      const size = fs.statSync(file).size;
      res.setHeader("Accept-Ranges", "bytes");
      const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      if (range) {
        const start = Number(range[1]),
          end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
        if (start > end) {
          res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
          return;
        }
        res.writeHead(206, {
          "Content-Range": `bytes ${start}-${end}/${size}`,
          "Content-Length": end - start + 1,
        });
        fs.createReadStream(file, { start, end }).pipe(res);
        return;
      }
      res.setHeader("Content-Length", size);
    }
    fs.createReadStream(file).pipe(res);
  })
  .listen(Number(process.env.PORT || 4173), "127.0.0.1", () =>
    console.log("Preview http://127.0.0.1:" + (process.env.PORT || 4173)),
  );
