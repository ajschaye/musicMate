import 'express-session';

declare module 'express-session' {
  interface SessionData {
    returnTo?: string;
    spotifyAccessToken?: string;
    spotifyRefreshToken?: string;
    spotifyTokenExpires?: number;
  }
}