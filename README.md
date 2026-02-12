# Discord Clone MVP

A real-time chat application inspired by Discord, featuring text channels, voice channels with WebRTC, servers, user authentication, and online presence tracking.

## Tech Stack

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + Zustand
- **Backend:** Node.js + Express + Socket.IO
- **Voice Chat:** WebRTC (peer-to-peer) with Socket.IO signaling
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** JWT (access + refresh tokens) + bcrypt

## Features

- User registration and login with JWT authentication
- Create and join servers via invite codes
- Text channels with real-time messaging and typing indicators
- Voice channels with WebRTC peer-to-peer audio
- Mute/deafen controls and speaking indicators
- Online/offline presence tracking
- Member list with role indicators (Owner/Admin/Member)
- Dark theme UI matching Discord's aesthetic

## Prerequisites

- Node.js 20+
- PostgreSQL database running locally (or update the connection string)

## Getting Started

### 1. Database Setup

Make sure PostgreSQL is running, then create a database:

```sql
CREATE DATABASE discord_clone;
```

### 2. Server Setup

```bash
cd server

# Install dependencies
npm install

# Configure environment (edit .env if needed)
# Default: postgresql://postgres:postgres@localhost:5432/discord_clone

# Run database migrations
npx prisma migrate dev --name init

# Start the development server
npm run dev
```

The server runs on `http://localhost:3001`.

### 3. Client Setup

```bash
cd client

# Install dependencies
npm install

# Start the development server
npm run dev
```

The client runs on `http://localhost:5173`.

### 4. Using the App

1. Open `http://localhost:5173` in your browser
2. Register a new account
3. Create a server (it auto-creates a text and voice channel)
4. Share the invite code with others to join
5. Start chatting in text channels
6. Click a voice channel to connect with audio

## Project Structure

```
newDC/
├── client/                    # React frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── chat/          # MessageList, MessageInput, MessageItem, ChatArea
│   │   │   ├── layout/        # ServerSidebar, ChannelSidebar, MemberList
│   │   │   ├── modals/        # CreateServer, JoinServer, CreateChannel
│   │   │   └── voice/         # VoiceControls
│   │   ├── hooks/             # useWebRTC
│   │   ├── stores/            # Zustand stores (auth, server, chat, voice)
│   │   ├── pages/             # LoginPage, RegisterPage, HomePage
│   │   └── lib/               # API client, socket client
│   └── ...
├── server/                    # Node.js backend
│   ├── src/
│   │   ├── routes/            # auth, servers, channels, messages
│   │   ├── middleware/        # JWT auth middleware
│   │   ├── socket/            # Socket.IO handlers (chat, voice, presence)
│   │   └── lib/               # Prisma client
│   ├── prisma/
│   │   └── schema.prisma      # Database schema
│   └── ...
└── README.md
```

## Voice Chat Architecture

Voice chat uses WebRTC with a mesh topology (each user connects directly to every other user). Socket.IO serves as the signaling server to exchange SDP offers/answers and ICE candidates. This works well for small groups (up to 6-8 users per channel).

## Environment Variables

Server `.env`:

| Variable | Default | Description |
|---|---|---|
| DATABASE_URL | postgresql://postgres:postgres@localhost:5432/discord_clone | PostgreSQL connection string |
| JWT_SECRET | (set in .env) | Secret for signing JWT access tokens |
| JWT_REFRESH_SECRET | (set in .env) | Secret for signing JWT refresh tokens |
| PORT | 3001 | Server port |
| CLIENT_URL | http://localhost:5173 | Frontend URL for CORS |
