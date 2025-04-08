
import React from 'react';

interface SuggestionChipsProps {
  onSuggestionClick: (suggestion: string) => void;
}

const suggestions = [
  "Create a chill playlist",
  "Show me some jazz",
  "Play something upbeat",
  "Find classical music"
];

export default function SuggestionChips({ onSuggestionClick }: SuggestionChipsProps) {
  return (
    <div className="flex flex-wrap gap-2 mt-4">
      {suggestions.map((suggestion) => (
        <button
          key={suggestion}
          className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-2 rounded-full text-sm transition-colors"
          onClick={() => onSuggestionClick(suggestion)}
        >
          {suggestion}
        </button>
      ))}
    </div>
  );
}
