import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';

export default function SpotifyTest() {
  const [config, setConfig] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-6">Spotify API Configuration Test</h1>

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
        <CardFooter className="flex gap-2">
          <Button 
            onClick={handleDirectLogin} 
            variant="default"
            className="bg-spotify-green hover:bg-spotify-green/90 text-black"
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
    </div>
  );
}