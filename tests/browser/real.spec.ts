import { readdirSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { buildFolder, startRealHost } from "../support/hosts";
import { expectPlaying, messageBox, playSong, say, SIZES, songCard, tab, watch } from "../support/page";

// Nobody is logged in, so the server answers the token request with a 401, which the browser logs.
const LOGGED_OUT = /\/api\/spotify\/token/;

let host: Awaited<ReturnType<typeof startRealHost>>;

test.beforeAll(() => {
  const files = readdirSync(path.join(buildFolder, "assets"));
  expect(files.filter((name) => name.endsWith(".m4a")), "dist/public holds the real build: run `npm run build` first").toEqual([]);
});
test.beforeEach(async ({ page }) => {
  host = await startRealHost();
  await page.route("https://replit.com/**", (route) => route.fulfill({ contentType: "text/javascript", body: "" }));
});
test.afterEach(() => host.close());

const search = async (page: Page, request: string) => {
  await say(page, request);
  await expect(page.getByRole("heading", { name: `Here's what I found for "${request}"` })).toBeVisible();
};

test("uses the server and shows nothing from the demo", async ({ page }) => {
  const problems = watch(page, [LOGGED_OUT]);
  const statusCalls = () => host.calls.filter((call) => call === "/api/auth/status").length;
  await page.clock.install();
  await page.goto(host.url);
  await expect.poll(statusCalls).toBe(1);
  await page.clock.fastForward("05:01");
  await expect.poll(statusCalls).toBe(2);

  await expect(page.getByText('Try typing something like "Play Taylor Swift" to get started!')).toBeVisible();
  await expect(messageBox(page)).toHaveAttribute("placeholder", "Type a message or try 'Play Taylor Swift'");
  await expect(page.getByText(/^Demo with/)).toHaveCount(0);
  await expect(page.getByText("Sample songs")).toHaveCount(0);
  await expect(page.locator("h4")).toHaveCount(0);

  await search(page, "find stuff");
  await playSong(page, / 1$/);
  await expectPlaying(page, "/api/preview.m4a?track=1");
  await say(page, "play stuff");
  // "play" starts the first result, which has no preview here.
  await expect(page.getByText("(No preview available)")).toBeVisible();

  for (const call of ["/api/spotify/token", "/api/spotify/search?q=find%20stuff", "/api/spotify/search?q=stuff", "/api/spotify/track/t1", "/api/spotify/track/t0"]) {
    expect(host.calls).toContain(call);
  }
  expect(problems).toEqual([]);
});

test("a song with no preview offers the login, and the chat survives it", async ({ page }) => {
  await page.goto(host.url);
  await search(page, "find stuff");
  await playSong(page, / 0$/);
  await expect(page.getByText("No preview available", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open in Spotify" })).toBeVisible();

  await page.getByRole("button", { name: "Log in with Spotify" }).last().click();
  await expect(page.getByText("Login page")).toBeVisible();
  expect(host.calls).toContain("/api/spotify/login?returnTo=%2F");

  await page.goto(host.url);
  await expect(page.locator(".prose").getByText("find stuff", { exact: true })).toBeVisible();
});

for (const viewport of SIZES) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test("the last cards can be reached and clicked while a song plays", async ({ page }) => {
      await page.goto(host.url);
      await search(page, "find stuff");
      await playSong(page, / 1$/);
      await expectPlaying(page, "track=1");
      for (const card of await songCard(page, /./).all()) {
        const box = (await card.boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      }
      await playSong(page, / 5$/);
      await expectPlaying(page, "track=5");

      await tab(page, "Albums");
      await page.getByRole("button", { name: "Play" }).last().click();
      await expect.poll(() => host.calls).toContain("/api/spotify/track/b7");
    });
  });
}
