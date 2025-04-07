import { Button } from '@/components/ui/button';
import SpotifyLogo from '@/components/SpotifyLogo';
import { useAuth } from '@/hooks/use-auth';

interface SpotifyLoginButtonProps {
  className?: string;
}

export default function SpotifyLoginButton({ className }: SpotifyLoginButtonProps) {
  const { login, isAuthenticated, user, logout } = useAuth();
  
  if (isAuthenticated && user) {
    return (
      <Button 
        onClick={() => logout()}
        variant="outline" 
        className={className}
      >
        {user.displayName ? `Logout (${user.displayName})` : 'Logout'}
      </Button>
    );
  }
  
  return (
    <Button 
      onClick={() => {
        console.log('Login button clicked');
        login();
      }}
      className={`bg-spotify-green hover:bg-spotify-green/90 text-black ${className}`}
    >
      <SpotifyLogo className="mr-2 h-4 w-4" />
      Login with Spotify
    </Button>
  );
}