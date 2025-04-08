import React from 'react';

interface SuggestionChipsProps {
  title?: string;
  suggestions: string[];
  onSuggestionClick: (suggestion: string) => void;
}

export default function SuggestionChips({
  title,
  suggestions,
  onSuggestionClick
}: SuggestionChipsProps) {
  return (
    <div className="w-full max-w-3xl">
      {title && <p className="text-sm text-gray-500 mb-2">{title}</p>}
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion, index) => (
          <button
            key={index}
            onClick={() => onSuggestionClick(suggestion)}
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-full text-sm transition-colors"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}