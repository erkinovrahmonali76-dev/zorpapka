import { join, normalize } from "node:path";
import postgres from "postgres";

const ROOT = process.cwd();
const PORT = Number(Bun.env.PORT || 3000);
const DATABASE_URL = Bun.env.DATABASE_URL;
const sql = DATABASE_URL
  ? postgres(DATABASE_URL, {
      max: 5,
      idle_timeout: 20,
      connect_timeout: 15,
      ssl: DATABASE_URL.includes("localhost") ? false : "require",
    })
  : null;

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

async function initializeDatabase() {
  if (!sql) return;
  const schema = await Bun.file(join(ROOT, "db/schema.sql")).text();
  await sql.unsafe(schema);
  console.log("PostgreSQL schema initialized");
}

Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/health") {
      if (!sql) return json({ ok: true, database: "not_configured" });
      try {
        await sql`SELECT 1`;
        return json({ ok: true, database: "connected" });
      } catch {
        return json({ ok: false, database: "disconnected" }, 503);
      }
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "API endpoint hali ishlab chiqilmoqda." }, 501);
    }

    let pathname: string;
    try { pathname = decodeURIComponent(url.pathname); }
    catch { return new Response("Bad Request", { status: 400 }); }
    if (pathname === "/") pathname = "/index.html";
    const safePath = normalize(pathname).replace(/^([/\\])+/, "");
    const filePath = join(ROOT, safePath);
    if (!filePath.startsWith(ROOT)) return new Response("Forbidden", { status: 403 });

    const file = Bun.file(filePath);
    if (await file.exists()) {
      const ext = filePath.slice(filePath.lastIndexOf("."));
      return new Response(file, {
        headers: {
          "Content-Type": MIME[ext] || "application/octet-stream",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const index = Bun.file(join(ROOT, "index.html"));
    if (await index.exists()) {
      return new Response(index, { headers: { "Content-Type": MIME[".html"] } });
    }
    return new Response("Not Found", { status: 404 });
  },
});

initializeDatabase().catch((error) => {
  console.error("Database initialization failed:", error);
  process.exit(1);
});

console.log(`AKOSH MARKET server listening on :${PORT}`);
