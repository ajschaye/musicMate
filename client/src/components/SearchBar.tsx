import { useState } from "react";
import { Input } from "@/components/ui/input";
import { ArrowRight } from "lucide-react";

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
    // Call external search handler if provided
    if (externalOnSearch) {
      externalOnSearch(searchQuery);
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
