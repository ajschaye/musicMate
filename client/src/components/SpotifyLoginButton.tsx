import React from 'react';
import { Button } from '@/components/ui/button';
import SpotifyLogo from './SpotifyLogo';
import { cn } from '@/lib/utils';

interface SpotifyLoginButtonProps {
  className?: string;
}

export default function SpotifyLoginButton({ className }: SpotifyLoginButtonProps) {
  const handleLogin = () => {
    // Get the current URL to redirect back after login
    const currentPath = window.location.pathname;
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