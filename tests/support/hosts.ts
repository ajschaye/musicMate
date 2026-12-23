import { readFileSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer, get, type RequestListener, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "..");
export const buildFolder = path.join(root, "dist", "public");

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".m4a": "audio/mp4",
};

export type Host = { url: string; close: () => Promise<void> };

/** Serves on a free local port. */
async function listen(listener: RequestListener): Promise<Host> {
  const server = createServer(listener);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () =>
      new Promise((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
}

async function findFile(folder: string, pathname: string): Promise<string | undefined> {
  const file = path.join(folder, pathname === "/" ? "index.html" : path.normalize(pathname));
  if (!file.startsWith(folder + path.sep)) return undefined;
  const found = await stat(file).catch(() => undefined);
  return found?.isFile() ? file : undefined;
}

/** Sends a file, or the part a Range header asks for. Safari plays audio only from a host that does this. */
export async function sendFile(res: ServerResponse, file: string, range?: string) {
  const body = await readFile(file);
  const headers = { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream", "accept-ranges": "bytes" };
  const part = /^bytes=(\d+)-(\d*)$/.exec(range ?? "");
  if (!part) return void res.writeHead(200, { ...headers, "content-length": body.length }).end(body);
  const from = Number(part[1]);
  const to = Math.min(part[2] ? Number(part[2]) : Infinity, body.length - 1);
  res.writeHead(206, { ...headers, "content-range": `bytes ${from}-${to}/${body.length}`, "content-length": to - from + 1 });
  res.end(body.subarray(from, to + 1));
}

/** Reads the two forms vercel.json uses: a plain path, and one that ends in `:name(pattern)`. */
function toRule({ source, destination }: { source: string; destination: string }) {
  const match = /^([\w/-]+?)(?::(\w+)\((.+)\))?$/.exec(source);
  if (!match) throw new Error(`The test host cannot read the rewrite ${source}`);
  const [, prefix, name, pattern] = match;
  return {
    from: new RegExp(`^${prefix}${name ? `(${pattern})` : ""}$`),
    to: (value: string) => (name ? destination.replace(`:${name}`, value) : destination),
  };
}

/** Serves the demo build as Vercel would: files first, then the rewrites in vercel.json, then a 404. */
export async function startDemoHost(): Promise<Host> {
  const { outputDirectory, rewrites } = JSON.parse(readFileSync(path.join(root, "vercel.json"), "utf8"));
  const folder = path.join(root, outputDirectory);
  const rules = (rewrites as { source: string; destination: string }[]).map(toRule);

  return listen(async (req, res) => {
    const { pathname } = new URL(req.url!, "http://host");
    let file = await findFile(folder, pathname);
    for (const { from, to } of rules) {
      if (file) break;
      const match = from.exec(pathname);
      if (match) file = await findFile(folder, to(match[1] ?? ""));
    }
    if (!file) return void res.writeHead(404).end("Not found");
    await sendFile(res, file, req.headers.range);
  });
}

/** Stands in for the personal site, whose rewrite sends /apps/musicmate/:path* to the demo's /:path*. */
export async function startSiteHost(demoUrl: string): Promise<Host> {
  return listen((req, res) => {
    const match = /^\/apps\/musicmate(?:\/(.*))?$/.exec(req.url!);
    if (!match) return void res.writeHead(404).end("Not found");
    const headers = req.headers.range ? { range: req.headers.range } : {};
    get(`${demoUrl}/${match[1] ?? ""}`, { headers }, (reply) => {
      res.writeHead(reply.statusCode!, reply.headers);
      reply.pipe(res);
    });
  });
}

const LONG = "A Very Long Name That Would Run Off A Narrow Phone Screen If Nothing Stopped It";
const NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7];
const links = { spotify: "https://open.spotify.com/x" };
const images = [{ url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E", height: 64, width: 64 }];
const artist = (n: number) => ({ id: `r${n}`, name: `Artist ${n}`, type: "artist", images, external_urls: links });

/** Track 0 has no preview. */
const track = (n: number) => ({
  id: `t${n}`,
  name: `${LONG} ${n}`,
  type: "track",
  album: { images, name: "Album" },
  artists: [artist(n)],
  preview_url: n === 0 ? null : `/api/preview.m4a?track=${n}`,
  external_urls: links,
  uri: `spotify:track:t${n}`,
});
const album = (n: number) => ({ id: `b${n}`, name: `${LONG} ${n}`, type: "album", artists: [artist(n)], images, external_urls: links });

/** Serves the real build, with the server's routes answered in its shapes by a stub that nobody has logged in to. */
export async function startRealHost(folder = buildFolder): Promise<Host & { calls: string[] }> {
  const calls: string[] = [];
  const host = await listen(async (req, res) => {
    const { pathname, search, searchParams } = new URL(req.url!, "http://host");
    const json = (body: unknown, status = 200) =>
      void res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));

    if (!pathname.startsWith("/api/")) {
      const file = await findFile(folder, pathname);
      return file ? sendFile(res, file, req.headers.range) : void res.writeHead(404).end("Not found");
    }
    calls.push(pathname + search);
    if (pathname === "/api/auth/status") return json({ authenticated: true, user: { id: 1, username: "someone" } });
    if (pathname === "/api/spotify/token") return json({ error: "Not authenticated with Spotify" }, 401);
    if (pathname === "/api/spotify/search") {
      const results = { tracks: NUMBERS.map(track), artists: NUMBERS.map(artist), albums: NUMBERS.map(album), playlists: [] };
      return json({ query: searchParams.get("q"), results });
    }
    if (pathname === "/api/spotify/login") return void res.writeHead(200, { "content-type": "text/html" }).end("Login page");
    if (pathname === "/api/preview.m4a") {
      return sendFile(res, path.join(root, "client/src/demo/audio/night-ferry.m4a"), req.headers.range);
    }
    const id = /^\/api\/spotify\/track\/t(\d)$/.exec(pathname)?.[1];
    // The server's lookup fails for an id that is not a track's, such as an album's.
    return id ? json(track(Number(id))) : json({ error: "Failed to get track" }, 500);
  });
  return { ...host, calls };
}
