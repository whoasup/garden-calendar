// Run after the API build. Use disposable credentials and a loopback-only TLS relay.
import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer as tcpServer } from "node:net";
import { createServer } from "node:tls";
import { promisify } from "node:util";
import { once } from "node:events";
const dir = mkdtempSync(join(tmpdir(), "garden-smtp-"));
const key = join(dir, "key.pem"),
  cert = join(dir, "cert.pem"),
  file = join(dir, "smtp.json");
const user = "fixture",
  password = randomUUID();
const steps = [];
let relay, plain;
try {
  execFileSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-subj",
      "/CN=localhost",
      "-addext",
      "subjectAltName=IP:127.0.0.1",
      "-days",
      "1",
      "-keyout",
      key,
      "-out",
      cert,
    ],
    { stdio: "ignore" },
  );
  relay = createServer(
    { key: readFileSync(key), cert: readFileSync(cert) },
    (socket) => {
      socket.setEncoding("utf8");
      socket.write("220 localhost ESMTP\r\n");
      let pending = "";
      socket.on("data", (chunk) => {
        pending += chunk;
        while (pending.includes("\r\n")) {
          const index = pending.indexOf("\r\n");
          const [command, , payload] = pending.slice(0, index).split(" ");
          pending = pending.slice(index + 2);
          steps.push(command);
          if (command === "EHLO")
            socket.write("250-localhost\r\n250 AUTH PLAIN\r\n");
          else if (command === "AUTH")
            socket.write(
              Buffer.from(payload, "base64").toString() ===
                "\0" + user + "\0" + password
                ? "235 Accepted\r\n"
                : "535 Rejected\r\n",
            );
          else if (command === "QUIT") socket.end("221 Bye\r\n");
          else socket.end("500 Unexpected command\r\n");
        }
      });
    },
  );
  relay.listen(0, "127.0.0.1");
  await once(relay, "listening");
  async function check(pass, trusted, server = relay) {
    writeFileSync(
      file,
      JSON.stringify({
        security: server === relay ? "tls" : "starttls",
        host: "127.0.0.1",
        port: server.address().port,
        user,
        password: pass,
      }),
      { mode: 0o600 },
    );
    const { stdout } = await promisify(execFile)(
      process.execPath,
      [
        "-e",
        "require('./dist/apps/api/diagnostics.js').verifyMail().then(console.log)",
      ],
      {
        env: {
          SMTP_CONFIG_FILE: file,
          ...(trusted ? { NODE_EXTRA_CA_CERTS: cert } : {}),
        },
        timeout: 15000,
      },
    );
    return stdout.trim();
  }
  assert.equal(await check(password, false), "failed");
  assert.deepEqual(steps, []);
  assert.equal(await check(password, true), "verified");
  assert.equal(await check(randomUUID(), true), "authFailed");
  assert.equal(steps.filter((s) => s === "AUTH").length, 2);
  assert(steps.every((s) => ["EHLO", "AUTH", "QUIT"].includes(s)));
  // A relay offering authentication without STARTTLS must never receive credentials.
  const cleartext = [];
  plain = tcpServer((socket) => {
    socket.write("220 localhost ESMTP\r\n");
    let buffer = "";
    socket.setEncoding("utf8");
    socket.on("data", (chunk) => {
      buffer += chunk;
      while (buffer.includes("\r\n")) {
        const end = buffer.indexOf("\r\n");
        const command = buffer.slice(0, end).split(" ")[0];
        buffer = buffer.slice(end + 2);
        cleartext.push(command);
        if (command === "EHLO")
          socket.write("250-localhost\r\n250 AUTH PLAIN\r\n");
        else socket.end("502 Unsupported\r\n");
      }
    });
  });
  plain.listen(0, "127.0.0.1");
  await once(plain, "listening");
  assert.equal(await check(password, false, plain), "failed");
  assert.equal(cleartext[0], "EHLO");
  assert(
    cleartext.every((command) =>
      ["EHLO", "STARTTLS", "QUIT"].includes(command),
    ),
  );
  console.log("ID12.2 TLS, authentication and no mail submission passed");
} finally {
  plain?.close();
  relay?.close();
  rmSync(dir, { recursive: true, force: true });
}
