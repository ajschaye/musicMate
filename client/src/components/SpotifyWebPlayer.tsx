import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady: () => void;
    Spotify: any;
  }
}

interface SpotifyWebPlayerProps {
  accessToken: string;
  trackUri?: string;
  onClose: () => void;
}

export default function SpotifyWebPlayer({ 
  accessToken, 
  trackUri,
  onClose 
}: SpotifyWebPlayerProps) {
  const [player, setPlayer] = useState<any>(null);
  const [isPaused, setIsPaused] = useState(true);
  const [isActive, setIsActive] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<any>(null);
  const [deviceId, setDeviceId] = useState('');
  const [volume, setVolume] = useState(0.5);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  
  // Load Spotify Web Playback SDK script
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://sdk.scdn.co/spotify-player.js";
    script.async = true;

    document.body.appendChild(script);

    window.onSpotifyWebPlaybackSDKReady = () => {
      initializePlayer();
    };

    return () => {
      document.body.removeChild(script);
      if (player) {
        player.disconnect();
      }
    };
  }, []);

  // Initialize the Spotify player
  const initializePlayer = () => {
    console.log("Initializing Spotify Web Player with token:", accessToken.substring(0, 10) + "...");
    const newPlayer = new window.Spotify.Player({
      name: 'MusicMate Web Player',
      getOAuthToken: (cb: (token: string) => void) => {
        cb(accessToken);
      },
      volume: volume
    });

    // Error handling
    newPlayer.addListener('initialization_error', ({ message }: { message: string }) => {
      console.error('Initialization error:', message);
      setError(`Player initialization failed: ${message}`);
      toast({
        title: "Player Error",
        description: "Failed to initialize the Spotify player. Please try again.",
        variant: "destructive"
      });
    });

    newPlayer.addListener('authentication_error', ({ message }: { message: string }) => {
      console.error('Authentication error:', message);
      setError(`Authentication failed: ${message}`);
      toast({
        title: "Authentication Error",
        description: "Failed to authenticate with Spotify. Please log in again.",
        variant: "destructive"
      });
    });

    newPlayer.addListener('account_error', ({ message }: { message: string }) => {
      console.error('Account error:', message);
      setError(`Account error: ${message}`);
      toast({
        title: "Account Error",
        description: "This feature requires a Spotify Premium account.",
        variant: "destructive"
      });
    });

    newPlayer.addListener('playback_error', ({ message }: { message: string }) => {
      console.error('Playback error:', message);
      setError(`Playback error: ${message}`);
      toast({
        title: "Playback Error",
        description: "There was an error during playback. Please try again.",
        variant: "destructive"
      });
    });

    // Playback status updates
    newPlayer.addListener('player_state_changed', (state: any) => {
      if (!state) {
        return;
      }

      setCurrentTrack(state.track_window.current_track);
      setIsPaused(state.paused);
      
      if (state.track_window.current_track) {
        console.log("Now playing:", state.track_window.current_track.name);
      }
      
      // Get position and duration
      const position = state.position;
      const duration = state.duration;
      console.log(`Position: ${position}, Duration: ${duration}`);
    });

    // Ready
    newPlayer.addListener('ready', ({ device_id }: { device_id: string }) => {
      console.log('Spotify Web Player ready with device ID:', device_id);
      setDeviceId(device_id);
      setIsActive(true);
      setPlayer(newPlayer);
      
      toast({
        title: "Player Ready",
        description: "Spotify player is ready. You can now play full tracks.",
      });
      
      // If we have a track URI, start playback
      if (trackUri) {
        startPlayback(device_id, trackUri);
      }
    });

    // Not ready
    newPlayer.addListener('not_ready', ({ device_id }: { device_id: string }) => {
      console.log('Device has gone offline:', device_id);
      setIsActive(false);
    });

    // Connect to the player
    newPlayer.connect();
  };

  // Start playback for a specific track
  const startPlayback = async (deviceId: string, trackUri: string) => {
    try {
      console.log(`Starting playback for track ${trackUri} on device ${deviceId}`);
      const response = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          uris: [trackUri]
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Failed to start playback:', errorData);
        throw new Error(errorData.error?.message || 'Failed to start playback');
      }
      
      setIsPaused(false);
    } catch (error) {
      console.error('Error starting playback:', error);
      setError(`Playback error: ${error instanceof Error ? error.message : String(error)}`);
      toast({
        title: "Playback Error",
        description: `Failed to start playback: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive"
      });
    }
  };

  // Play a track when trackUri changes
  useEffect(() => {
    if (isActive && deviceId && trackUri) {
      startPlayback(deviceId, trackUri);
    }
  }, [isActive, deviceId, trackUri]);

  // Handle play/pause toggle
  const togglePlay = () => {
    if (player) {
      player.togglePlay();
    }
  };

  // Handle previous track
  const previousTrack = () => {
    if (player) {
      player.previousTrack();
    }
  };

  // Handle next track
  const nextTrack = () => {
    if (player) {
      player.nextTrack();
    }
  };

  // Handle volume change
  const handleVolumeChange = (newVolume: number[]) => {
    const value = newVolume[0];
    setVolume(value);
    if (player) {
      player.setVolume(value);
    }
  };

  // Show error message if there's an error
  if (error) {
    return (
      <Card className="fixed bottom-0 left-0 right-0 p-4 z-10 bg-white border-t shadow-lg">
        <div className="flex flex-col space-y-2">
          <div className="text-red-600 font-medium">Error</div>
          <p className="text-sm">{error}</p>
          <p className="text-sm">
            This feature requires a Spotify Premium account and proper authentication. 
            Please ensure you're logged in with a Premium account.
          </p>
          <div className="flex justify-end mt-2">
            <Button 
              size="sm" 
              variant="outline" 
              onClick={onClose}
            >
              Close
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  // Show loading state while player initializes
  if (!isActive || !currentTrack) {
    return (
      <Card className="fixed bottom-0 left-0 right-0 p-4 z-10 bg-white border-t shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="animate-pulse mr-3 h-12 w-12 rounded bg-gray-200"></div>
            <div>
              <div className="animate-pulse h-4 w-32 bg-gray-200 rounded mb-2"></div>
              <div className="animate-pulse h-3 w-20 bg-gray-200 rounded"></div>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </Card>
    );
  }

  // Render player once it's active and has a track
  return (
    <Card className="fixed bottom-0 left-0 right-0 p-4 z-10 bg-white border-t shadow-lg">
      <div className="flex flex-col space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            {currentTrack.album.images && currentTrack.album.images.length > 0 && (
              <img 
                src={currentTrack.album.images[0].url} 
                alt={currentTrack.album.name}
                className="w-12 h-12 rounded mr-3"
              />
            )}
            <div>
              <p className="text-md font-medium">{currentTrack.name}</p>
              <p className="text-sm text-gray-500">
                {currentTrack.artists.map((artist: any) => artist.name).join(', ')}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className="w-20">
              <Slider 
                value={[volume]} 
                min={0} 
                max={1} 
                step={0.01} 
                onValueChange={(value) => handleVolumeChange(value)} 
              />
            </div>
            
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => window.open(currentTrack.uri, '_blank')}
            >
              <ExternalLink className="h-4 w-4 mr-1" />
              Open
            </Button>
            
            <Button size="sm" variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
        
        <div className="flex items-center justify-center space-x-4 mt-2">
          <Button 
            size="icon" 
            variant="ghost" 
            className="h-8 w-8" 
            onClick={previousTrack}
          >
            <SkipBack size={16} />
          </Button>
          
          <Button 
            size="icon" 
            variant="default" 
            className="h-10 w-10 rounded-full" 
            onClick={togglePlay}
          >
            {isPaused ? <Play size={20} /> : <Pause size={20} />}
          </Button>
          
          <Button 
            size="icon" 
            variant="ghost" 
            className="h-8 w-8" 
            onClick={nextTrack}
          >
            <SkipForward size={16} />
          </Button>
        </div>
      </div>
    </Card>
  );
}