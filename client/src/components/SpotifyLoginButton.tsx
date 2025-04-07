import { Button } from '@/components/ui/button';
import SpotifyLogo from '@/components/SpotifyLogo';
import { useAuth } from '@/hooks/use-auth';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { UserIcon, LogOutIcon } from 'lucide-react';

interface SpotifyLoginButtonProps {
  className?: string;
}

export default function SpotifyLoginButton({ className }: SpotifyLoginButtonProps) {
  const { isAuthenticated, user, logout } = useAuth();
  
  if (isAuthenticated && user) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="outline" 
            className={`flex items-center ${className}`}
          >
            {user.profileImageUrl ? (
              <img 
                src={user.profileImageUrl} 
                alt="Profile" 
                className="w-5 h-5 rounded-full mr-2"
              />
            ) : (
              <UserIcon className="w-4 h-4 mr-2" />
            )}
            {user.displayName || user.username}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className="text-sm opacity-70">
            Signed in as {user.displayName || user.username}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => logout()}>
            <LogOutIcon className="w-4 h-4 mr-2" />
            Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
  
  const handleLogin = () => {
    console.log('Login button clicked');
    // Try direct form submission as a workaround
    const form = document.createElement('form');
    form.method = 'GET';
    form.action = '/api/auth/spotify';
    document.body.appendChild(form);
    form.submit();
  };

  return (
    <Button 
      onClick={handleLogin}
      className={`bg-spotify-green hover:bg-spotify-green/90 text-white ${className}`}
    >
      <SpotifyLogo className="mr-2 h-4 w-4" />
      Login with Spotify
    </Button>
  );
}