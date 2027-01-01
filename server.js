import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import contactHandler from "./api/contact.js";

const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
  ["/script.js", ["script.js", "text/javascript; charset=utf-8"]]
]);

createServer(async (request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  if (path === "/api/contact") {
    response.status = (code) => { response.statusCode = code; return response; };
    response.json = (data) => {
      response.setHeader("Content-Type", "application/json");
      response.end(JSON.stringify(data));
    };
    try {
      let body = "";
      for await (const chunk of request) {
        body += chunk;
        if (body.length > 100000) return response.status(413).json({ error: "Message too large." });
      }
      request.body = body ? JSON.parse(body) : {};
    } catch {
      return response.status(400).json({ error: "Invalid request." });
    }
    return contactHandler(request, response);
  }
  const file = files.get(path);
  if (!file || !["GET", "HEAD"].includes(request.method)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const content = await readFile(new URL(file[0], import.meta.url));
    response.writeHead(200, { "Content-Type": file[1] });
    response.end(request.method === "HEAD" ? undefined : content);
  } catch {
    response.writeHead(500).end();
  }
}).listen(Number(process.env.PORT || 3000), () => {
  console.log(`Portfolio listening on http://localhost:${process.env.PORT || 3000}`);
});
