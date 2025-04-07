import SpotifyWebApi from 'spotify-web-api-node';

// Constants for Spotify API
const CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const DEFAULT_USER = process.env.SPOTIFY_DEFAULT_USER || 'ajschaye';
const REDIRECT_URI = process.env.SPOTIFY_REDIRECT_URI || 'http://localhost:5000/api/auth/spotify/callback';

// Adjust for domain in production
console.log("Using Spotify redirect URI:", REDIRECT_URI);

// Scopes for Spotify API access
export const SPOTIFY_SCOPES = [
  'user-read-private',
  'user-read-email',
  'streaming',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing'
];

// Create Spotify API instance with client credentials
export const spotifyApi = new SpotifyWebApi({
  clientId: CLIENT_ID,
  clientSecret: CLIENT_SECRET,
  redirectUri: REDIRECT_URI
});

let accessTokenExpirationTime: Date | null = null;

// Initialize Spotify API with client credentials
export async function initializeSpotifyApi(): Promise<void> {
  try {
    // Get access token if it doesn't exist or has expired
    if (!accessTokenExpirationTime || accessTokenExpirationTime <= new Date()) {
      console.log('Getting new client credentials access token...');
      const data = await spotifyApi.clientCredentialsGrant();
      const accessToken = data.body.access_token;
      const expiresIn = data.body.expires_in; // in seconds

      // Set the access token
      spotifyApi.setAccessToken(accessToken);
      
      // Calculate expiration time
      accessTokenExpirationTime = new Date();
      accessTokenExpirationTime.setSeconds(accessTokenExpirationTime.getSeconds() + expiresIn - 60); // Refresh 1 minute before expiration
      
      console.log(`Successfully retrieved access token. Expires in ${expiresIn} seconds.`);
      console.log(`Using default Spotify user: ${DEFAULT_USER}`);
    }
  } catch (error) {
    console.error('Error getting Spotify access token:', error);
    throw error;
  }
}

// Get the Spotify API client
export function getSpotifyApi(): SpotifyWebApi {
  return spotifyApi;
}

// Generate a state value for OAuth security
export function generateRandomString(length: number): string {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

  for (let i = 0; i < length; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}

// Get authorization URL for Spotify OAuth
export function getAuthorizationUrl(): string {
  const state = generateRandomString(16);
  return spotifyApi.createAuthorizeURL(SPOTIFY_SCOPES, state);
}

// Exchange authorization code for access token and refresh token
export async function exchangeCodeForToken(code: string): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}> {
  try {
    const data = await spotifyApi.authorizationCodeGrant(code);
    return {
      accessToken: data.body.access_token,
      refreshToken: data.body.refresh_token,
      expiresIn: data.body.expires_in
    };
  } catch (error) {
    console.error('Error exchanging code for token:', error);
    throw error;
  }
}

// Refresh access token using refresh token
export async function refreshAccessToken(refreshToken: string): Promise<{
  accessToken: string;
  expiresIn: number;
}> {
  try {
    spotifyApi.setRefreshToken(refreshToken);
    const data = await spotifyApi.refreshAccessToken();
    return {
      accessToken: data.body.access_token,
      expiresIn: data.body.expires_in
    };
  } catch (error) {
    console.error('Error refreshing access token:', error);
    throw error;
  }
}