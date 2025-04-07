import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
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
}

export default function ConversationArea({ 
  query, 
  isSearching, 
  onClearConversation 
}: ConversationAreaProps) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  
  // Only execute the search query if there's a valid query and user is authenticated
  const searchQuery = useQuery<SearchResponse>({ 
    queryKey: ['/api/spotify/search', query], 
    queryFn: async () => {
      if (!query.trim() || !isAuthenticated) return { query: '', results: { tracks: [], artists: [], albums: [], playlists: [] } };
      return await apiRequest({ 
        url: `/api/spotify/search?q=${encodeURIComponent(query)}`, 
        method: 'GET' 
      });
    },
    enabled: Boolean(query.trim() && isAuthenticated && isSearching)
  });
  
  // Handle playing music
  const handlePlay = (item: any) => {
    toast({
      title: "Coming Soon",
      description: `The ability to play "${item.name}" will be implemented soon!`,
    });
    
    // Add a message to the conversation
    addMessage('system', `I'd play "${item.name}" for you, but that feature is still in development. Check back soon!`);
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
  
  // If user is not authenticated, show a message
  if (!isAuthenticated) {
    return (
      <Card className="w-full p-4 mt-4">
        <div className="flex items-center">
          <Bot className="w-8 h-8 mr-2 text-primary" />
          <p>Please log in with Spotify to search for music and get recommendations.</p>
        </div>
      </Card>
    );
  }
  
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
    
    return (
      <SearchResults 
        query={searchQuery.data.query} 
        results={searchQuery.data.results}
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