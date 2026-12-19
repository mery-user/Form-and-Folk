import http from "node:http";
import { readFile } from "node:fs/promises";

const port = Number(process.env.PORT || 5173);
const host = process.env.HOST || "127.0.0.1";
const root = new URL("./", import.meta.url);
const types = { html: "text/html", css: "text/css", js: "text/javascript", jpg: "image/jpeg" };

http
  .createServer(async (request, response) => {
    try {
      const path = new URL(request.url, "http://localhost").pathname;
      const file = path === "/" ? "index.html" : path.slice(1);
      if (!/^((?:index|studio)\.html|assets\/[a-z0-9-]+\.jpg|src\/[a-z-]+\.(js|css))$/.test(file)) {
        response.writeHead(404).end();
        return;
      }
      const data = await readFile(new URL(file, root));
      response.writeHead(200, {
        "Content-Type": types[file.split(".").pop()] + "; charset=utf-8",
        "Cache-Control": "no-cache",
      });
      response.end(data);
    } catch {
      response.writeHead(404).end();
    }
  })
  .listen(port, host, () =>
    console.log("Form & Folk available at http://" + host + ":" + port),
  );
