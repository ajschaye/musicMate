import { useState, useEffect } from "react";
import SearchBar from "@/components/SearchBar";
import SpotifyLogo from "@/components/SpotifyLogo";
import ConversationArea from "@/components/ConversationArea";
import AudioPlayer from "@/components/AudioPlayer";
import SpotifyWebPlayer from "@/components/SpotifyWebPlayer";
import SpotifyLoginButton from "@/components/SpotifyLoginButton";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/queryClient";
import { isDemo, examplePrompt } from "@/lib/demo";
import { Bot } from "lucide-react";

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

  // Use localStorage to persist state across page reloads/redirects
  // Instead of using refs that are lost on page reload

  // Function to save track and search state to localStorage
  const saveStateBeforeAuth = (track: SpotifyTrack, query: string) => {
    try {
      // Store all the track and auth details
      localStorage.setItem('lastTrack', JSON.stringify(track));
      localStorage.setItem('lastSearch', query);
      localStorage.setItem('isAuthenticating', 'true');
      // Also save that we want to use Spotify player after auth
      localStorage.setItem('useSpotifyPlayer', 'true');

      // Make sure we don't clear conversation messages 
      // We don't need to do anything specific here as messages are stored with a different key
      // and are loaded from localStorage by the ConversationArea component

      console.log("Saved state to localStorage:", track.name, query);
    } catch (error) {
      console.error("Error saving state to localStorage:", error);
    }
  };

  // Function to clear toast notifications - useful after auth redirect
  const clearAllToasts = () => {
    // Get all toast elements and remove them
    const toastElements = document.querySelectorAll('[role="status"]');
    toastElements.forEach(el => {
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    });
  };

  // Check if user is authenticated with Spotify
  useEffect(() => {
    const checkSpotifyAuth = async () => {
      try {
        const response = await apiFetch('/api/spotify/token');
        if (response.ok) {
          const data = await response.json();
          setSpotifyToken(data.accessToken);
          console.log("Authenticated with Spotify");

          // Check if we were in authentication process
          const isAuthenticating = localStorage.getItem('isAuthenticating') === 'true';

          // Always clear any lingering toasts after authentication/redirect
          clearAllToasts();

          if (isAuthenticating) {
            // Get saved track and search from localStorage
            const savedTrackStr = localStorage.getItem('lastTrack');
            const savedSearch = localStorage.getItem('lastSearch');
            const useSpotifyPlayer = localStorage.getItem('useSpotifyPlayer') === 'true';

            // Immediately mark that we want to use the Spotify Web Player
            if (useSpotifyPlayer) {
              setIsUsingSpotifyPlayer(true);
            }

            if (savedTrackStr) {
              try {
                const savedTrack = JSON.parse(savedTrackStr) as SpotifyTrack;
                console.log("Restoring playback after authentication for track:", savedTrack.name);

                // Restore search if available (do this first to ensure UI is updated)
                if (savedSearch && activeQuery !== savedSearch) {
                  setActiveQuery(savedSearch);
                  setIsSearching(true);
                }

                // Restore track playback with Spotify Player since we're authenticated
                // Use a longer delay to make sure everything is ready
                setTimeout(() => {
                  console.log("Using Spotify Web Player for restored track after auth");
                  // Force the Spotify Web Player mode and play the track
                  // Instead of setting state directly, use the forceUseSpotifyPlayer parameter
                  // This ensures consistent state between the player type and track being played
                  handlePlay(savedTrack, true);
                }, 700); 
              } catch (error) {
                console.error("Error parsing saved track:", error);
              }
            }

            // Clear the authentication state
            localStorage.removeItem('isAuthenticating');
            localStorage.removeItem('lastTrack');
            localStorage.removeItem('lastSearch');
            localStorage.removeItem('useSpotifyPlayer');
          }
        }
      } catch (error) {
        console.log('Not authenticated with Spotify');
      }
    };

    checkSpotifyAuth();
    
    // Clear conversation on page reload, but only if not coming from Spotify auth
    const isAuthenticating = localStorage.getItem('isAuthenticating') === 'true';
    const isAuthReturning = localStorage.getItem('spotify_auth_in_progress') === 'true';
    
    if (!isAuthenticating && !isAuthReturning) {
      console.log("Normal page load - clearing conversation");
      localStorage.removeItem('musicmate_conversation_messages');
    }
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSuggestionClick = (suggestion: string) => {
    // Set the search query to the suggestion text
    setSearchQuery(suggestion);
    console.log("Suggestion clicked:", suggestion);
  };

  // Parse query for command patterns like "play [song name]"
  const parseQueryCommand = (query: string) => {
    const playPattern = /^play\s+(.+)/i;
    const findPattern = /^find\s+(.+)/i;

    // Check for play command
    const playMatch = query.match(playPattern);
    if (playMatch) {
      console.log("Play command detected:", playMatch[1]);
      return {
        command: 'play',
        searchTerm: playMatch[1]
      };
    }

    // Check for find command
    const findMatch = query.match(findPattern);
    if (findMatch) {
      console.log("Find command detected:", findMatch[1]);
      return {
        command: 'find',
        searchTerm: findMatch[1]
      };
    }

    // No specific command found, return the query as a basic search
    return {
      command: 'search',
      searchTerm: query
    };
  };

  // Handle automatic play after search results are fetched
  const handleAutoPlay = async (searchTerm: string) => {
    try {
      console.log("Auto-playing search term:", searchTerm);

      // First, perform the search to get results
      const response = await apiFetch(`/api/spotify/search?q=${encodeURIComponent(searchTerm)}`);

      if (!response.ok) {
        throw new Error('Failed to fetch search results');
      }

      const searchData = await response.json();

      // Check if we got any tracks back
      if (searchData.results.tracks && searchData.results.tracks.length > 0) {
        // Get the first track
        const topTrack = searchData.results.tracks[0];
        console.log("Auto-playing top track:", topTrack.name);

        // Play the track
        handlePlay(topTrack);

        // Return true to indicate successful auto-play
        return true;
      } else {
        console.log("No tracks found for auto-play");
        return false;
      }
    } catch (error) {
      console.error("Error in auto-play:", error);
      return false;
    }
  };

  const handleSearch = async (query: string) => {
    if (!query.trim()) return;

    console.log("Search executed for:", query);

    // Parse the query for commands
    const { command, searchTerm } = parseQueryCommand(query);

    // Handle different command types
    if (command === 'play') {
      // Set the active query right away for UI feedback
      setActiveQuery(query);
      setIsSearching(true);

      // Attempt to auto-play the song
      const autoPlaySuccess = await handleAutoPlay(searchTerm);

      // If auto-play failed, we'll just show the search results without a toast
      // This helps keep notifications minimal per user request
      if (!autoPlaySuccess) {
        console.log(`No matching tracks found for "${searchTerm}"`);
      }
    } else {
      // Just a regular search
      setActiveQuery(query);
      setIsSearching(true);
    }
  };

  const handleClearConversation = () => {
    // Reset UI state
    setIsSearching(false);
    setActiveQuery("");
    setSearchQuery("");
    setCurrentTrack(null);
    setIsUsingSpotifyPlayer(false);
    
    // Force clear of all localStorage related to conversation
    console.log("Clearing conversation state including all messages");
    localStorage.removeItem('musicmate_conversation_messages');
    localStorage.removeItem('spotify_auth_in_progress');
    localStorage.removeItem('lastSearch');
    localStorage.removeItem('isAuthenticating');
    localStorage.removeItem('lastTrack');
    localStorage.removeItem('useSpotifyPlayer');
    
    // Trigger a browser refresh to completely clear the state
    // This is the most reliable way to ensure all components reset
    console.log("Forcing complete refresh for clean state");
    window.location.reload();
  };

  // Handle playing a track
  const handlePlay = async (track: SpotifyTrack, forceUseSpotifyPlayer?: boolean) => {
    try {
      // If we're passing in a force flag, respect it immediately
      if (forceUseSpotifyPlayer !== undefined) {
        console.log("Forcing Spotify player mode to:", forceUseSpotifyPlayer);
        setIsUsingSpotifyPlayer(forceUseSpotifyPlayer);
      }

      // Fetch detailed track information to get the preview URL
      console.log(`Fetching detailed track information for: ${track.id}`);
      const response = await apiFetch(`/api/spotify/track/${track.id}`);

      if (!response.ok) {
        throw new Error('Failed to fetch track details');
      }

      const trackDetails = await response.json();
      console.log('Track details:', trackDetails);

      // Create a new track object with the preview URL and URI
      const trackWithDetails: SpotifyTrack = {
        ...track,
        ...trackDetails,
        uri: trackDetails.uri || `spotify:track:${track.id}`
      };

      // If force flag wasn't set, determine playback mode based on authentication
      if (forceUseSpotifyPlayer === undefined) {
        // If user has Spotify authenticated, automatically use full track playback
        if (spotifyToken) {
          // Always use Spotify Web Player for authenticated users
          // Don't show toast per user request - only show login prompts
          console.log("Using Spotify Premium playback");
          setIsUsingSpotifyPlayer(true);
        } else {
          // Not authenticated, just use the preview player
          setIsUsingSpotifyPlayer(false);

          // If no preview available, show a message and save the current track for later
          if (!trackDetails.preview_url) {
            // Save the current track and search for restoration after login
            saveStateBeforeAuth(trackWithDetails, activeQuery);

            // Make sure there are no existing toasts
            clearAllToasts();

            toast({
              title: "No preview available",
              description: "Log in with Spotify Premium to play full tracks",
              action: (
                <SpotifyLoginButton 
                  className="py-1 px-3 text-xs" 
                  onBeforeLogin={() => {
                    console.log("Saving track for after login:", trackWithDetails.name);
                    saveStateBeforeAuth(trackWithDetails, activeQuery);
                  }}
                />
              )
            });
          }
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
    <div className="flex flex-col h-dvh">
      {/* Fixed Header with Spotify branding and login */}
      <header className="bg-white border-b border-gray-200 py-3 px-3 sm:px-4 flex flex-wrap items-center justify-between gap-2 z-10">
        <div className="flex flex-1 basis-0 min-w-min items-center">
          <SpotifyLogo className="w-6 h-6 sm:w-8 sm:h-8 shrink-0 text-primary mr-2 sm:mr-3" />
          <h1 className="text-base sm:text-xl font-bold leading-tight sm:leading-7">MusicMate for Spotify</h1>
        </div>

        <div>
          {!spotifyToken ? (
            <SpotifyLoginButton 
              onBeforeLogin={() => {
                if (currentTrack) {
                  console.log("Saving current track before login from header button");
                  saveStateBeforeAuth(currentTrack, activeQuery);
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
      </header>
      {isDemo && (
        <p className="bg-gray-50 border-b border-gray-200 px-4 py-2 text-center text-xs text-gray-600">
          Demo with original sample music and invented artists. Not affiliated with Spotify.
        </p>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 min-h-0 flex flex-col">
        {/* Main conversation area */}
        <div className="flex flex-col items-center justify-start p-2 pb-0 sm:p-8 sm:pb-0 w-full flex-1 min-h-0">
          <ConversationArea 
            query={activeQuery} 
            isSearching={isSearching}
            onClearConversation={handleClearConversation}
            onPlay={handlePlay}
          />
        </div>

        {/* Search Input - at the bottom, above the player */}
        <div className="border-t border-gray-200 bg-white p-4">
          <div className="max-w-3xl mx-auto flex items-center gap-2">
            <div className="flex-1">
              <SearchBar 
                placeholder={`Type a message or try '${examplePrompt}'`} 
                value={searchQuery}
                onChange={setSearchQuery}
                onSearch={(query) => {
                  handleSearch(query);
                  // Clear search query after submission
                  setSearchQuery('');
                }}
              />
            </div>
            {/* Clear Conversation Button next to search bar - always visible */}
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleClearConversation}
              className="h-10 whitespace-nowrap border border-gray-200"
            >
              Clear
            </Button>
          </div>
        </div>
      </div>

      {/* Player Components - Always at bottom but below search input */}
      {currentTrack && (
        <div className="max-h-20 overflow-hidden z-10 border-t border-gray-200 bg-white shadow-md">
          {isUsingSpotifyPlayer && spotifyToken ? (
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
          )}
        </div>
      )}
    </div>
  );
}