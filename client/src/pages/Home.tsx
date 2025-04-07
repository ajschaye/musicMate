import { useState } from "react";
import SearchBar from "@/components/SearchBar";
import SpotifyLogo from "@/components/SpotifyLogo";
import SuggestionChips from "@/components/SuggestionChips";
import ConversationArea from "@/components/ConversationArea";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [activeQuery, setActiveQuery] = useState("");
  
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

  return (
    <div className="container mx-auto px-4 pt-4 pb-20 flex flex-col items-center min-h-screen">
      {/* Main Content Area */}
      <div className="w-full max-w-3xl flex flex-col items-center mt-20">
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
          />
        </div>
      </div>
    </div>
  );
}
