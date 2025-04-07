import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { 
  initializeSpotifyApi, 
  getSpotifyApi, 
  getAuthorizationUrl, 
  exchangeCodeForToken, 
  refreshAccessToken 
} from "./services/spotify";
import session from "express-session";

// Helper function to handle API errors
const handleApiError = (err: any, res: Response) => {
  console.error("API Error:", err);
  const status = err.status || 500;
  const message = err.message || "Internal Server Error";
  res.status(status).json({ error: message });
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Configure session middleware for maintaining state (though not for authentication)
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

  // Initialize Spotify API with client credentials on server start
  try {
    await initializeSpotifyApi();
    console.log("Spotify API initialized successfully");
  } catch (error) {
    console.error("Failed to initialize Spotify API:", error);
  }

  // Mock auth status endpoint (always returns authenticated)
  app.get("/api/auth/status", async (req, res) => {
    try {
      // Create a mock user with default values
      const mockUser = {
        id: 1,
        username: process.env.SPOTIFY_DEFAULT_USER || 'ajschaye',
        displayName: 'Spotify User',
        createdAt: new Date(),
      };
      
      res.json({
        authenticated: true,
        user: mockUser
      });
    } catch (error) {
      handleApiError(error, res);
    }
  });

  // Search Spotify API (no auth required)
  app.get("/api/spotify/search", async (req, res) => {
    try {
      const query = req.query.q as string;
      const types = (req.query.types as string || "track,artist,album,playlist").split(",");

      if (!query) {
        return res.status(400).json({ error: "Search query is required" });
      }

      // Ensure Spotify API is initialized
      await initializeSpotifyApi();
      const spotifyApi = getSpotifyApi();
      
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
  
  // Get Track Details (including preview URL)
  app.get("/api/spotify/track/:id", async (req, res) => {
    try {
      const trackId = req.params.id;
      
      if (!trackId) {
        return res.status(400).json({ error: "Track ID is required" });
      }
      
      // Ensure Spotify API is initialized
      await initializeSpotifyApi();
      const spotifyApi = getSpotifyApi();
      
      // Get track details
      console.log(`Getting details for Spotify track: ${trackId}`);
      const trackResponse = await spotifyApi.getTrack(trackId);
      
      if (!trackResponse?.body) {
        return res.status(404).json({ error: "Track not found" });
      }
      
      console.log(`Track details retrieved. Preview URL: ${trackResponse.body.preview_url}`);
      res.json(trackResponse.body);
    } catch (error) {
      console.error("Spotify track details error:", error);
      handleApiError(error, res);
    }
  });

  // Route to redirect to Spotify OAuth login
  app.get("/api/spotify/login", (req, res) => {
    try {
      // Store the current page in the session so we can redirect back after login
      req.session.returnTo = req.query.returnTo as string || '/';
      
      // Get the authorization URL
      const authorizeURL = getAuthorizationUrl();
      
      console.log(`Redirecting to Spotify authorization: ${authorizeURL}`);
      res.redirect(authorizeURL);
    } catch (error) {
      console.error("Error redirecting to Spotify:", error);
      handleApiError(error, res);
    }
  });

  // Callback route for Spotify OAuth
  app.get("/api/spotify/callback", async (req, res) => {
    try {
      const code = req.query.code as string;
      const error = req.query.error as string;
      
      if (error) {
        console.error(`Spotify authorization error: ${error}`);
        return res.redirect(`/?error=${encodeURIComponent(error)}`);
      }
      
      if (!code) {
        return res.status(400).json({ error: "Authorization code is required" });
      }
      
      // Exchange the code for an access token
      console.log("Exchanging authorization code for access token");
      const { accessToken, refreshToken, expiresIn } = await exchangeCodeForToken(code);
      
      // Store tokens in session
      req.session.spotifyAccessToken = accessToken;
      req.session.spotifyRefreshToken = refreshToken;
      req.session.spotifyTokenExpires = Date.now() + expiresIn * 1000;
      
      console.log("Successfully authenticated with Spotify");
      
      // Redirect back to the original page
      const returnTo = req.session.returnTo || '/';
      delete req.session.returnTo;
      
      res.redirect(returnTo);
    } catch (error) {
      console.error("Error in Spotify callback:", error);
      res.redirect(`/?error=${encodeURIComponent("Failed to authenticate with Spotify")}`);
    }
  });
  
  // Handle alternative callback route for compatibility
  app.get("/api/auth/spotify/callback", async (req, res) => {
    try {
      console.log("Received callback on /api/auth/spotify/callback, forwarding to /api/spotify/callback");
      // Forward to the correct callback handler
      const code = req.query.code as string;
      const error = req.query.error as string;
      
      if (error) {
        console.error(`Spotify authorization error: ${error}`);
        return res.redirect(`/?error=${encodeURIComponent(error)}`);
      }
      
      if (!code) {
        return res.status(400).json({ error: "Authorization code is required" });
      }
      
      // Exchange the code for an access token
      console.log("Exchanging authorization code for access token");
      const { accessToken, refreshToken, expiresIn } = await exchangeCodeForToken(code);
      
      // Store tokens in session
      req.session.spotifyAccessToken = accessToken;
      req.session.spotifyRefreshToken = refreshToken;
      req.session.spotifyTokenExpires = Date.now() + expiresIn * 1000;
      
      console.log("Successfully authenticated with Spotify");
      
      // Redirect back to the original page
      const returnTo = req.session.returnTo || '/';
      delete req.session.returnTo;
      
      res.redirect(returnTo);
    } catch (error) {
      console.error("Error in Spotify callback:", error);
      res.redirect(`/?error=${encodeURIComponent("Failed to authenticate with Spotify")}`);
    }
  });

  // Get the current user's Spotify access token
  app.get("/api/spotify/token", async (req, res) => {
    try {
      // Check if we have a token in the session
      if (!req.session.spotifyAccessToken) {
        return res.status(401).json({ error: "Not authenticated with Spotify" });
      }
      
      // Check if the token is expired and refresh if needed
      if (req.session.spotifyTokenExpires && req.session.spotifyTokenExpires < Date.now() && req.session.spotifyRefreshToken) {
        console.log("Refreshing expired Spotify access token");
        const { accessToken, expiresIn } = await refreshAccessToken(req.session.spotifyRefreshToken);
        
        // Update the session
        req.session.spotifyAccessToken = accessToken;
        req.session.spotifyTokenExpires = Date.now() + expiresIn * 1000;
      }
      
      // Return the access token
      res.json({ 
        accessToken: req.session.spotifyAccessToken,
        expiresAt: req.session.spotifyTokenExpires
      });
    } catch (error) {
      console.error("Error getting Spotify token:", error);
      handleApiError(error, res);
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
