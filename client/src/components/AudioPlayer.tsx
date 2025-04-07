import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { Slider } from '@/components/ui/slider';

interface SpotifyTrack {
  id: string;
  name: string;
  type: 'track';
  album: {
    images: {
      url: string;
      height: number;
      width: number;
    }[];
    name: string;
  };
  artists: {
    id: string;
    name: string;
  }[];
  preview_url: string | null;
  external_urls: {
    spotify: string;
  };
}

interface AudioPlayerProps {
  track: SpotifyTrack | null;
  onClose: () => void;
}

export default function AudioPlayer({ track, onClose }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio element
  useEffect(() => {
    console.log("Track in AudioPlayer:", track);
    console.log("Preview URL:", track?.preview_url);
    
    if (track?.preview_url) {
      if (audioRef.current) {
        console.log("Setting audio source to:", track.preview_url);
        audioRef.current.src = track.preview_url;
        audioRef.current.volume = volume;
        audioRef.current.load();
        setIsPlaying(true);
        audioRef.current.play().catch(error => {
          console.error("Error playing audio:", error);
          setIsPlaying(false);
        });
      } else {
        console.error("Audio reference is not available");
      }
    } else {
      console.warn("No preview URL available for this track");
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    };
  }, [track]);

  // Handle play/pause toggle
  const togglePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(error => {
          console.error("Error playing audio:", error);
        });
      }
      setIsPlaying(!isPlaying);
    }
  };

  // Handle audio time update
  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration);
    }
  };

  // Handle seeking
  const handleSeek = (value: number[]) => {
    if (audioRef.current) {
      const newTime = value[0];
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  // Handle volume change
  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
    // If the volume is set to greater than 0, unmute
    if (newVolume > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  // Handle mute toggle
  const toggleMute = () => {
    if (audioRef.current) {
      const newMuteState = !isMuted;
      audioRef.current.muted = newMuteState;
      setIsMuted(newMuteState);
    }
  };

  // Format time (seconds) to MM:SS
  const formatTime = (time: number) => {
    if (isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Get album image for display
  const getImage = () => {
    if (!track || !track.album.images || track.album.images.length === 0) {
      return 'https://via.placeholder.com/64?text=No+Image';
    }
    
    // Get smallest image for better performance
    const sortedImages = [...track.album.images].sort((a, b) => a.height - b.height);
    return sortedImages[0].url;
  };

  // Handle audio ended
  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
  };

  // If no track or no preview_url, show message
  if (!track || !track.preview_url) {
    return (
      <Card className="fixed bottom-0 left-0 right-0 p-4 z-10 bg-white border-t">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            {track && track.album && track.album.images && track.album.images.length > 0 && (
              <img 
                src={getImage()} 
                alt={track.name}
                className="w-12 h-12 rounded mr-3"
              />
            )}
            <div>
              <p className="text-md font-medium">
                {track ? track.name : "No track selected"}
              </p>
              <p className="text-sm text-gray-500">
                {track ? (
                  <>
                    {track.artists.map(artist => artist.name).join(', ')}
                    <br/>
                    <span className="text-yellow-600">
                      Preview not available. Try opening in Spotify.
                    </span>
                  </>
                ) : (
                  "Please select a track to play"
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {track && (
              <Button 
                size="sm" 
                variant="default"
                onClick={() => window.open(track.external_urls.spotify, '_blank')}
              >
                Open in Spotify
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="fixed bottom-0 left-0 right-0 p-4 z-10 bg-white border-t">
      <audio 
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onLoadedMetadata={handleTimeUpdate}
      />
      
      <div className="flex flex-col space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <img 
              src={getImage()} 
              alt={track.name}
              className="w-12 h-12 rounded mr-3"
            />
            <div>
              <p className="text-md font-medium">{track.name}</p>
              <p className="text-sm text-gray-500">
                {track.artists.map(artist => artist.name).join(', ')}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <div onClick={toggleMute} className="cursor-pointer">
              {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </div>
            <div className="w-20">
              <Slider 
                value={[volume]} 
                min={0} 
                max={1} 
                step={0.01} 
                onValueChange={handleVolumeChange} 
              />
            </div>
            
            <Button size="sm" variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
        
        <div className="flex items-center justify-between mt-2">
          <div className="text-xs text-gray-500">
            {formatTime(currentTime)}
          </div>
          
          <div className="flex-1 mx-4">
            <Slider 
              value={[currentTime]} 
              min={0} 
              max={duration || 30} // Default to 30 seconds for preview
              step={0.1} 
              onValueChange={handleSeek} 
            />
          </div>
          
          <div className="text-xs text-gray-500">
            {formatTime(duration)}
          </div>
        </div>
        
        <div className="flex items-center justify-center space-x-4 mt-1">
          <Button 
            size="icon" 
            variant="ghost" 
            className="h-8 w-8" 
            disabled // Disabled for preview
          >
            <SkipBack size={16} />
          </Button>
          
          <Button 
            size="icon" 
            variant="default" 
            className="h-10 w-10 rounded-full" 
            onClick={togglePlayPause}
          >
            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </Button>
          
          <Button 
            size="icon" 
            variant="ghost" 
            className="h-8 w-8" 
            disabled // Disabled for preview
          >
            <SkipForward size={16} />
          </Button>
        </div>
      </div>
    </Card>
  );
}