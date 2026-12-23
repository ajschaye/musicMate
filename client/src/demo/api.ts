import { albums, artists, playlists, tracks } from "./library";

// Words that say nothing about which music is wanted.
const FILLER = new Set("a album an any artist find for from i like listen me music my of play playlist please put on sample some something song songs the to track tracks want with by".split(" "));

// Letters and digits of any script count, so a name in Japanese or Cyrillic is still a word to match.
// Built from a string because the type check rejects the "u" flag in a literal without a newer target.
const SEPARATORS = new RegExp("[^\\p{L}\\p{N}]+", "u");
const words = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(SEPARATORS).filter(Boolean);

/** Finds tracks with every word of the query in their name, artist, album, playlists or tags. Only such words ("play music") means everything; no words at all ("???") means nothing. */
export function search(query: string) {
  // The page sends both "X" and "play X", and both must find the same songs.
  const asked = words(query.replace(/^(play|find)\s+/i, ""));
  const wanted = asked.filter((word) => !FILLER.has(word));
  const matches = (text: string) => {
    const found = words(text);
    return asked.length > 0 && wanted.every((word) => found.some((other) => other.startsWith(word)));
  };
  const listsOf = (id: string) => playlists.filter((list) => list.trackIds.includes(id));
  const hits = tracks.filter((t) => matches([t.name, t.artists[0].name, t.album.name, t.tags, ...listsOf(t.id).map((l) => l.name)].join(" ")));
  return {
    tracks: hits,
    artists: artists.filter((a) => hits.some((t) => t.artists[0].id === a.id)),
    albums: albums.filter((a) => hits.some((t) => t.album.id === a.id)),
    playlists: playlists.filter((l) => hits.some((t) => l.trackIds.includes(t.id))),
  };
}

/** Finds a track by id. An album or playlist id gives its first track, so Play works on every card. */
const findTrack = (id: string) =>
  tracks.find((t) => t.id === id) ??
  tracks.find((t) => t.album.id === id) ??
  tracks.find((t) => t.id === playlists.find((l) => l.id === id)?.trackIds[0]);

/** Answers the server's routes in the browser. */
export function demoResponse(url: string): Response {
  const { pathname, searchParams } = new URL(url, "http://demo");
  if (pathname === "/api/auth/status") return Response.json({ authenticated: false });
  if (pathname === "/api/spotify/token") return Response.json({ error: "Not authenticated with Spotify" }, { status: 401 });
  if (pathname === "/api/spotify/search") {
    const query = searchParams.get("q") ?? "";
    return Response.json({ query, results: search(query) });
  }
  const track = findTrack(pathname.replace("/api/spotify/track/", ""));
  return track ? Response.json(track) : Response.json({ error: "Not found" }, { status: 404 });
}
