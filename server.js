import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeHandler } from "./lib/outcomes.js";
import { openSqlite } from "./lib/sqlite.js";

const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/rooms.js", ["rooms.js", "text/javascript; charset=utf-8"]],
]);

export function createRoomReadyServer(databasePath) {
  const store = openSqlite(databasePath);
  const outcomes = makeHandler(() => store);

  const server = createServer(async (request, response) => {
    const path = new URL(request.url, "http://localhost").pathname;
    if (path === "/api/outcomes") return outcomes(request, response);
    const asset = files.get(path);
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    if (!asset || !["GET", "HEAD"].includes(request.method)) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return response.end("Not found");
    }
    try {
      const body = await readFile(new URL("./public/" + asset[0], import.meta.url));
      response.writeHead(200, { "Content-Type": asset[1], "Content-Length": body.length });
      response.end(request.method === "HEAD" ? undefined : body);
    } catch {
      response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Could not load asset");
    }
  });

  server.on("close", () => store.close());
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const host = process.env.HOST ?? "127.0.0.1";
  const port = Number(process.env.PORT ?? 3000);
  const path = process.env.ROOMREADY_DB ?? fileURLToPath(new URL(".roomready/outcomes.sqlite", import.meta.url));
  const server = createRoomReadyServer(path);
  server.on("error", (error) => {
    console.error("RoomReady could not start:", error.message);
    process.exitCode = 1;
  });
  server.listen(port, host, () => {
    console.log("RoomReady is running at http://" + host + ":" + server.address().port);
  });
}
