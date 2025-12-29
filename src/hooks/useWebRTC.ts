import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

interface PeerConnection {
  peerConnection: RTCPeerConnection;
  socketId: string;
  stream?: MediaStream;
}

export const useWebRTC = (roomId: string) => {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const peerConnectionsRef = useRef<Map<string, PeerConnection>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);

  const configuration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  };

  const createPeerConnection = useCallback((socketId: string): RTCPeerConnection => {
    const peerConnection = new RTCPeerConnection(configuration);

    // Add local stream tracks to peer connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStreamRef.current!);
      });
    }

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      const [remoteStream] = event.streams;
      setRemoteStreams((prev) => {
        const newMap = new Map(prev);
        newMap.set(socketId, remoteStream);
        return newMap;
      });
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit('ice-candidate', {
          candidate: event.candidate,
          target: socketId,
        });
      }
    };

    peerConnection.onconnectionstatechange = () => {
      console.log(`Connection state with ${socketId}:`, peerConnection.connectionState);
      if (peerConnection.connectionState === 'failed' || peerConnection.connectionState === 'disconnected') {
        setRemoteStreams((prev) => {
          const newMap = new Map(prev);
          newMap.delete(socketId);
          return newMap;
        });
        peerConnectionsRef.current.delete(socketId);
      }
    };

    return peerConnection;
  }, []);

  const createOffer = useCallback(async (socketId: string) => {
    const peerConnection = createPeerConnection(socketId);
    peerConnectionsRef.current.set(socketId, { peerConnection, socketId });

    try {
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);

      socketRef.current?.emit('offer', {
        offer,
        target: socketId,
        roomId,
      });
    } catch (error) {
      console.error('Error creating offer:', error);
    }
  }, [createPeerConnection, roomId]);

  const createAnswer = useCallback(async (socketId: string, offer: RTCSessionDescriptionInit) => {
    const peerConnection = createPeerConnection(socketId);
    peerConnectionsRef.current.set(socketId, { peerConnection, socketId });

    try {
      await peerConnection.setRemoteDescription(offer);
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);

      socketRef.current?.emit('answer', {
        answer,
        target: socketId,
      });
    } catch (error) {
      console.error('Error creating answer:', error);
    }
  }, [createPeerConnection]);

  const handleIceCandidate = useCallback((socketId: string, candidate: RTCIceCandidateInit) => {
    const peerConnection = peerConnectionsRef.current.get(socketId)?.peerConnection;
    if (peerConnection) {
      peerConnection.addIceCandidate(new RTCIceCandidate(candidate)).catch(console.error);
    }
  }, []);

  // Initialize local media stream
  useEffect(() => {
    const initLocalStream = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        localStreamRef.current = stream;
        setLocalStream(stream);
      } catch (error) {
        console.error('Error accessing media devices:', error);
      }
    };

    initLocalStream();

    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Initialize socket connection
  useEffect(() => {
    if (!roomId || typeof window === 'undefined') return;

    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || (typeof window !== 'undefined' ? window.location.origin : ''), {
      path: '/api/socket',
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Connected to signaling server');
      socket.emit('join-room', roomId);
    });

    socket.on('existing-users', (userIds: string[]) => {
      userIds.forEach((userId) => {
        createOffer(userId);
      });
    });

    socket.on('user-joined', (socketId: string) => {
      createOffer(socketId);
    });

    socket.on('offer', async ({ offer, sender }: { offer: RTCSessionDescriptionInit; sender: string }) => {
      await createAnswer(sender, offer);
    });

    socket.on('answer', async ({ answer, sender }: { answer: RTCSessionDescriptionInit; sender: string }) => {
      const peerConnection = peerConnectionsRef.current.get(sender)?.peerConnection;
      if (peerConnection) {
        await peerConnection.setRemoteDescription(answer);
      }
    });

    socket.on('ice-candidate', ({ candidate, sender }: { candidate: RTCIceCandidateInit; sender: string }) => {
      handleIceCandidate(sender, candidate);
    });

    socket.on('user-left', (socketId: string) => {
      const peerConnection = peerConnectionsRef.current.get(socketId);
      if (peerConnection) {
        peerConnection.peerConnection.close();
        peerConnectionsRef.current.delete(socketId);
      }
      setRemoteStreams((prev) => {
        const newMap = new Map(prev);
        newMap.delete(socketId);
        return newMap;
      });
    });

    return () => {
      socket.disconnect();
      peerConnectionsRef.current.forEach(({ peerConnection }) => {
        peerConnection.close();
      });
      peerConnectionsRef.current.clear();
    };
  }, [roomId, createOffer, createAnswer, handleIceCandidate]);

  const toggleVideo = useCallback(() => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoEnabled(videoTrack.enabled);
      }
    }
  }, []);

  const toggleAudio = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioEnabled(audioTrack.enabled);
      }
    }
  }, []);

  const startScreenShare = useCallback(async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      
      screenStreamRef.current = screenStream;

      // Replace video track in all peer connections
      const videoTrack = screenStream.getVideoTracks()[0];
      peerConnectionsRef.current.forEach(({ peerConnection }) => {
        const sender = peerConnection.getSenders().find((s) => s.track?.kind === 'video');
        if (sender && videoTrack) {
          sender.replaceTrack(videoTrack);
        }
      });

      // Update local stream
      if (localStreamRef.current) {
        const audioTrack = localStreamRef.current.getAudioTracks()[0];
        const newStream = new MediaStream([videoTrack, audioTrack]);
        localStreamRef.current = newStream;
        setLocalStream(newStream);
      }

      setIsScreenSharing(true);

      // Stop screen share when user stops sharing
      videoTrack.onended = () => {
        stopScreenShare();
      };
    } catch (error) {
      console.error('Error starting screen share:', error);
    }
  }, []);

  const stopScreenShare = useCallback(async () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
    }

    // Get camera stream back
    try {
      const cameraStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });

      const videoTrack = cameraStream.getVideoTracks()[0];
      
      // Replace video track in all peer connections
      peerConnectionsRef.current.forEach(({ peerConnection }) => {
        const sender = peerConnection.getSenders().find((s) => s.track?.kind === 'video');
        if (sender && videoTrack) {
          sender.replaceTrack(videoTrack);
        }
      });

      // Update local stream
      if (localStreamRef.current) {
        const audioTrack = localStreamRef.current.getAudioTracks()[0];
        const newStream = new MediaStream([videoTrack, audioTrack]);
        localStreamRef.current = newStream;
        setLocalStream(newStream);
      }

      cameraStream.getTracks().forEach((track) => {
        if (track.kind === 'video') {
          // Keep video track, but stop the temporary stream's audio
        } else {
          track.stop();
        }
      });

      setIsScreenSharing(false);
    } catch (error) {
      console.error('Error stopping screen share:', error);
    }
  }, []);

  const leaveCall = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    peerConnectionsRef.current.forEach(({ peerConnection }) => {
      peerConnection.close();
    });
    socketRef.current?.disconnect();
  }, []);

  return {
    localStream,
    remoteStreams: Array.from(remoteStreams.values()),
    isVideoEnabled,
    isAudioEnabled,
    isScreenSharing,
    toggleVideo,
    toggleAudio,
    startScreenShare,
    stopScreenShare,
    leaveCall,
  };
};

