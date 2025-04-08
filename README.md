
# Spotify Chat Assistant

A web application that combines Spotify integration with a chat interface.

## Environment Setup

### Required Environment Variables

```env
DATABASE_URL=postgres://your_db_connection_string
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
SPOTIFY_REDIRECT_URI=your_app_url/api/auth/spotify/callback
SPOTIFY_DEFAULT_USER=your_spotify_username
SESSION_SECRET=your_session_secret
```

### Setup Commands

1. Install dependencies:
```bash
npm install
```

2. Initialize database schema:
```bash
npm run db:push
```

## Running the Application

### Development Mode
```bash
npm run dev
```
This will start the development server on port 5000.

### Production Build
```bash
npm run build
npm run start
```

### Type Checking
```bash
npm run check
```

## Features
- Spotify integration for music playback
- Chat interface for music recommendations
- Real-time search results
- Session management
- Database persistence

## Note
Make sure to set up your Spotify Developer account and configure the necessary credentials in your environment variables before running the application.
