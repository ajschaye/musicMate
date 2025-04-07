import SpotifyWebApi from 'spotify-web-api-node';
import { storage } from '../storage';
import { User, InsertUser } from '@shared/schema';

// Constants for Spotify API
const CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;

// Get the current host from the REPLIT_DOMAIN environment variable 
// For Replit, the correct format will be https://[replit-domain].replit.app/api/auth/spotify/callback
const REPLIT_APP_DOMAIN = process.env.REPLIT_DOMAINS ? 
                          process.env.REPLIT_DOMAINS.split(',')[0] : 
                          null;

let REDIRECT_URI: string;

if (REPLIT_APP_DOMAIN) {
  // We're in Replit - use .replit.app domain
  REDIRECT_URI = `https://${REPLIT_APP_DOMAIN}/api/auth/spotify/callback`;
} else {
  // We're in development - use localhost
  REDIRECT_URI = 'http://localhost:5000/api/auth/spotify/callback';
}

console.log(`Spotify Redirect URI: ${REDIRECT_URI}`);
console.log(`❗ IMPORTANT: Make sure you've added this exact URI to your Spotify app's Redirect URIs list in the Spotify Developer Dashboard`);

// Scopes for Spotify API permissions
const SCOPES = [
  'user-read-private',
  'user-read-email',
  'streaming',
  'user-library-read',
  'user-library-modify',
  'user-read-recently-played',
  'user-read-playback-state',
  'user-modify-playback-state',
  'playlist-read-private',
  'playlist-modify-private',
  'playlist-modify-public'
];

// Create Spotify API instance
export const spotifyApi = new SpotifyWebApi({
  clientId: CLIENT_ID,
  clientSecret: CLIENT_SECRET,
  redirectUri: REDIRECT_URI
});

// Generate a random string for state parameter
export function generateRandomString(length: number): string {
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let text = '';
  
  for (let i = 0; i < length; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  
  return text;
}

// Get auth URL for Spotify login
export function getAuthUrl(): string {
  const state = generateRandomString(16);
  
  const url = spotifyApi.createAuthorizeURL(SCOPES, state);
  console.log(`Generated Spotify Auth URL: ${url}`);
  return url;
}

// Handle callback from Spotify
export async function handleCallback(code: string): Promise<User> {
  // Exchange authorization code for access token
  const data = await spotifyApi.authorizationCodeGrant(code);
  
  // Set access token and refresh token
  const accessToken = data.body.access_token;
  const refreshToken = data.body.refresh_token;
  const expiresIn = data.body.expires_in; // in seconds
  
  spotifyApi.setAccessToken(accessToken);
  spotifyApi.setRefreshToken(refreshToken);
  
  // Get user profile info
  const me = await spotifyApi.getMe();
  
  // Calculate token expiration date
  const expirationDate = new Date();
  expirationDate.setSeconds(expirationDate.getSeconds() + expiresIn);
  
  // Check if user already exists
  const existingUser = await storage.getUserBySpotifyId(me.body.id);
  
  // Get profile image URL if available
  const profileImageUrl = me.body.images && me.body.images.length > 0 
    ? me.body.images[0].url 
    : null;
  
  if (existingUser) {
    // Update existing user with new tokens
    const updatedUser = await storage.updateUser(existingUser.id, {
      accessToken,
      refreshToken,
      tokenExpiresAt: expirationDate,
      // Update other profile information in case it has changed
      displayName: me.body.display_name || null,
      email: me.body.email || null,
      profileImageUrl
    });
    
    return updatedUser!;
  } else {
    // Create a new user
    const username = me.body.id; // Use Spotify ID as username
    
    const newUser: InsertUser = {
      username,
      spotifyId: me.body.id,
      displayName: me.body.display_name || null,
      email: me.body.email || null,
      accessToken,
      refreshToken,
      tokenExpiresAt: expirationDate,
      profileImageUrl
    };
    
    return await storage.createUser(newUser);
  }
}

// Refresh access token if needed
export async function refreshTokenIfNeeded(user: User): Promise<User> {
  if (!user.tokenExpiresAt || new Date(user.tokenExpiresAt) <= new Date()) {
    // Token has expired, refresh it
    spotifyApi.setRefreshToken(user.refreshToken!);
    
    try {
      const data = await spotifyApi.refreshAccessToken();
      const accessToken = data.body.access_token;
      
      // Calculate new expiration date
      const expirationDate = new Date();
      expirationDate.setSeconds(expirationDate.getSeconds() + data.body.expires_in);
      
      // Update user with new token and expiration
      const updatedUser = await storage.updateUser(user.id, {
        accessToken,
        tokenExpiresAt: expirationDate
      });
      
      return updatedUser!;
    } catch (error) {
      console.error('Failed to refresh token:', error);
      throw error;
    }
  }
  
  return user;
}

// Create a new SpotifyWebApi instance with user's credentials
export function createUserSpotifyApi(user: User): SpotifyWebApi {
  const userApi = new SpotifyWebApi({
    clientId: CLIENT_ID,
    clientSecret: CLIENT_SECRET,
    redirectUri: REDIRECT_URI,
    accessToken: user.accessToken || undefined,
    refreshToken: user.refreshToken || undefined
  });
  
  return userApi;
}