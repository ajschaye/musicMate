import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Play, User, Disc, ListMusic, Plus, ExternalLink } from 'lucide-react';

// Define types for the Spotify API response objects
interface SpotifyImage {
  url: string;
  height: number;
  width: number;
}

interface SpotifyArtist {
  id: string;
  name: string;
  type: 'artist';
  images?: SpotifyImage[];
  external_urls: {
    spotify: string;
  };
}

interface SpotifyTrack {
  id: string;
  name: string;
  type: 'track';
  album: {
    images: SpotifyImage[];
    name: string;
  };
  artists: SpotifyArtist[];
  preview_url: string | null;
  external_urls: {
    spotify: string;
  };
}

interface SpotifyAlbum {
  id: string;
  name: string;
  type: 'album';
  artists: SpotifyArtist[];
  images: SpotifyImage[];
  external_urls: {
    spotify: string;
  };
}

interface SpotifyPlaylist {
  id: string;
  name: string;
  type: 'playlist';
  owner: {
    display_name: string;
  };
  images: SpotifyImage[];
  external_urls: {
    spotify: string;
  };
}

// Define the props for our component
interface SearchResultsProps {
  query: string;
  results: {
    tracks: SpotifyTrack[];
    artists: SpotifyArtist[];
    albums: SpotifyAlbum[];
    playlists: SpotifyPlaylist[];
  };
  isLoading?: boolean;
  heading?: string;
  onPlay?: (item: SpotifyTrack | SpotifyAlbum | SpotifyPlaylist) => void;
}

