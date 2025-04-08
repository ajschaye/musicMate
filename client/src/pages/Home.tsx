import { useState, useEffect, useRef } from "react";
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
  
  // Refs to store last search and track for when user logs in
  const lastSearchRef = useRef<string>("");
  const lastTrackRef = useRef<SpotifyTrack | null>(null);
  const isAuthenticatingRef = useRef<boolean>(false);
  
  // Check if user is authenticated with Spotify
  useEffect(() => {
    const checkSpotifyAuth = async () => {
      try {
        const response = await fetch('/api/spotify/token');
        if (response.ok) {
          const data = await response.json();
          setSpotifyToken(data.accessToken);
          console.log("Authenticated with Spotify");
          
          // If we were in the middle of authentication and have a saved track, restore playback
          if (isAuthenticatingRef.current && lastTrackRef.current) {
            console.log("Restoring playback after authentication");
            handlePlay(lastTrackRef.current);
            
            // If we had an active search, restore it
            if (lastSearchRef.current) {
              if (activeQuery !== lastSearchRef.current) {
                setActiveQuery(lastSearchRef.current);
                setIsSearching(true);
              }
            }
            
            // Reset authentication flag
            isAuthenticatingRef.current = false;
          }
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
      
      // If user has Spotify authenticated, automatically use full track playback
      if (spotifyToken) {
        // Always use Spotify Web Player for authenticated users
        toast({
          title: "Playing full track",
          description: "Using Spotify Premium playback",
        });
        setIsUsingSpotifyPlayer(true);
      } else {
        // Not authenticated, just use the preview player
        setIsUsingSpotifyPlayer(false);
        
        // If no preview available, show a message and save the current track for later
        if (!trackDetails.preview_url) {
          // Save the current track and search for restoration after login
          lastTrackRef.current = trackWithDetails;
          lastSearchRef.current = activeQuery;
          
          // Set authenticating flag so we know to restore state after login
          isAuthenticatingRef.current = true;
          
          toast({
            title: "No preview available",
            description: "Log in with Spotify Premium to play full tracks",
            action: (
              <SpotifyLoginButton 
                className="py-1 px-3 text-xs" 
                onBeforeLogin={() => {
                  console.log("Saving track for after login:", trackWithDetails.name);
                  lastTrackRef.current = trackWithDetails;
                  lastSearchRef.current = activeQuery;
                  isAuthenticatingRef.current = true;
                }}
              />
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
          <SpotifyLoginButton 
            onBeforeLogin={() => {
              // If we have a current track, save it for after login
              if (currentTrack) {
                console.log("Saving current track before login from header button");
                lastTrackRef.current = currentTrack;
                lastSearchRef.current = activeQuery;
                isAuthenticatingRef.current = true;
              }
            }}
          />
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
              Let's jam together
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
