import { createServer, request } from "node:http";
const origin = new URL(process.env.APP_ORIGIN);
if (!["localhost", "127.0.0.1"].includes(origin.hostname))
  throw Error("Loopback origin required");
createServer((req, res) => {
  const r = request(
    {
      host: "127.0.0.1",
      port: req.url.startsWith("/api/") ? 3001 : 3002,
      method: req.method,
      path: req.url,
      headers: req.headers,
    },
    (up) => {
      res.writeHead(up.statusCode, up.headers);
      up.pipe(res);
    },
  );
  r.on("error", () => {
    res.writeHead(502);
    res.end();
  });
  req.pipe(r);
}).listen(Number(origin.port), "127.0.0.1");
