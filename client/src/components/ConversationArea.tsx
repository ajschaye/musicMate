import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import SearchResults from '@/components/SearchResults';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Loader2, Bot, User } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface Message {
  id: string;
  role: 'system' | 'user';
  content: string;
  timestamp: number;
}

interface SearchResponse {
  query: string;
  results: {
    tracks: any[];
    artists: any[];
    albums: any[];
    playlists: any[];
  };
}

interface ConversationAreaProps {
  query: string;
  isSearching: boolean;
  onClearConversation: () => void;
  onPlay?: (track: any, forceUseSpotifyPlayer?: boolean) => void;
}

export default function ConversationArea({ 
  query, 
  isSearching, 
  onClearConversation,
  onPlay
}: ConversationAreaProps) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  
  // Parse query for commands (play, find, etc.)
  const parseQueryCommand = (query: string) => {
    const playPattern = /^play\s+(.+)/i;
    const findPattern = /^find\s+(.+)/i;
    
    if (playPattern.test(query)) {
      return 'play';
    } else if (findPattern.test(query)) {
      return 'find';
    }
    
    return 'search';
  };
  
  // Detect command type for UI messaging
  const commandType = query ? parseQueryCommand(query) : 'search';
  
  // Add message based on search query
  const addSearchMessages = (query: string) => {
    if (messages.length === 0 || messages[messages.length - 1].content !== query) {
      // Add the user's query as a message
      addMessage('user', query);
      
      // Add a feedback message based on command type
      if (commandType === 'play') {
        addMessage('system', `Looking for tracks to play matching "${query.replace(/^play\s+/i, '')}"...`);
      } else if (commandType === 'find') {
        addMessage('system', `Searching for "${query.replace(/^find\s+/i, '')}"...`);
      } else {
        addMessage('system', `Searching for "${query}"...`);
      }
    }
  };
  
  // Handle search result messages
  const handleSearchResults = (data: SearchResponse) => {
    // Handle empty results with a message
    if (data.results.tracks.length === 0 && 
        data.results.artists.length === 0 && 
        data.results.albums.length === 0 && 
        data.results.playlists.length === 0) {
      addMessage('system', `Sorry, I couldn't find any results for "${query}".`);
    } else if (commandType === 'play' && data.results.tracks.length > 0) {
      // For play commands with results, the actual play message is added in handlePlay
      // which is called automatically from the parent component
    } else if (data.results.tracks.length > 0 || 
               data.results.artists.length > 0 || 
               data.results.albums.length > 0 || 
               data.results.playlists.length > 0) {
      // Just confirm that we found results
      const totalResults = data.results.tracks.length + 
                           data.results.artists.length + 
                           data.results.albums.length + 
                           data.results.playlists.length;
      addMessage('system', `I found ${totalResults} results for "${query}".`);
    }
  };

  // Execute the search query if there's a valid query
  const searchQuery = useQuery<SearchResponse>({ 
    queryKey: ['/api/spotify/search', query], 
    queryFn: async () => {
      if (!query.trim()) return { query: '', results: { tracks: [], artists: [], albums: [], playlists: [] } };
      
      // Add appropriate messages to the conversation
      addSearchMessages(query);
      
      // Execute the search
      const response = await apiRequest<SearchResponse>({ 
        url: `/api/spotify/search?q=${encodeURIComponent(query)}`, 
        method: 'GET' 
      });
      
      // Handle the search results
      handleSearchResults(response);
      
      return response;
    },
    enabled: Boolean(query.trim() && isSearching)
  });
  
  // Handle playing music
  const handlePlay = (item: any) => {
    if (onPlay) {
      onPlay(item);
      addMessage('system', `Playing "${item.name}" for you. Enjoy!`);
    } else {
      toast({
        title: "Coming Soon",
        description: `The ability to play "${item.name}" will be implemented soon!`,
      });
      
      // Add a message to the conversation
      addMessage('system', `I'd play "${item.name}" for you, but that feature is still in development. Check back soon!`);
    }
  };
  
  // Add a message to the conversation
  const addMessage = (role: 'system' | 'user', content: string) => {
    setMessages(prev => [
      ...prev, 
      { 
        id: Date.now().toString(),
        role,
        content,
        timestamp: Date.now()
      }
    ]);
  };
  
  // If the search is in progress, show a loading indicator
  if (searchQuery.isLoading && isSearching) {
    return (
      <Card className="w-full p-8 mt-4 flex justify-center">
        <div className="flex flex-col items-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mb-2" />
          <p className="text-gray-500">Searching Spotify...</p>
        </div>
      </Card>
    );
  }
  
  // Render search results if we have data
  const renderSearchResults = () => {
    if (!searchQuery.data || !isSearching) return null;
    
    // Ensure we're working with the correct data structure
    const data = searchQuery.data as SearchResponse;
    
    return (
      <SearchResults 
        query={data.query} 
        results={data.results}
        onPlay={handlePlay}
      />
    );
  };
  
  // Render conversation messages
  const renderMessages = () => {
    if (messages.length === 0) return null;
    
    return (
      <div className="space-y-4 mt-4">
        {messages.map(message => (
          <Card key={message.id} className="p-3">
            <div className="flex">
              {message.role === 'system' ? (
                <Bot className="w-6 h-6 mr-2 text-primary flex-shrink-0" />
              ) : (
                <User className="w-6 h-6 mr-2 text-gray-500 flex-shrink-0" />
              )}
              <div>
                <p className="text-sm text-gray-500">
                  {message.role === 'system' ? 'MusicMate' : 'You'}
                </p>
                <p>{message.content}</p>
              </div>
            </div>
          </Card>
        ))}
        
        {messages.length > 0 && (
          <div className="flex justify-end">
            <Button 
              variant="outline" 
              size="sm"
              onClick={onClearConversation}
            >
              Clear Conversation
            </Button>
          </div>
        )}
      </div>
    );
  };
  
  return (
    <div className="w-full space-y-4">
      {renderSearchResults()}
      {renderMessages()}
      
      {searchQuery.isError && (
        <Card className="w-full p-4 mt-4 bg-red-50">
          <div className="flex items-start">
            <Bot className="w-6 h-6 mr-2 text-red-500 flex-shrink-0" />
            <div>
              <p className="font-medium text-red-800">Search Error</p>
              <p className="text-red-600">
                Sorry, there was an error searching Spotify. Please try again.
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}