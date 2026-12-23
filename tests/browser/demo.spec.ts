import { readdirSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { buildFolder, startDemoHost, startSiteHost, type Host } from "../support/hosts";
import { expectPlaying, expectSilent, expectToggle, messageBox, playSong, say, SIZES, songCard, tab, toggle, watch } from "../support/page";

const NOTE = "Demo with original sample music and invented artists. Not affiliated with Spotify.";
const fileOf = (song: string) => `/${song.toLowerCase().replace(/ /g, "-")}-`;

/** Lengths in seconds. */
const SONGS: Record<string, { artist: string; length: number }> = {
  "Slow Rain Study": { artist: "Marlow Quill", length: 26.8 },
  "Corner Table": { artist: "Marlow Quill", length: 23.3 },
  "Night Ferry": { artist: "Violet Turnpike", length: 26.9 },
  "Chrome Sunrise": { artist: "Violet Turnpike", length: 25.1 },
  "Porch Light": { artist: "Copper Heron", length: 27.6 },
  "Still Estuary": { artist: "Copper Heron", length: 29.5 },
};
/** The song that Play starts on each album and playlist card. */
const FIRST_SONG = {
  Albums: { "Window Seat": "Slow Rain Study", "Last Exit East": "Night Ferry", "Low Tide": "Porch Light" },
  Playlists: { "Quiet Focus": "Slow Rain Study", "Upbeat Mix": "Chrome Sunrise", "Easy Evening": "Corner Table" },
};

let demo: Host;
let site: Host;

test.beforeAll(async () => {
  const songs = readdirSync(path.join(buildFolder, "assets")).filter((name) => name.endsWith(".m4a"));
  expect(songs, "dist/public holds the demo build: run `npm run build:demo` first").toHaveLength(6);
  demo = await startDemoHost();
  site = await startSiteHost(demo.url);
});
test.afterAll(async () => {
  await site?.close();
  await demo?.close();
});

const player = (page: Page) => page.locator("audio + div");

async function expectSong(page: Page, song: string) {
  await expectPlaying(page, fileOf(song));
  await expect(player(page).getByText(song, { exact: true })).toBeVisible();
  await expect(player(page).getByText(SONGS[song].artist, { exact: true })).toBeVisible();
}

async function expectOpeningState(page: Page) {
  await expect(page.getByRole("heading", { name: "Sample songs" })).toBeVisible();
  await expect(page.locator("h4")).toHaveCount(6);
  await expect(page.locator(".prose")).toHaveCount(1);
  await expect(page.locator("audio")).toHaveCount(0);
}

/** Sends a request, waits for its answer, and gives the songs listed. */
async function ask(page: Page, request: string) {
  await say(page, request);
  const found = page.getByRole("heading", { name: `Here's what I found for "${request}"` });
  await expect(found.or(page.getByText(`No results found for "${request}"`))).toBeVisible();
  return page.locator("h4").allTextContents();
}

for (const [host, address] of [
  ["demo", "/"],
  ["demo", "/apps/musicmate"],
  ["demo", "/apps/musicmate/"],
  ["site", "/apps/musicmate"],
  ["site", "/apps/musicmate/"],
]) {
  test(`plays at ${address} on the ${host}'s address, using only the demo's own files`, async ({ page, request }) => {
    const origin = (host === "demo" ? demo : site).url;
    const problems = watch(page);
    const requests: string[] = [];
    page.on("request", (r) => r.url().startsWith("data:") || requests.push(`${r.method()} ${r.url()}`));

    await page.goto(origin + address);
    await say(page, "Play Night Ferry");
    await expectSong(page, "Night Ferry");

    expect(requests.filter((r) => !r.startsWith(`GET ${origin}/`) || r.includes("/api/"))).toEqual([]);
    expect(problems).toEqual([]);

    const song = await page.locator("audio").evaluate((a: HTMLAudioElement) => a.currentSrc);
    const part = await request.get(song, { headers: { range: "bytes=0-9" } });
    expect([part.status(), part.headers()["content-type"], (await part.body()).length]).toEqual([206, "audio/mp4", 10]);
  });
}

test("an unknown address is a 404", async ({ request }) => {
  for (const address of [`${demo.url}/nope`, `${demo.url}/apps/musicmate/nope`, `${site.url}/apps/musicmate/nope`]) {
    expect((await request.get(address)).status(), address).toBe(404);
  }
});

// The real version asks the server for the login state every 5 minutes. real.spec.ts shows that this step makes it ask.
test("asks no server for anything while it stays open", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (r) => r.url().includes("/api/") && asked.push(r.url()));
  await page.clock.install();
  await page.goto(demo.url);
  await expectOpeningState(page);
  await page.clock.fastForward("05:01");
  await page.clock.runFor(1000);
  expect(asked).toEqual([]);
});

