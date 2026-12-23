import { useState, useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import SearchResults from '@/components/SearchResults';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Loader2, Bot, User } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { isDemo, examplePrompt } from '@/lib/demo';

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

// Constants for localStorage keys
const MESSAGES_STORAGE_KEY = 'musicmate_conversation_messages';

const WELCOME = isDemo
  ? `Hi there! Pick a song below, or type "${examplePrompt}" or "Find jazz".`
  : `Hi there! I'm your music assistant. You can ask me to play songs, find artists, or discover new music. Try typing something like "${examplePrompt}" to get started!`;

export default function ConversationArea({ 
  query, 
  isSearching, 
  onClearConversation,
  onPlay
}: ConversationAreaProps) {
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>(() => {
    // Try to load messages from localStorage on initial render. The demo has no login to return from, so it starts fresh.
    if (typeof window !== 'undefined' && !isDemo) {
      const savedMessages = localStorage.getItem(MESSAGES_STORAGE_KEY);
      if (savedMessages) {
        try {
          return JSON.parse(savedMessages);
        } catch (e) {
          console.error('Failed to parse saved messages:', e);
        }
      }
    }
    // If no saved messages, start with welcome message
    return [{
      id: 'welcome',
      role: 'system',
      content: WELCOME,
      timestamp: Date.now()
    }];
  });
  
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
      
      // Add a feedback message based on command type - simplified to just show the search term
      // without adding "I found X results" message later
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
      addMessage('system', isDemo
        ? `Sorry, I couldn't find any results for "${query}". This demo only has six sample songs. Try "${examplePrompt}", "Find jazz" or "Play something calm".`
        : `Sorry, I couldn't find any results for "${query}".`);
    } else if (commandType === 'play' && data.results.tracks.length > 0) {
      // For play commands with results, the actual play message is added in handlePlay
      // which is called automatically from the parent component
    } 
    // Removed the results count message as requested by user
    // This eliminates the gap between the initial message and the search results
    
    // Multiple scroll attempts when search results load, increasing resilience
    const scrollAttempts = [50, 200, 500, 800]; // Try multiple times for different load patterns
    
    scrollAttempts.forEach(delay => {
      setTimeout(() => {
        const scrollContainer = document.getElementById('conversation-scroll-container');
        if (scrollContainer) {
          scrollContainer.scrollTop = scrollContainer.scrollHeight;
          console.log(`Scrolling after search results loaded (${delay}ms delay)`);
        }
      }, delay);
    });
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
  
  // The demo opens on its whole library, so a first visit has something to play
  const sampleLibrary = useQuery<SearchResponse>({
    queryKey: ['sample-library'],
    queryFn: () => apiRequest<SearchResponse>({ url: '/api/spotify/search?q=songs', method: 'GET' }),
    enabled: isDemo && !query
  });
  const shownResults = isSearching ? searchQuery.data : sampleLibrary.data;
  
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
  
  // Save messages to localStorage whenever they change
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(messages));
      console.log("Saved messages to localStorage", messages.length);
    }
  }, [messages]);
  
  // Listen for external clear requests from localStorage
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'clear_conversation' && e.newValue === 'true') {
        console.log("External request to clear conversation detected");
        resetToWelcomeMessage();
        localStorage.removeItem('clear_conversation');
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);
  
  // Function to reset to welcome message (used in multiple places)
  const resetToWelcomeMessage = () => {
    console.log("Resetting to welcome message");
    const welcomeMessage: Message = {
      id: 'welcome-' + Date.now(),
      role: 'system',
      content: WELCOME,
      timestamp: Date.now()
    };
    
    setMessages([welcomeMessage]);
    localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify([welcomeMessage]));
  };
  
  // Scroll to bottom whenever messages change, search results appear, or queries are processed
  useEffect(() => {
    // The demo opens at the top, on the welcome message and the sample library
    if (isDemo && !query) return;

    // Use multiple timeouts to ensure scrolling happens even if rendering takes longer
    const scrollToBottom = () => {
      const scrollContainer = document.getElementById('conversation-scroll-container');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
        console.log("Scrolling container to bottom directly");
      }
      
      // Also try scrolling via the messagesEndRef as a backup
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        console.log("Scrolling to latest message via ref");
      }
    };
    
    // Attempt scrolling immediately
    scrollToBottom();
    
    // And then attempt again after a short delay
    const scrollTimeout1 = setTimeout(scrollToBottom, 100);
    
    // And again after a longer delay to ensure DOM has updated
    const scrollTimeout2 = setTimeout(scrollToBottom, 300);
    
    // And one final attempt after everything should be loaded
    const scrollTimeout3 = setTimeout(scrollToBottom, 500);
    
    return () => {
      clearTimeout(scrollTimeout1);
      clearTimeout(scrollTimeout2);
      clearTimeout(scrollTimeout3);
    };
  }, [messages, searchQuery.data, isSearching, query]);
  
  // Check if we're coming back from Spotify auth
  useEffect(() => {
    const isAuthReturning = localStorage.getItem('spotify_auth_in_progress') === 'true';
    
    if (isAuthReturning) {
      console.log("Returned from Spotify auth, keeping conversation state");
      // Clear the flag
      localStorage.removeItem('spotify_auth_in_progress');
      
      // Messages should already be loaded from localStorage in the initial state
      // Just for safety, reload them
      const savedMessages = localStorage.getItem(MESSAGES_STORAGE_KEY);
      if (savedMessages) {
        try {
          const parsedMessages = JSON.parse(savedMessages);
          // Only update if we have messages and they're different from current state
          if (parsedMessages.length > 0 && JSON.stringify(parsedMessages) !== JSON.stringify(messages)) {
            console.log("Restoring messages from localStorage after Spotify auth", parsedMessages.length);
            setMessages(parsedMessages);
          }
        } catch (e) {
          console.error('Failed to parse saved messages:', e);
        }
      }
    }
  }, []);
  
  // Handle clear conversation
  const handleClearConversation = () => {
    // Reset to initial welcome message
    resetToWelcomeMessage();
    
    // Clear all localStorage conversation data
    localStorage.removeItem(MESSAGES_STORAGE_KEY);
    
    // Also trigger the parent component's clear function
    onClearConversation();
  };
  
  // Add a message to the conversation
  const addMessage = (role: 'system' | 'user', content: string) => {
    setMessages(prev => [
      ...prev, 
      { 
        id: `${Date.now()}-${prev.length}`, // two messages can share a millisecond
        role,
        content,
        timestamp: Date.now()
      }
    ]);
    
    // Scroll to bottom immediately after adding a message
    // This works in addition to the useEffect-based scrolling
    setTimeout(() => {
      const scrollContainer = document.getElementById('conversation-scroll-container');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }, 50);
  };
  
  // If the search is in progress, show a loading indicator
  if (searchQuery.isLoading && isSearching) {
    return (
      <Card className="w-full p-8 mt-4 flex justify-center">
        <div className="flex flex-col items-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mb-2" />
          <p className="text-gray-500">{isDemo ? "Searching the sample music..." : "Searching Spotify..."}</p>
        </div>
      </Card>
    );
  }
  
  // Embed search results within a message
  const renderSearchResultsInMessage = (data: SearchResponse) => {
    return (
      <div className="mt-4">
        <SearchResults 
          query={data.query} 
          results={data.results}
          heading={isSearching ? undefined : "Sample songs"}
          onPlay={handlePlay}
        />
      </div>
    );
  };
  
  // Render conversation messages with embedded search results
  const renderMessages = () => {
    // Always render messages, even if empty - the welcome message should always be there
    return (
      <div className="space-y-6">
        {messages.map(message => (
          <div 
            key={message.id} 
            className={`flex ${message.role === 'system' 
              ? 'bg-gray-50 border-b border-t border-gray-100 py-6' 
              : 'py-4'}`}
          >
            <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 flex">
              <div className={`${message.role === 'system' ? 'bg-primary text-white' : 'bg-gray-300'} w-8 h-8 rounded-full flex items-center justify-center mr-4 flex-shrink-0`}>
                {message.role === 'system' ? (
                  <Bot className="w-5 h-5" />
                ) : (
                  <User className="w-5 h-5 text-gray-700" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium mb-1">
                  {message.role === 'system' ? 'MusicMate' : 'You'}
                </p>
                <div className="prose">
                  <p>{message.content}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
        {/* Invisible element for scrolling to the end of messages with padding to ensure it's visible */}
        <div ref={messagesEndRef} className={isDemo && !query ? undefined : "py-8"} />
        
        {/* Loading indicator */}
        {searchQuery.isLoading && isSearching && (
          <div className="flex bg-gray-50 border-b border-t border-gray-100 py-6">
            <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 flex">
              <div className="bg-primary text-white w-8 h-8 rounded-full flex items-center justify-center mr-4 flex-shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium mb-2">MusicMate</p>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 bg-primary/30 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="h-3 w-3 bg-primary/30 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="h-3 w-3 bg-primary/30 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Search results in an assistant-style message */}
        {shownResults && (
          <div className="flex bg-gray-50 border-b border-t border-gray-100 py-6">
            <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 flex">
              <div className="bg-primary text-white w-8 h-8 rounded-full flex items-center justify-center mr-4 flex-shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium mb-2">MusicMate</p>
                {renderSearchResultsInMessage(shownResults)}
              </div>
            </div>
          </div>
        )}
        
        {/* Removing Clear Conversation button from here - it will be moved to next to search bar */}
      </div>
    );
  };
  
  return (
    <div className="w-full h-full">
      <div id="conversation-scroll-container" className="h-full overflow-y-auto pb-4">
        {renderMessages()}
        
        {searchQuery.isError && (
          <div className="flex bg-red-50 border-b border-t border-red-100 py-6">
            <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 flex">
              <div className="bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center mr-4 flex-shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium mb-2 text-red-800">Error</p>
                <p className="text-red-600">
                  Sorry, there was an error searching Spotify. Please try again.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}