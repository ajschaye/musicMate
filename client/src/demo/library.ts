import chromeSunrise from "./audio/chrome-sunrise.m4a?url";
import cornerTable from "./audio/corner-table.m4a?url";
import nightFerry from "./audio/night-ferry.m4a?url";
import porchLight from "./audio/porch-light.m4a?url";
import slowRainStudy from "./audio/slow-rain-study.m4a?url";
import stillEstuary from "./audio/still-estuary.m4a?url";

// Everything here is invented for the demo. The audio comes from scripts/make-demo-music.ts.

/** Draws a cover as an inline SVG, so the demo needs no image files. */
function cover(back: string, front: string, accent: string, shape: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${back}"/><g fill="${front}" stroke="${accent}" stroke-width="3">${shape}</g></svg>`;
  return [{ url: `data:image/svg+xml,${encodeURIComponent(svg)}`, width: 300, height: 300 }];
}

const rain = cover("#1f3a4d", "#f2c879", "#7fb0c4", '<circle cx="66" cy="34" r="16" stroke="none"/><path d="M10 60l8-18M30 80l8-18M52 88l8-18M74 80l8-18M14 92l8-18" fill="none"/>');
const road = cover("#2b1748", "#ff7a59", "#46d9d0", '<circle cx="50" cy="46" r="24" stroke="none"/><path d="M0 62h100M50 62L20 100M50 62L80 100M50 62v38M0 78h100" fill="none"/>');
const tide = cover("#e7dcc4", "#b5643c", "#2f5d62", '<path d="M50 14c14 14 14 30 0 44c-14-14-14-30 0-44z" stroke="none"/><path d="M0 70q12-8 25 0t25 0t25 0t25 0M0 84q12-8 25 0t25 0t25 0t25 0" fill="none"/>');

const noLink = { spotify: "" };
const artist = (id: string, name: string, images: typeof rain) => ({ id, name, type: "artist" as const, images, external_urls: noLink });
const quill = artist("marlow-quill", "Marlow Quill", rain);
const turnpike = artist("violet-turnpike", "Violet Turnpike", road);
const heron = artist("copper-heron", "Copper Heron", tide);

const album = (id: string, name: string, by: typeof quill) => ({ id, name, type: "album" as const, artists: [by], images: by.images, external_urls: noLink });
const windowSeat = album("window-seat", "Window Seat", quill);
const lastExit = album("last-exit-east", "Last Exit East", turnpike);
const lowTide = album("low-tide", "Low Tide", heron);

const track = (id: string, name: string, on: typeof windowSeat, tags: string, preview_url: string) =>
  ({ id, name, type: "track" as const, album: on, artists: on.artists, tags, preview_url, uri: "", external_urls: noLink });
export const tracks = [
  track("slow-rain-study", "Slow Rain Study", windowSeat, "lo-fi lofi chill calm relaxing study beats", slowRainStudy),
  track("night-ferry", "Night Ferry", lastExit, "synthwave synth electronic retro drive driving", nightFerry),
  track("porch-light", "Porch Light", lowTide, "acoustic guitar folk calm relaxing", porchLight),
  track("chrome-sunrise", "Chrome Sunrise", lastExit, "house dance electronic party workout happy", chromeSunrise),
  track("corner-table", "Corner Table", windowSeat, "jazz swing piano happy", cornerTable),
  track("still-estuary", "Still Estuary", lowTide, "ambient calm relaxing sleep meditation", stillEstuary),
];

const playlist = (id: string, name: string, images: typeof rain, trackIds: string[]) =>
  ({ id, name, type: "playlist" as const, owner: { display_name: "MusicMate demo" }, images, trackIds, external_urls: noLink });
export const playlists = [
  playlist("quiet-focus", "Quiet Focus", rain, ["slow-rain-study", "still-estuary", "porch-light"]),
  playlist("upbeat-mix", "Upbeat Mix", road, ["chrome-sunrise", "night-ferry", "corner-table"]),
  playlist("easy-evening", "Easy Evening", tide, ["corner-table", "porch-light", "slow-rain-study"]),
];
export const albums = [windowSeat, lastExit, lowTide];
export const artists = [quill, turnpike, heron];
