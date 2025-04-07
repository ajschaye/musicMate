import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Mic, ArrowRight } from "lucide-react";

interface SearchBarProps {
  placeholder?: string;
}

export default function SearchBar({ placeholder }: SearchBarProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleSearch = () => {
    // Will be implemented to submit search query
    console.log("Searching for:", searchQuery);
  };

  const handleVoiceSearch = () => {
    // Will be implemented for voice input
    console.log("Voice search activated");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };

  return (
    <div className="w-full relative mb-10">
      <div className="flex items-center w-full border rounded-full overflow-hidden p-2 bg-white shadow-sm">
        <Input
          type="text"
          placeholder={placeholder || "Search..."}
          value={searchQuery}
          onChange={handleSearchInput}
          onKeyDown={handleKeyDown}
          className="border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 py-2 px-4"
        />
        <div className="flex items-center pr-4">
          <button
            className="text-gray-400 hover:text-black p-2 rounded-full"
            onClick={handleVoiceSearch}
            title="Voice search"
          >
            <Mic className="h-6 w-6" />
          </button>
          <button
            className="text-gray-400 hover:text-black p-2 rounded-full"
            onClick={handleSearch}
            title="Search"
          >
            <ArrowRight className="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>
  );
}
