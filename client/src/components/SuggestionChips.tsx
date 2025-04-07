interface SuggestionChipsProps {
  title?: string;
  suggestions: string[];
  onSuggestionClick: (suggestion: string) => void;
}

export default function SuggestionChips({
  title,
  suggestions,
  onSuggestionClick,
}: SuggestionChipsProps) {
  return (
    <div className="mb-8">
      {title && <p className="text-gray-500 text-center mb-4">{title}</p>}
      <div className="flex flex-wrap justify-center gap-2">
        {suggestions.map((suggestion, index) => (
          <button
            key={index}
            className="bg-gray-100 px-4 py-2 rounded-full text-black text-sm font-medium hover:bg-gray-200 transition-all duration-200 hover:scale-[1.02]"
            onClick={() => onSuggestionClick(suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
