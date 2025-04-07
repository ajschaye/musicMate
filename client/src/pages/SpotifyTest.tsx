import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Link } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import SpotifyLoginButton from '@/components/SpotifyLoginButton';

export default function SpotifyTest() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [config, setConfig] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('/api/auth/test');
        if (!response.ok) {
          throw new Error('Failed to fetch Spotify config');
        }
        const data = await response.json();
        setConfig(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setIsLoading(false);
      }
    };

    fetchConfig();
  }, []);

  const handleTestLogin = () => {
    // Open Spotify login in a new window as a fallback
    window.open('/api/auth/spotify', '_blank');
  };

  const handleDirectLogin = () => {
    // Try direct navigation
    window.location.href = '/api/auth/spotify';
  };

  const handleFormLogin = () => {
    // Try form submission
    const form = document.createElement('form');
    form.method = 'GET';
    form.action = '/api/auth/spotify';
    document.body.appendChild(form);
    form.submit();
  };

  const handleCopyRedirectUri = () => {
    if (config?.redirect_uri) {
      navigator.clipboard.writeText(config.redirect_uri);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 3000);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Spotify API Configuration Test</h1>
        <Link href="/" className="text-spotify-green hover:underline">
          &larr; Back to Home
        </Link>
      </div>
      
      {/* Important Redirect URI Card */}
      {!isLoading && !error && config?.redirect_uri && (
        <Card className="mb-6 border-yellow-400 bg-yellow-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-yellow-800">⚠️ Important: Redirect URI</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-3">
              The <strong>INVALID_CLIENT</strong> error occurs when the redirect URI in your Spotify 
              Developer Dashboard doesn't match the one used by your application. You need to:
            </p>
            <ol className="list-decimal ml-5 mb-4 space-y-2">
              <li>Go to your <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Spotify Developer Dashboard</a></li>
              <li>Select your application</li>
              <li>Click "Edit Settings"</li>
              <li>Under "Redirect URIs", add the exact URI below:</li>
            </ol>
            <div className="flex items-center gap-2 mb-4">
              <code className="flex-1 bg-gray-800 text-white p-3 rounded text-sm break-all">
                {config.redirect_uri}
              </code>
              <Button 
                onClick={handleCopyRedirectUri}
                variant="outline"
                className="whitespace-nowrap"
              >
                {copySuccess ? '✓ Copied!' : 'Copy URI'}
              </Button>
            </div>
            <p className="text-sm text-yellow-700">
              <strong>Note:</strong> Make sure the URI is added exactly as shown, including the protocol (http/https) and path.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Authentication Status */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Authentication Status</CardTitle>
        </CardHeader>
        <CardContent>
          {authLoading ? (
            <p>Checking authentication status...</p>
          ) : isAuthenticated ? (
            <div className="space-y-2">
              <p className="text-green-600 font-medium">✅ Authenticated with Spotify</p>
              <div className="bg-gray-100 p-4 rounded">
                <p><strong>User ID:</strong> {user?.id}</p>
                <p><strong>Username:</strong> {user?.username}</p>
                <p><strong>Display Name:</strong> {user?.displayName || "N/A"}</p>
                <p><strong>Spotify ID:</strong> {user?.spotifyId || "N/A"}</p>
                {user?.profileImageUrl && (
                  <div className="mt-2">
                    <img 
                      src={user.profileImageUrl} 
                      alt="Profile" 
                      className="w-16 h-16 rounded-full"
                    />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <p className="text-red-600 font-medium mb-4">❌ Not authenticated with Spotify</p>
              <SpotifyLoginButton className="w-full" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* API Configuration */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Spotify API Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p>Loading configuration...</p>
          ) : error ? (
            <p className="text-red-500">Error: {error}</p>
          ) : (
            <pre className="bg-gray-100 p-4 rounded overflow-auto">
              {JSON.stringify(config, null, 2)}
            </pre>
          )}
        </CardContent>
        <CardFooter className="flex flex-wrap gap-2">
          <Button 
            onClick={handleDirectLogin} 
            variant="default"
            className="bg-spotify-green hover:bg-spotify-green/90 text-white"
          >
            Direct Login
          </Button>
          <Button 
            onClick={handleFormLogin} 
            variant="outline"
          >
            Form Login
          </Button>
          <Button 
            onClick={handleTestLogin} 
            variant="secondary"
          >
            New Window Login
          </Button>
        </CardFooter>
      </Card>

      {/* Troubleshooting Tips */}
      <Card>
        <CardHeader>
          <CardTitle>Troubleshooting Tips</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc pl-5 space-y-2">
            <li>Make sure your Spotify API credentials (Client ID and Client Secret) are correctly set in your environment.</li>
            <li>The redirect URI must <strong>exactly match</strong> what's configured in your Spotify Developer Dashboard.</li>
            <li>Try clearing your browser cookies if you're having persistent issues.</li>
            <li>Check the server logs for more detailed error information.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}