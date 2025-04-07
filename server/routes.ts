import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { getAuthUrl, handleCallback, createUserSpotifyApi, refreshTokenIfNeeded } from "./services/spotify";
import { spotifyAuthSchema } from "@shared/schema";
import { z } from "zod";
import SpotifyWebApi from "spotify-web-api-node";
import session from "express-session";

// Extend the express-session type to include our custom property
declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

// Middleware to check if user is authenticated
const isAuthenticated = (req: Request, res: Response, next: NextFunction) => {
  if (req.session.userId) {
    next();
  } else {
    res.status(401).json({ error: "Unauthorized" });
  }
};

// Helper function to handle API errors
const handleApiError = (err: any, res: Response) => {
  console.error("API Error:", err);
  const status = err.status || 500;
  const message = err.message || "Internal Server Error";
  res.status(status).json({ error: message });
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Configure session middleware
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "spotify-chat-secret",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      },
    })
  );

  // Test endpoint to check Spotify API credentials
  app.get("/api/auth/test", (req, res) => {
    console.log('Testing Spotify auth configuration');
    try {
      // Get the current Replit domain from environment variables
      const replitDomain = process.env.REPLIT_DOMAINS ? 
                           process.env.REPLIT_DOMAINS.split(',')[0] : 
                           null;
      
      // Determine the redirect URI based on environment
      let redirectUri: string;
      if (replitDomain) {
        // We're in Replit - use the .replit.app domain
        redirectUri = `https://${replitDomain}/api/auth/spotify/callback`;
      } else {
        // We're in development - use localhost
        redirectUri = 'http://localhost:5000/api/auth/spotify/callback';
      }
      
      res.json({
        client_id_exists: !!process.env.SPOTIFY_CLIENT_ID,
        client_secret_exists: !!process.env.SPOTIFY_CLIENT_SECRET,
        redirect_uri: redirectUri,
        replit_domain: replitDomain || 'not set (local development)'
      });
    } catch (error) {
      console.error('Error testing Spotify auth:', error);
      res.status(500).json({ error: 'Test failed' });
    }
  });
  
  // Spotify auth routes
  app.get("/api/auth/spotify", (req, res) => {
    console.log('Spotify auth route hit');
    try {
      const authUrl = getAuthUrl();
      console.log('Redirecting to Spotify auth URL...');
      res.redirect(authUrl);
    } catch (error) {
      console.error('Error generating auth URL:', error);
      res.status(500).json({ error: 'Failed to generate authentication URL' });
    }
  });

  app.get("/api/auth/spotify/callback", async (req, res) => {
    console.log('Spotify callback route hit with query:', req.query);
    try {
      // Validate query parameters
      console.log('Validating query parameters...');
      const { code, state } = spotifyAuthSchema.parse(req.query);
      console.log('Validation successful, code present:', !!code);
      
      // Handle the callback and get user data
      console.log('Processing Spotify callback with code');
      const user = await handleCallback(code);
      console.log('User authenticated:', user.id);
      
      // Store user ID in session
      req.session.userId = user.id;
      console.log('User ID set in session:', user.id);
      
      // Redirect to the frontend
      console.log('Redirecting to home page');
      res.redirect("/");
    } catch (error) {
      console.error('Spotify callback error:', error);
      if (error instanceof z.ZodError) {
        console.error('Validation error:', error.errors);
        return res.status(400).json({ error: "Invalid request parameters", details: error.errors });
      }
      handleApiError(error, res);
    }
  });

  // User auth status endpoint
  app.get("/api/auth/status", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.json({ authenticated: false });
      }
      
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        req.session.destroy(() => {});
        return res.json({ authenticated: false });
      }
      
      // Don't send sensitive information to the client
      const { accessToken, refreshToken, password, ...safeUser } = user as any;
      
      res.json({
        authenticated: true,
        user: safeUser
      });
    } catch (error) {
      handleApiError(error, res);
    }
  });

  // Logout endpoint
  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return handleApiError(err, res);
      }
      res.json({ success: true });
    });
  });

  // Search Spotify API
  app.get("/api/spotify/search", isAuthenticated, async (req, res) => {
    try {
      const query = req.query.q as string;
      const types = (req.query.types as string || "track,artist,album,playlist").split(",");

      if (!query) {
        return res.status(400).json({ error: "Search query is required" });
      }

      // Get the user
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      // Refresh token if needed
      const refreshedUser = await refreshTokenIfNeeded(user);
      
      // Create Spotify API instance for the user
      const spotifyApi = createUserSpotifyApi(refreshedUser);
      
      // Convert types to valid Spotify search types
      const spotifyTypes = types.filter(type => 
        ['album', 'artist', 'playlist', 'track'].includes(type)
      ) as any[]; // Type casting to any to bypass type checking
      
      // Perform search
      console.log(`Searching Spotify for: "${query}" [types: ${spotifyTypes.join(", ")}]`);
      const searchResponse = await spotifyApi.search(query, spotifyTypes);
      
      // Structure response
      const response = {
        query,
        results: {
          tracks: searchResponse?.body?.tracks?.items || [],
          artists: searchResponse?.body?.artists?.items || [],
          albums: searchResponse?.body?.albums?.items || [],
          playlists: searchResponse?.body?.playlists?.items || []
        }
      };
      
      res.json(response);
    } catch (error) {
      console.error("Spotify search error:", error);
      handleApiError(error, res);
    }
  });

  // Get Spotify user profile
  app.get("/api/spotify/profile", isAuthenticated, async (req, res) => {
    try {
      // Get the user
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      // Refresh token if needed
      const refreshedUser = await refreshTokenIfNeeded(user);
      
      // Create Spotify API instance for the user
      const spotifyApi = createUserSpotifyApi(refreshedUser);
      
      // Get user profile from Spotify
      const profile = await spotifyApi.getMe();
      
      res.json(profile.body);
    } catch (error) {
      console.error("Spotify profile error:", error);
      handleApiError(error, res);
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
