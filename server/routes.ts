import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { initializeSpotifyApi, getSpotifyApi } from "./services/spotify";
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

  const httpServer = createServer(app);
  return httpServer;
}
