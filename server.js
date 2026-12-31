import http from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { dirname, join, normalize, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { server as wisp, logging } from "@mercuryworkshop/wisp-js/server";

logging.set_level(logging.WARN);
const root = dirname(fileURLToPath(import.meta.url));
const pkg = (name) => join(root, "node_modules/@mercuryworkshop", name, "dist");
const mounts = [
  ["/scram/", pkg("scramjet")],
  ["/baremux/", pkg("bare-mux")],
  ["/libcurl/", pkg("libcurl-transport")],
  ["/", join(root, "public")],
];
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm" };

const app = http.createServer((req, res) => {
  const path = req.url.split("?")[0];
  const [prefix, dir] = mounts.find(([p]) => path.startsWith(p));
  const file = join(dir, normalize("/" + (path.slice(prefix.length) || "index.html")));
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404).end("Not found. ページを再読み込みしてください。");
    return;
  }
  res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});

app.on("upgrade", (req, socket, head) => {
  if (req.url === "/wisp/") wisp.routeRequest(req, socket, head);
  else socket.destroy();
});

app.listen(process.env.PORT || 8080, "0.0.0.0", () => console.log("ready"));
