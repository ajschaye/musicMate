import React from 'react';
import { Button } from '@/components/ui/button';
import SpotifyLogo from './SpotifyLogo';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { isDemo } from '@/lib/demo';

interface SpotifyLoginButtonProps {
  className?: string;
  onBeforeLogin?: () => void; // New callback for saving state before login
}

export default function SpotifyLoginButton({ className, onBeforeLogin }: SpotifyLoginButtonProps) {
  const { toast } = useToast();
  
  const handleLogin = () => {
    if (isDemo) {
      toast({
        title: "No login needed",
        description: "This demo plays sample music. The full app logs in to Spotify here to play whole songs.",
      });
      return;
    }

    // Save the current messages to localStorage before redirecting
    // We can add a special flag to localStorage
    localStorage.setItem('spotify_auth_in_progress', 'true');
    
    // If there's a callback for saving state before login, call it
    if (onBeforeLogin) {
      onBeforeLogin();
    }
    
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
    console.log("Conversation state will be preserved during login");
    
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
        "bg-[#1DB954] hover:bg-[#1aa34a] text-white font-bold px-3 sm:px-4",
        className
      )}
    >
      <SpotifyLogo className="w-5 h-5 mr-2" />
      Log in with Spotify
    </Button>
  );
}