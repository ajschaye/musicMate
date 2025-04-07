import { useState, useEffect } from "react";
import SearchBar from "@/components/SearchBar";
import SpotifyLogo from "@/components/SpotifyLogo";
import SuggestionChips from "@/components/SuggestionChips";
import ConversationArea from "@/components/ConversationArea";
import AudioPlayer from "@/components/AudioPlayer";
import SpotifyWebPlayer from "@/components/SpotifyWebPlayer";
import SpotifyLoginButton from "@/components/SpotifyLoginButton";
import { useToast } from "@/hooks/use-toast";

// Define interface for the track object to be used with AudioPlayer
interface SpotifyTrack {
  id: string;
  name: string;
  type: 'track';
  album: {
    images: {
      url: string;
      height: number;
      width: number;
    }[];
    name: string;
  };
  artists: {
    id: string;
    name: string;
  }[];
  preview_url: string | null;
  external_urls: {
    spotify: string;
  };
  uri?: string;
}

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [activeQuery, setActiveQuery] = useState("");
  const [currentTrack, setCurrentTrack] = useState<SpotifyTrack | null>(null);
  const [spotifyToken, setSpotifyToken] = useState<string | null>(null);
  const [isUsingSpotifyPlayer, setIsUsingSpotifyPlayer] = useState(false);
  const { toast } = useToast();
  
  // Check if user is authenticated with Spotify
  useEffect(() => {
    const checkSpotifyAuth = async () => {
      try {
        const response = await fetch('/api/spotify/token');
        if (response.ok) {
          const data = await response.json();
          setSpotifyToken(data.accessToken);
          console.log("Authenticated with Spotify");
        }
      } catch (error) {
        console.log('Not authenticated with Spotify');
      }
    };
    
    checkSpotifyAuth();
  }, []);
  
  const handleSuggestionClick = (suggestion: string) => {
    // Set the search query to the suggestion text
    setSearchQuery(suggestion);
    console.log("Suggestion clicked:", suggestion);
  };
  
  const handleSearch = (query: string) => {
    if (!query.trim()) return;
    
    console.log("Search executed for:", query);
    setActiveQuery(query);
    setIsSearching(true);
  };
  
  const handleClearConversation = () => {
    setIsSearching(false);
    setActiveQuery("");
  };

  // Handle playing a track
  const handlePlay = async (track: SpotifyTrack) => {
    try {
      // Fetch detailed track information to get the preview URL
      console.log(`Fetching detailed track information for: ${track.id}`);
      const response = await fetch(`/api/spotify/track/${track.id}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch track details');
      }
      
      const trackDetails = await response.json();
      console.log('Track details:', trackDetails);
      
      // Create a new track object with the preview URL and URI
      const trackWithDetails: SpotifyTrack = {
        ...track,
        preview_url: trackDetails.preview_url,
        uri: trackDetails.uri || `spotify:track:${track.id}`
      };
      
      // If user has Spotify authenticated, offer to play full song
      if (spotifyToken) {
        // If preview URL is not available, default to using Spotify Web Player
        if (!trackDetails.preview_url) {
          toast({
            title: "No preview available",
            description: "Playing full track with Spotify Premium",
          });
          setIsUsingSpotifyPlayer(true);
        } else {
          // Otherwise, ask user which player they want to use
          toast({
            title: "Choose playback mode",
            description: "Play preview or full track (requires Premium)",
            action: (
              <div className="flex space-x-2">
                <button
                  className="px-3 py-1 bg-green-600 text-white rounded text-xs"
                  onClick={() => {
                    setIsUsingSpotifyPlayer(true);
                  }}
                >
                  Full Track
                </button>
                <button
                  className="px-3 py-1 bg-gray-200 text-gray-800 rounded text-xs"
                  onClick={() => {
                    setIsUsingSpotifyPlayer(false);
                  }}
                >
                  Preview
                </button>
              </div>
            )
          });
          
          // Default to preview player
          setIsUsingSpotifyPlayer(false);
        }
      } else {
        // Not authenticated, just use the preview player
        setIsUsingSpotifyPlayer(false);
        
        // If no preview available, show a message
        if (!trackDetails.preview_url) {
          toast({
            title: "No preview available",
            description: "Log in with Spotify Premium to play full tracks",
            action: (
              <SpotifyLoginButton className="py-1 px-3 text-xs" />
            )
          });
        }
      }
      
      setCurrentTrack(trackWithDetails);
    } catch (error) {
      console.error('Error fetching track details:', error);
      // Still set the current track, AudioPlayer will handle the case when preview_url is null
      setCurrentTrack(track);
    }
  };

  // Handle closing the audio player
  const handleClosePlayer = () => {
    setCurrentTrack(null);
    setIsUsingSpotifyPlayer(false);
  };

  return (
    <div className="container mx-auto px-4 pt-4 pb-20 flex flex-col items-center min-h-screen">
      {/* Header with Spotify login */}
      <div className="w-full max-w-3xl flex justify-end mb-4">
        {!spotifyToken ? (
          <SpotifyLoginButton />
        ) : (
          <div className="text-sm text-green-600 font-medium flex items-center">
            <span className="w-2 h-2 bg-green-600 rounded-full mr-2"></span>
            Connected to Spotify
          </div>
        )}
      </div>
      
      {/* Main Content Area */}
      <div className="w-full max-w-3xl flex flex-col items-center">
        {/* Spotify Logo and Title */}
        <div className="flex flex-col items-center mb-8">
          <SpotifyLogo className="w-16 h-16 text-primary mb-4" />
          <h1 className="text-4xl font-bold text-black mb-1">MusicMate for Spotify</h1>
          
          <div className="flex flex-col items-center">
            <p className="text-gray-800 text-center text-xl font-medium">
              👋 Welcome!
            </p>
            <p className="text-gray-500 text-center">
              Ask about any song, artist, or create a playlist
            </p>
          </div>
        </div>

        {/* Search Input */}
        <SearchBar 
          placeholder="Try 'Play Levitating by Dua Lipa'" 
          value={searchQuery}
          onChange={setSearchQuery}
          onSearch={handleSearch}
        />

        {/* Suggestion Chips */}
        <SuggestionChips
          title="Try asking for:"
          suggestions={[
            "Play some 2000s R&B",
            "Find top pop songs",
            "Create a chill playlist"
          ]}
          onSuggestionClick={handleSuggestionClick}
        />

        {/* Conversation Area with search results */}
        <div className="w-full mt-4">
          <ConversationArea 
            query={activeQuery} 
            isSearching={isSearching}
            onClearConversation={handleClearConversation}
            onPlay={handlePlay}
          />
        </div>
      </div>

      {/* Player Components */}
      {currentTrack && (
        isUsingSpotifyPlayer && spotifyToken ? (
          // Spotify Web Player for Premium users
          <SpotifyWebPlayer 
            accessToken={spotifyToken}
            trackUri={currentTrack.uri}
            onClose={handleClosePlayer}
          />
        ) : (
          // Regular Audio Player for previews
          <AudioPlayer 
            track={currentTrack} 
            onClose={handleClosePlayer}
          />
        )
      )}
    </div>
  );
}
