import { useState } from "react";
import { Input } from "@/components/ui/input";
import { SendHorizonal, Mic, Music2 } from "lucide-react";

interface SearchBarProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (query: string) => void;
}

export default function SearchBar({ 
  placeholder, 
  value: externalValue, 
  onChange: externalOnChange,
  onSearch: externalOnSearch
}: SearchBarProps) {
  const [internalValue, setInternalValue] = useState("");
  
  // Determine if we're using controlled or uncontrolled input
  const isControlled = externalValue !== undefined;
  const searchQuery = isControlled ? externalValue : internalValue;
  const isEmpty = !searchQuery || searchQuery.trim() === '';

  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    
    // If externally controlled, call the onChange handler
    if (isControlled) {
      externalOnChange?.(newValue);
    } else {
      // Otherwise update internal state
      setInternalValue(newValue);
    }
  };

  const handleSearch = () => {
    if (isEmpty) return;
    
    // Call external search handler if provided
    if (externalOnSearch) {
      externalOnSearch(searchQuery);
      
      // Clear input if not externally controlled
      if (!isControlled) {
        setInternalValue("");
      }
    } else {
      // Default behavior
      console.log("Searching for:", searchQuery);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };

  return (
    <div className="w-full relative">
      <div className="flex items-center w-full rounded-lg border overflow-hidden bg-white shadow-sm">
        <div className="flex items-center pl-3 text-gray-400">
          <Music2 className="h-5 w-5" />
        </div>
        <Input
          type="text"
          placeholder={placeholder || "Ask MusicMate something..."}
          value={searchQuery}
          onChange={handleSearchInput}
          onKeyDown={handleKeyDown}
          className="border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 py-3 px-2 flex-1"
        />
        <div className="flex items-center gap-1 pr-2">
          <button
            className="text-gray-400 hover:text-gray-600 p-2 rounded-full"
            onClick={() => console.log("Voice search coming soon")}
            title="Voice search"
            disabled
          >
            <Mic className="h-5 w-5" />
          </button>
          <button
            className={`p-2 rounded-full ${isEmpty 
              ? 'text-gray-300 cursor-not-allowed' 
              : 'text-primary hover:bg-primary/10'}`}
            onClick={handleSearch}
            title="Send message"
            disabled={isEmpty}
          >
            <SendHorizonal className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
