import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

// Define user type
export interface User {
  id: number;
  username: string;
  displayName?: string;
  email?: string;
  spotifyId?: string;
  profileImageUrl?: string;
}

// Define auth status response type
interface AuthStatusResponse {
  authenticated: boolean;
  user?: User;
}

// Define auth context state
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: () => void;
  logout: () => Promise<void>;
}

// Create context with default values
const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  login: () => {},
  logout: async () => {},
});

// Auth provider component
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  
  // Fetch auth status
  const { data, isLoading } = useQuery({
    queryKey: ['auth', 'status'],
    queryFn: async () => {
      try {
        return await apiRequest<AuthStatusResponse>({
          url: '/api/auth/status',
          method: 'GET',
        });
      } catch (error) {
        console.error('Auth status fetch failed', error);
        return { authenticated: false } as AuthStatusResponse;
      }
    },
    refetchOnWindowFocus: true,
    refetchInterval: 300000, // Refetch every 5 minutes
  });
  
  // Update auth state when data changes
  useEffect(() => {
    if (data) {
      setIsAuthenticated(data.authenticated);
      setUser(data.user || null);
    }
  }, [data]);
  
  // Login function - redirects to Spotify auth
  const login = () => {
    console.log('Initiating Spotify login...');
    try {
      window.location.href = '/api/auth/spotify';
    } catch (error) {
      console.error('Error redirecting to Spotify login:', error);
    }
  };
  
  // Logout function
  const logout = async () => {
    try {
      await apiRequest<void>({
        url: '/api/auth/logout',
        method: 'POST',
      });
      
      // Clear auth data
      setIsAuthenticated(false);
      setUser(null);
      
      // Invalidate auth cache
      await queryClient.invalidateQueries({ 
        queryKey: ['auth']
      });
    } catch (error) {
      console.error('Logout failed', error);
    }
  };
  
  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Auth hook for easy context access
export function useAuth() {
  return useContext(AuthContext);
}