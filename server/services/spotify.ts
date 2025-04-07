import SpotifyWebApi from 'spotify-web-api-node';

// Constants for Spotify API
const CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const DEFAULT_USER = process.env.SPOTIFY_DEFAULT_USER || 'ajschaye';

// Create Spotify API instance with client credentials
export const spotifyApi = new SpotifyWebApi({
  clientId: CLIENT_ID,
  clientSecret: CLIENT_SECRET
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