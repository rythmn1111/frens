# Video Meet - WebRTC Video Conferencing App

A Google Meet-like video conferencing application built with Next.js, WebRTC, and Socket.IO. Connect with friends and colleagues through secure peer-to-peer video calls.

## Features

- 🎥 **Real-time Video Conferencing** - Connect multiple participants in a single room
- 🎤 **Audio Controls** - Mute/unmute your microphone
- 📹 **Video Controls** - Turn your camera on/off
- 🖥️ **Screen Sharing** - Share your screen with other participants
- 🎨 **Modern UI** - Beautiful, responsive interface with Tailwind CSS
- 🔒 **Peer-to-Peer** - Direct connections between participants using WebRTC
- 📱 **Responsive Design** - Works on desktop and mobile devices

## Tech Stack

- **Next.js 16** - React framework
- **TypeScript** - Type safety
- **WebRTC** - Peer-to-peer video/audio communication
- **Socket.IO** - Real-time signaling server
- **Tailwind CSS** - Styling

## Getting Started

### Prerequisites

- Node.js 18+ or Bun
- A modern browser with WebRTC support (Chrome, Firefox, Safari, Edge)

### Installation

1. Install dependencies:

```bash
bun install
# or
npm install
```

2. Run the development server:

```bash
bun dev
# or
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

## How to Use

1. **Create a Meeting**: Click "Create New Meeting" to generate a new room
2. **Join a Meeting**: Enter a room ID and click "Join Meeting"
3. **Share Room ID**: Share the room ID with others to invite them
4. **Controls**:
   - 🎤 Toggle microphone (mute/unmute)
   - 📹 Toggle camera (on/off)
   - 🖥️ Share screen
   - 📞 Leave call

## Architecture

- **Signaling Server** (`server.js`) - Handles WebSocket connections for WebRTC signaling
- **WebRTC Hook** (`src/hooks/useWebRTC.ts`) - Manages peer connections and media streams
- **Video Components** - Reusable components for video participants and controls
- **Room Management** - Dynamic room creation and participant management

## WebRTC Flow

1. User joins a room via Socket.IO
2. Signaling server notifies existing participants
3. Peer connections are established between all participants
4. Media streams (video/audio) are exchanged via WebRTC
5. Participants can control their media and share screens

## Browser Permissions

The app requires the following browser permissions:
- **Camera** - For video streaming
- **Microphone** - For audio streaming
- **Screen** - For screen sharing (optional)

## Development

The app uses a custom server (`server.js`) that combines Next.js with Socket.IO for WebRTC signaling. The server handles:
- Room management
- WebRTC offer/answer exchange
- ICE candidate exchange
- Participant join/leave events

## Production Deployment

For production, make sure to:
1. Set up proper STUN/TURN servers for NAT traversal
2. Use HTTPS (required for WebRTC in production)
3. Configure environment variables if needed
4. Deploy the custom server along with Next.js

## Limitations

- Currently uses free STUN servers (Google's public STUN)
- For production, consider setting up your own TURN server for better connectivity
- Maximum participants may be limited by browser/network capabilities

## License

MIT