for (const viewport of SIZES) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test("a first visit plays a song with one click", async ({ page }) => {
      const problems = watch(page);
      await page.goto(demo.url);
      const song = "Slow Rain Study";
      for (const visit of ["first visit", "after a reload"]) {
        await expectOpeningState(page);
        const button = (await songCard(page, song).getByRole("button").first().boundingBox())!;
        const bar = (await messageBox(page).locator("xpath=ancestor::div[contains(@class,'border-t')]").boundingBox())!;
        expect(button.y, visit).toBeGreaterThan(0);
        expect(button.y + button.height, visit).toBeLessThanOrEqual(bar.y);
        expect(button.x + button.width).toBeLessThanOrEqual(viewport.width);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
        await playSong(page, song);
        await expectSong(page, song);
        await page.reload();
      }
      await expectOpeningState(page);
      expect(problems).toEqual([]);
    });

    test("every card works while a song plays", async ({ page }) => {
      const problems = watch(page);
      await page.goto(demo.url);
      for (const song of await page.locator("h4").first().waitFor().then(() => page.locator("h4").allTextContents())) {
        await playSong(page, song);
        await expectSong(page, song);
      }
      for (const [name, cards] of Object.entries(FIRST_SONG)) {
        await tab(page, name);
        await expect(page.locator("h4")).toHaveText(Object.keys(cards));
        for (const [card, song] of Object.entries(cards)) {
          await page.locator("h4", { hasText: card }).locator("..").getByRole("button", { name: "Play" }).click();
          await expectSong(page, song);
        }
      }
      await tab(page, "Artists");
      await expect(page.locator("h4")).toHaveCount(3);
      await page.getByRole("button", { name: "View" }).last().click();
      await expect(page.getByText("Not on Spotify", { exact: true })).toBeVisible();
      expect(problems).toEqual([]);
    });
  });
}

test("a session in the chat", async ({ page }) => {
  const problems = watch(page);
  await page.goto(demo.url);
  await say(page, "Play Night Ferry");
  await expectSong(page, "Night Ferry");
  await say(page, "Play Corner Table by Marlow Quill");
  await expectSong(page, "Corner Table");

  await toggle(page).click();
  await expectSilent(page);
  const paused = await page.locator("audio").evaluate((a: HTMLAudioElement) => a.currentTime);
  expect(await ask(page, "Find jazz")).toEqual(["Corner Table"]);
  await expectSilent(page);
  expect(await page.locator("audio").evaluate((a: HTMLAudioElement) => a.currentTime)).toBe(paused);
  for (const request of ["Play Night Ferry", "Play Corner Table by Marlow Quill", "Find jazz"]) {
    await expect(page.locator(".prose").getByText(request, { exact: true })).toHaveCount(1);
  }

  await toggle(page).click();
  await expectSong(page, "Corner Table");
  await page.locator("audio").evaluate((a: HTMLAudioElement) => void (a.currentTime = a.duration - 0.3));
  await expectToggle(page, "play");
  await expectSilent(page);
  await toggle(page).click();
  await expectSong(page, "Corner Table");

  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.locator("audio")).toHaveCount(0);

  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expectOpeningState(page);
  expect(problems).toEqual([]);
});

test("a request finds the same songs with and without the word play", async ({ page }) => {
  await page.goto(demo.url);
  for (const [request, songs] of Object.entries({
    "Night Ferry": ["Night Ferry"],
    "violet turnpike": ["Night Ferry", "Chrome Sunrise"],
    "Low Tide": ["Porch Light", "Still Estuary"],
    "the Quiet Focus playlist": ["Slow Rain Study", "Porch Light", "Still Estuary"],
    "something calm": ["Slow Rain Study", "Porch Light", "Still Estuary"],
    "CORNER, table!!": ["Corner Table"],
    music: Object.keys(SONGS),
  })) {
    expect((await ask(page, request)).sort(), request).toEqual([...songs].sort());
    expect((await ask(page, `play ${request}`)).sort(), `play ${request}`).toEqual([...songs].sort());
  }
  expect(await ask(page, "Play Níght Férry")).toEqual(["Night Ferry"]);
  await expectSong(page, "Night Ferry");
});

test("a request that matches nothing starts nothing and names three that work", async ({ page }) => {
  await page.goto(demo.url);
  for (const request of ["Play Night Moves", "play ???", "Play the song 宇多田ヒカル", "Play music by Кино", "Play Taylor Swift"]) {
    expect(await ask(page, request)).toEqual([]);
    await expect(page.getByText(`Sorry, I couldn't find any results for "${request}"`)).toBeVisible();
    await expect(page.locator("audio")).toHaveCount(0);
  }
  const answer = (await page.getByText('results for "Play Taylor Swift"').textContent())!;
  const suggestions = Array.from(answer.split("Try ")[1].matchAll(/"([^"]+)"/g)).map(([, text]) => text);
  expect(suggestions).toHaveLength(3);
  for (const suggestion of suggestions) {
    const songs = await ask(page, suggestion);
    expect(songs, suggestion).not.toEqual([]);
    if (suggestion.startsWith("Play")) await expectSong(page, songs[0]);
  }
});