export default function SearchResults({ 
  query, 
  results, 
  isLoading = false,
  heading = `Here's what I found for "${query}"`,
  onPlay
}: SearchResultsProps) {
  const { toast } = useToast();
  const [activeCategory, setActiveCategory] = useState<'tracks' | 'artists' | 'albums' | 'playlists'>('tracks');
  
  // Helper function to get the most appropriate image
  const getImage = (images: SpotifyImage[] | undefined, size: 'small' | 'medium' | 'large' = 'medium') => {
    if (!images || images.length === 0) {
      return '/default-cover.jpg'; // Fallback image
    }
    
    if (size === 'small') {
      return images[images.length - 1]?.url || images[0].url;
    } else if (size === 'large') {
      return images[0].url;
    }
    
    // For medium, try to get the middle image or default to the first
    return images[1]?.url || images[0].url;
  };
  
  // Count total results
  const totalResults = 
    (results.tracks?.length || 0) + 
    (results.artists?.length || 0) + 
    (results.albums?.length || 0) + 
    (results.playlists?.length || 0);
  
  // Handle when no results found
  if (!isLoading && totalResults === 0) {
    return (
      <div className="py-2">
        <p className="text-gray-500">No results found for "{query}"</p>
      </div>
    );
  }
  
  // Handle click on external link
  const handleOpenExternal = (url: string) => {
    // The demo's sample music has no Spotify page
    if (!url) {
      toast({
        title: "Not on Spotify",
        description: "This is sample music. In the full app, this button opens Spotify.",
      });
      return;
    }

    window.open(url, '_blank');
    toast({
      title: "Opening in Spotify",
      description: "The link is opening in a new tab",
    });
  };
  
  // Handle play button click
  const handlePlay = (item: SpotifyTrack | SpotifyAlbum | SpotifyPlaylist) => {
    if (onPlay) {
      onPlay(item);
    } else {
      toast({
        title: "Playing feature coming soon",
        description: "This feature is not yet implemented",
      });
    }
  };
  
  // Determine which category to show
  const showCategory = () => {
    if (activeCategory === 'tracks' && results.tracks?.length) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {results.tracks.slice(0, 6).map(track => (
            <Card key={track.id} className="flex overflow-hidden h-20">
              <img 
                src={getImage(track.album.images, 'small')} 
                alt={track.album.name}
                className="h-full w-20 object-cover"
              />
              <div className="flex-1 p-2 overflow-hidden">
                <div className="flex items-center justify-between">
                  <div className="truncate">
                    <h4 className="font-medium text-sm truncate">{track.name}</h4>
                    <p className="text-xs text-gray-500 truncate">
                      {track.artists.map(a => a.name).join(', ')}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      className="h-7 w-7"
                      onClick={() => handlePlay(track)}
                    >
                      <Play className="h-4 w-4" />
                    </Button>
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      className="h-7 w-7"
                      onClick={() => handleOpenExternal(track.external_urls.spotify)}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      );
    }
    
    if (activeCategory === 'artists' && results.artists?.length) {
      return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {results.artists.slice(0, 8).map(artist => (
            <Card key={artist.id} className="flex flex-col items-center p-3">
              <div className="h-20 w-20 rounded-full overflow-hidden mb-2">
                <img 
                  src={getImage(artist.images, 'medium')} 
                  alt={artist.name}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://via.placeholder.com/80?text=Artist';
                  }}
                />
              </div>
              <h4 className="font-medium text-sm text-center truncate w-full">
                {artist.name}
              </h4>
              <Button 
                variant="outline" 
                size="sm"
                className="mt-2" 
                onClick={() => handleOpenExternal(artist.external_urls.spotify)}
              >
                <User className="h-3 w-3 mr-1" />
                View
              </Button>
            </Card>
          ))}
        </div>
      );
    }
    
    if (activeCategory === 'albums' && results.albums?.length) {
      return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {results.albums.slice(0, 8).map(album => (
            <Card key={album.id} className="flex flex-col overflow-hidden">
              <img 
                src={getImage(album.images, 'medium')} 
                alt={album.name}
                className="h-32 w-full object-cover"
              />
              <div className="p-2">
                <h4 className="font-medium text-sm truncate">{album.name}</h4>
                <p className="text-xs text-gray-500 truncate">
                  {album.artists.map(a => a.name).join(', ')}
                </p>
                <div className="flex gap-1 mt-2">
                  <Button 
                    size="sm" 
                    variant="default" 
                    className="flex-1"
                    onClick={() => handlePlay(album)}
                  >
                    <Play className="h-3 w-3 mr-1" />
                    Play
                  </Button>
                  <Button 
                    size="icon" 
                    variant="outline" 
                    className="h-8 w-8"
                    onClick={() => handleOpenExternal(album.external_urls.spotify)}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      );
    }
    
    if (activeCategory === 'playlists' && results.playlists?.length) {
      return (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {results.playlists.slice(0, 6).map(playlist => (
            <Card key={playlist.id} className="flex flex-col overflow-hidden">
              <img 
                src={getImage(playlist.images, 'medium')} 
                alt={playlist.name}
                className="h-40 w-full object-cover"
              />
              <div className="p-3">
                <h4 className="font-medium truncate">{playlist.name}</h4>
                <p className="text-xs text-gray-500 mb-2">
                  By {playlist.owner.display_name}
                </p>
                <div className="flex gap-1">
                  <Button 
                    size="sm" 
                    variant="default" 
                    className="flex-1"
                    onClick={() => handlePlay(playlist)}
                  >
                    <Play className="h-3 w-3 mr-1" />
                    Play
                  </Button>
                  <Button 
                    size="icon" 
                    variant="outline" 
                    className="h-8 w-8"
                    onClick={() => handleOpenExternal(playlist.external_urls.spotify)}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      );
    }
    
    return (
      <div className="p-4 text-center text-gray-500">
        No results in this category
      </div>
    );
  };
  
  return (
    <div className="rounded-lg overflow-hidden shadow-sm border border-gray-100 bg-white">
      {isLoading ? (
        <div className="p-4 text-center">
          <div className="animate-pulse flex flex-col items-center">
            <div className="h-8 w-8 bg-gray-200 rounded-full mb-4"></div>
            <div className="h-4 w-2/3 bg-gray-200 rounded mb-2"></div>
            <div className="h-4 w-1/3 bg-gray-200 rounded"></div>
          </div>
        </div>
      ) : (
        <>
          <div className="px-4 py-3 border-b bg-gray-50">
            <h3 className="text-sm font-medium">{heading}</h3>
            {/* Removed result count as requested by user */}
          </div>
          
          <div className="flex p-2 gap-1.5 overflow-x-auto bg-gray-50/80 border-b">
            <Badge 
              variant={activeCategory === 'tracks' ? 'default' : 'outline'}
              className="cursor-pointer text-xs"
              onClick={() => setActiveCategory('tracks')}
            >
              <Play className="h-3 w-3 mr-1" />
              Tracks ({results.tracks?.length || 0})
            </Badge>
            <Badge 
              variant={activeCategory === 'artists' ? 'default' : 'outline'}
              className="cursor-pointer text-xs"
              onClick={() => setActiveCategory('artists')}
            >
              <User className="h-3 w-3 mr-1" />
              Artists ({results.artists?.length || 0})
            </Badge>
            <Badge 
              variant={activeCategory === 'albums' ? 'default' : 'outline'}
              className="cursor-pointer text-xs"
              onClick={() => setActiveCategory('albums')}
            >
              <Disc className="h-3 w-3 mr-1" />
              Albums ({results.albums?.length || 0})
            </Badge>
            <Badge 
              variant={activeCategory === 'playlists' ? 'default' : 'outline'} 
              className="cursor-pointer text-xs"
              onClick={() => setActiveCategory('playlists')}
            >
              <ListMusic className="h-3 w-3 mr-1" />
              Playlists ({results.playlists?.length || 0})
            </Badge>
          </div>
          
          <div className="p-3">
            {showCategory()}
          </div>
        </>
      )}
    </div>
  );
}