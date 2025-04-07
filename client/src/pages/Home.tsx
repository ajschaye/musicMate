import SearchBar from "@/components/SearchBar";
import SpotifyLogo from "@/components/SpotifyLogo";
import SuggestionChips from "@/components/SuggestionChips";
import { SpotifyButton } from "@/components/ui/spotify-button";

export default function Home() {
  const handleLogin = () => {
    // This will be implemented in future iterations with Spotify OAuth
    console.log("Login with Spotify clicked");
  };

  const handleSuggestionClick = (suggestion: string) => {
    // Will be implemented to populate search input with the suggestion
    console.log("Suggestion clicked:", suggestion);
  };

  return (
    <div className="container mx-auto px-4 pt-4 pb-20 flex flex-col items-center min-h-screen">
      {/* Header with Login Button */}
      <div className="w-full flex justify-end mb-8">
        <SpotifyButton onClick={handleLogin}>
          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.6 0 12 0zm5.5 17.3c-.2.3-.6.4-1 .2-2.8-1.7-6.3-2.1-10.5-1.1-.4.1-.8-.2-.9-.5-.1-.4.2-.8.5-.9 4.5-1 8.4-.6 11.6 1.3.4.3.5.7.3 1zm1.5-3.3c-.3.4-.8.5-1.2.3-3.2-2-8.1-2.6-11.9-1.4-.5.2-1.1-.1-1.2-.6-.2-.5.1-1.1.6-1.2 4.4-1.3 9.8-.7 13.5 1.6.5.3.6.9.2 1.3zm.1-3.4c-3.8-2.3-10.1-2.5-13.8-1.4-.6.2-1.2-.1-1.4-.7-.2-.6.1-1.2.7-1.4 4.2-1.3 11.1-1 15.5 1.6.7.4.9 1.3.5 1.9-.4.6-1.3.8-1.9.4z" />
          </svg>
          Login with Spotify
        </SpotifyButton>
      </div>

      {/* Main Content Area */}
      <div className="w-full max-w-3xl flex flex-col items-center mt-20">
        {/* Spotify Logo and Title */}
        <div className="flex flex-col items-center mb-8">
          <SpotifyLogo className="w-16 h-16 text-primary mb-4" />
          <h1 className="text-4xl font-bold text-black mb-1">MusicMate for Spotify</h1>
          <p className="text-gray-500 text-center">Ask for any song, artist, or genre</p>
        </div>

        {/* Search Input */}
        <SearchBar placeholder="Try 'Play Levitating by Dua Lipa'" />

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

        {/* Conversation Area (initially empty) */}
        <div id="conversation-area" className="w-full mt-4">
          {/* Chat messages will appear here after user interaction */}
        </div>
      </div>
    </div>
  );
}
