import React from 'react';
import { Button } from '@/components/ui/button';
import SpotifyLogo from './SpotifyLogo';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface SpotifyLoginButtonProps {
  className?: string;
}

export default function SpotifyLoginButton({ className }: SpotifyLoginButtonProps) {
  const { toast } = useToast();
  
  const handleLogin = () => {
    // Show info toast about Spotify Premium
    toast({
      title: "Spotify Login",
      description: "To play full tracks, you'll need a Spotify Premium account. Without Premium, only 30-second previews will be available.",
      duration: 5000
    });
    
    // Get the current URL to redirect back after login
    const currentPath = window.location.pathname;
    
    // Log for debugging
    console.log("Redirecting to Spotify login, will return to:", currentPath);
    
    // Check which callback URL format is being used
    fetch('/api/spotify/token')
      .then(res => {
        // Just making a request to see the URL in logs
        console.log("Made test request to /api/spotify/token");
      })
      .catch(err => {
        console.error("Error making test request:", err);
      });
    
    window.location.href = `/api/spotify/login?returnTo=${encodeURIComponent(currentPath)}`;
  };

  return (
    <Button 
      onClick={handleLogin}
      className={cn(
        "bg-[#1DB954] hover:bg-[#1aa34a] text-white font-bold",
        className
      )}
    >
      <SpotifyLogo className="w-5 h-5 mr-2" />
      Log in with Spotify
    </Button>
  );
}