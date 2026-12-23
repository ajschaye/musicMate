# MusicMate

A chat page for finding and playing music. Type "Play" and a song to start it, or "Find" and an artist, album or style to browse. MusicMate matches the words you type. It uses no AI model.

**[Try the demo](https://musicmate-livid.vercel.app/apps/musicmate)**. It needs no login.

This is an unofficial project. It is not affiliated with Spotify.

There are two versions of the same page:

| | Demo | Real |
|---|---|---|
| Music | Six original sample songs by invented artists | Spotify search, 30-second previews, and full songs with Spotify Premium |
| Needs | Nothing | A Spotify developer app |
| Runs as | A static site | An Express server |

Both need [Node.js](https://nodejs.org) 22.12 or later. Install the packages first:

```sh
npm install
```

## Run the demo

```sh
npm run dev:demo
```

Open the address it prints, usually <http://localhost:5173/apps/musicmate/>.

On Windows, run the demo commands in WSL. They set a variable with `NAME=value command`, which npm's default Windows shell (`cmd.exe`) does not support.

## Run the real version

**It does not start on macOS today.** The server listens with an option that macOS does not support (`reusePort` in `server/index.ts`), on port 5000, which macOS often uses itself. It starts on Linux.

1. Create an app in the [Spotify developer dashboard](https://developer.spotify.com/dashboard). Add your redirect address to it.
2. Set these in your shell. The app does not read a `.env` file.

   | Setting | What it is |
   |---|---|
   | `SPOTIFY_CLIENT_ID` | Your app's client ID |
   | `SPOTIFY_CLIENT_SECRET` | Your app's client secret |
   | `SPOTIFY_REDIRECT_URI` | `<your address>/api/auth/spotify/callback`. The default uses `http://localhost:5000` |
   | `SPOTIFY_DEFAULT_USER` | The user name that the server reports |
   | `SESSION_SECRET` | A long random string that signs the session cookie |

3. Run `npm run dev` and open <http://localhost:5000>.

To run the built version, run `npm run build` before `npm start`. Do this again after `npm run build:demo`, because both builds write to `dist/public`.

The repo has a starter database schema, but the app stores nothing in a database. You need `DATABASE_URL` only for `npm run db:push`.

## Tests

No test needs a Spotify account. The browser tests need Google Chrome, and each part tests the build made just before it.

```sh
npm run check
npm run build && npm run test:e2e -- --project=real
npm run build:demo && npm run test:e2e -- --project=demo
```

## Dependency check

In December 2026 the npm dependencies, including the development ones, were checked with `npm audit` and updated until it reported no known vulnerabilities. This was not a review of the app's code, and new advisories can appear later.

## The sample music

`scripts/make-demo-music.ts` computes all six songs from notes and waveforms, with no recordings or samples. `client/src/demo/library.ts` draws the covers. Both are part of this repo and share its MIT licence. The artists, albums and playlists are invented.

To make the audio files again, run `npm run demo:music`. It needs macOS, whose `afconvert` command encodes them.

## Deploy the demo

`vercel.json` holds the Vercel settings: it runs `npm run build:demo` and serves `dist/public`. The project needs no environment variables.

The demo works at the project's own address and at `/apps/musicmate`. To serve it from another site, add this rewrite there, with the project's production address:

```js
{ source: "/apps/musicmate/:path*", destination: "https://<project>.vercel.app/:path*" }
```

## How it works

- `client/src/pages/Home.tsx`: the page, which reads "play" and "find" and controls the player
- `client/src/lib/queryClient.ts`: sends each request to the server, or to the sample library in the demo
- `client/src/demo/`: the sample library, its audio and the rules that match a request to songs
- `server/routes.ts`: Spotify search, song details and login

## Licence

[MIT](LICENSE)
