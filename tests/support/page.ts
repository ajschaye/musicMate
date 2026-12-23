import { expect, type Page } from "@playwright/test";

export const SIZES = [
  { width: 1280, height: 800 },
  { width: 375, height: 667 },
];

/** Collects uncaught errors, console errors, failed requests and error replies. A test ends by expecting none. */
export function watch(page: Page, expected: RegExp[] = []) {
  const problems: string[] = [];
  const add = (text: string) => void (expected.some((e) => e.test(text)) || problems.push(text));
  page.on("pageerror", (error) => add(`page error: ${error}`));
  page.on("console", (message) => message.type() === "error" && add(`console: ${message.text()} ${message.location().url}`));
  page.on("requestfailed", (request) => add(`failed: ${request.url()} ${request.failure()?.errorText}`));
  page.on("response", (response) => response.status() >= 400 && add(`${response.status()}: ${response.url()}`));
  return problems;
}

export const messageBox = (page: Page) => page.getByPlaceholder(/^Type a message/);

export async function say(page: Page, text: string) {
  await messageBox(page).fill(text);
  await messageBox(page).press("Enter");
}

const audio = (page: Page) =>
  page.evaluate(() => {
    const all = Array.from(document.querySelectorAll("audio"));
    return all.map((a) => ({ paused: a.paused, error: a.error?.message ?? null, time: a.currentTime, file: a.currentSrc }));
  });

/** Sound is proved by the audio element's own clock moving, never by the player's icon. */
export async function expectPlaying(page: Page, file: string) {
  await expect
    .poll(async () => {
      const [first, ...others] = await audio(page);
      return others.length === 0 && !!first && !first.paused && !first.error && first.time > 0 && first.file.includes(file);
    }, { message: `${file} plays`, timeout: 15_000 })
    .toBe(true);
  const before = (await audio(page))[0].time;
  await expect.poll(async () => (await audio(page))[0].time, { message: `${file} moves on` }).toBeGreaterThan(before + 0.1);
}

export async function expectSilent(page: Page) {
  expect((await audio(page)).filter((a) => !a.paused)).toEqual([]);
}

/** The song cards, whose first button is Play. */
export const songCard = (page: Page, name: string | RegExp) =>
  page.locator("div.h-20", { has: page.getByRole("heading", { level: 4, name }) });
export const playSong = (page: Page, name: string | RegExp) => songCard(page, name).getByRole("button").first().click();

export const tab = (page: Page, name: string) => page.getByText(new RegExp(`^${name} \\(\\d+\\)$`)).click();

/** The player's round Play and Pause button. Its icon says which one it is. */
export const toggle = (page: Page) => page.locator("audio + div button.rounded-full");
export const expectToggle = (page: Page, icon: "play" | "pause") =>
  expect(toggle(page).locator(`svg.lucide-${icon}`)).toBeVisible();
