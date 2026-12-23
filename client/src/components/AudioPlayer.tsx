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
    let replaced = false;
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
          // Choosing another track rejects this one's play(), which says nothing about the new one
          if (replaced) return;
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
      replaced = true;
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
      <div className="py-3 px-4 max-h-20 overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center flex-grow overflow-hidden">
            {track && track.album && track.album.images && track.album.images.length > 0 && (
              <img 
                src={getImage()} 
                alt={track.name}
                className="w-12 h-12 rounded mr-3 bg-gray-100 flex-shrink-0"
              />
            )}
            <div className="min-w-0 overflow-hidden">
              <p className="text-md font-medium truncate">
                {track ? track.name : "No track selected"}
              </p>
              <p className="text-sm text-gray-500 truncate">
                {track ? (
                  <>
                    {track.artists.map(artist => artist.name).join(', ')}
                    <span className="text-yellow-600 ml-1">
                      (No preview available)
                    </span>
                  </>
                ) : (
                  "Please select a track to play"
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center ml-2">
            {track && (
              <Button 
                size="sm" 
                variant="default"
                onClick={() => window.open(track.external_urls.spotify, '_blank')}
                className="mr-2"
              >
                Open in Spotify
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-3 px-4 max-h-20 overflow-hidden">
      <audio 
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onLoadedMetadata={handleTimeUpdate}
      />
      
      <div className="flex items-center justify-between">
        <div className="flex items-center flex-grow overflow-hidden">
          <img 
            src={getImage()} 
            alt={track.name}
            className="w-12 h-12 rounded mr-3 bg-gray-100 flex-shrink-0"
          />
          <div className="min-w-0 overflow-hidden">
            <p className="text-md font-medium truncate">{track.name}</p>
            <p className="text-sm text-gray-500 truncate">
              {track.artists.map(artist => artist.name).join(', ')}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 ml-2">
          <Button 
            size="icon" 
            variant="ghost" 
            className="h-8 w-8 hidden sm:flex" 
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
            className="h-8 w-8 hidden sm:flex" 
            disabled // Disabled for preview
          >
            <SkipForward size={16} />
          </Button>
          
          <Button 
            size="sm" 
            variant="outline" 
            onClick={onClose} 
            className="ml-2"
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}