test("each Spotify control explains itself and leads nowhere", async ({ page, context }) => {
  const problems = watch(page);
  await page.goto(demo.url);
  await expect(page.getByText(NOTE)).toBeVisible();
  await expect(page.getByRole("heading", { name: "MusicMate for Spotify" })).toBeVisible();
  await expect(page.getByText('Pick a song below, or type "Play Night Ferry"')).toBeVisible();
  await expect(messageBox(page)).toHaveAttribute("placeholder", "Type a message or try 'Play Night Ferry'");
  await expect(page.getByTitle("Voice search")).toBeDisabled();

  await playSong(page, "Night Ferry");
  await expectSong(page, "Night Ferry");
  await expect(player(page).getByRole("button").and(page.locator(":disabled"))).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Open in Spotify" })).toHaveCount(0);

  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  const expectNotice = async (title: string) => {
    const notice = page.getByText(title, { exact: true });
    await expect(notice).toBeVisible();
    await expect(notice).toBeHidden({ timeout: 10_000 });
  };

  await page.getByRole("button", { name: "Log in with Spotify" }).click();
  await expectNotice("No login needed");
  expect(await page.evaluate(() => localStorage.getItem("spotify_auth_in_progress"))).toBeNull();

  await songCard(page, "Night Ferry").getByRole("button").last().click();
  await expectNotice("Not on Spotify");
  for (const [name, card] of [["Albums", "Low Tide"], ["Playlists", "Easy Evening"], ["Artists", "Copper Heron"]]) {
    await tab(page, name);
    await page.locator("h4", { hasText: card }).locator("..").getByRole("button").last().click();
    await expectNotice("Not on Spotify");
  }

  // The notice sat over the player, so its buttons must work once it has gone.
  if (await page.locator("audio").evaluate((a: HTMLAudioElement) => a.paused)) await toggle(page).click();
  await toggle(page).click();
  await expectSilent(page);

  expect(requests.filter((url) => !url.startsWith("data:") && !url.endsWith(".m4a"))).toEqual([]);
  expect(context.pages()).toHaveLength(1);
  expect(problems).toEqual([]);
});

// An iPhone can refuse the first play().
test("when the browser blocks the first play, one tap starts the song", async ({ page }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    let calls = 0;
    HTMLMediaElement.prototype.play = function () {
      return calls++ ? play.call(this) : Promise.reject(new DOMException("blocked", "NotAllowedError"));
    };
  });
  await page.goto(demo.url);
  await playSong(page, "Night Ferry");
  await expectToggle(page, "play");
  await expectSilent(page);
  await toggle(page).click();
  await expectSong(page, "Night Ferry");
  await expectToggle(page, "pause");
});

test("choosing another song while the first still loads leaves the player's button right", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/slow-rain-study/, async (route) => {
    await held;
    await route.abort().catch(() => {});
  });
  await page.goto(demo.url);
  await playSong(page, "Slow Rain Study");
  await expect(player(page).getByText("Slow Rain Study")).toBeVisible();
  await playSong(page, "Night Ferry");
  await expectSong(page, "Night Ferry");
  await expectToggle(page, "pause");
  await toggle(page).click();
  await expectSilent(page);
  release();
});

test("the six songs hold music at a sensible level", async ({ page }) => {
  await page.goto(demo.url);
  const files = readdirSync(path.join(buildFolder, "assets")).filter((name) => name.endsWith(".m4a"));
  for (const [song, { length }] of Object.entries(SONGS)) {
    const file = files.find((name) => `/${name}`.startsWith(fileOf(song)))!;
    const sound = await page.evaluate(async (address) => {
      const data = await (await fetch(address)).arrayBuffer();
      const decoded = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(data);
      let peak = 0;
      let sum = 0;
      for (let c = 0; c < decoded.numberOfChannels; c++) {
        for (const x of Array.from(decoded.getChannelData(c))) {
          peak = Math.max(peak, Math.abs(x));
          sum += x * x;
        }
      }
      return { length: decoded.duration, peak, rms: Math.sqrt(sum / decoded.length / decoded.numberOfChannels) };
    }, `${demo.url}/apps/musicmate/assets/${file}`);
    expect(Math.abs(sound.length - length), `${song} lasts ${sound.length} s`).toBeLessThan(0.5);
    expect(sound.peak, `${song} peak`).toBeLessThan(1);
    expect(sound.rms, `${song} level`).toBeGreaterThan(0.1);
    expect(sound.rms, `${song} level`).toBeLessThan(0.25);
  }
});

for (const width of [320, 375]) {
  test(`at ${width} wide, the page fits the screen even in a wide font`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await page.goto(demo.url);
    // Phones and Linux use wider fonts than a Mac, so the test must not depend on the machine's own font.
    await page.addStyleTag({ content: "* { font-family: Verdana, 'DejaVu Sans', sans-serif !important; }" });
    await expect(page.getByRole("button", { name: "Log in with Spotify" })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
