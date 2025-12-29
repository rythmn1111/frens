import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { useWebRTC } from '@/hooks/useWebRTC';
import VideoParticipant from '@/components/VideoParticipant';
import VideoControls from '@/components/VideoControls';

export default function MeetRoom() {
  const router = useRouter();
  const { roomId } = router.query;
  const [participantCount, setParticipantCount] = useState(1);

  const {
    localStream,
    remoteStreams,
    isVideoEnabled,
    isAudioEnabled,
    isScreenSharing,
    toggleVideo,
    toggleAudio,
    startScreenShare,
    stopScreenShare,
    leaveCall,
  } = useWebRTC(roomId as string);

  useEffect(() => {
    setParticipantCount(1 + remoteStreams.length);
  }, [remoteStreams.length]);

  const handleLeaveCall = () => {
    leaveCall();
    router.push('/');
  };

  const handleScreenShare = () => {
    if (isScreenSharing) {
      stopScreenShare();
    } else {
      startScreenShare();
    }
  };

  if (!roomId) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-semibold mb-4">Loading room...</h1>
        </div>
      </div>
    );
  }

  const allStreams = localStream ? [localStream, ...remoteStreams] : remoteStreams;
  
  // Calculate grid layout based on participant count
  const getGridLayout = (count: number) => {
    if (count === 1) return { cols: 1, rows: 1 };
    if (count === 2) return { cols: 2, rows: 1 };
    if (count <= 4) return { cols: 2, rows: 2 };
    if (count <= 6) return { cols: 3, rows: 2 };
    if (count <= 9) return { cols: 3, rows: 3 };
    return { cols: 4, rows: Math.ceil(count / 4) };
  };
  
  const { cols, rows } = getGridLayout(participantCount);

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="h-screen flex flex-col">
        {/* Header */}
        <div className="bg-gray-800/50 backdrop-blur-sm px-6 py-4 flex items-center justify-between border-b border-gray-700">
          <div>
            <h1 className="text-xl font-semibold">Meeting Room</h1>
            <p className="text-sm text-gray-400">Room ID: {roomId}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm">{participantCount} participant{participantCount !== 1 ? 's' : ''}</span>
            </div>
          </div>
        </div>

        {/* Video Grid */}
        <div className="flex-1 p-4 overflow-auto">
          {allStreams.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-24 h-24 rounded-full bg-gray-700 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-12 h-12 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 6.553A3 3 0 0118 9v6a1 1 0 01-1 1h-1a1 1 0 01-1-1v-6a1 1 0 00-1.447-.894l-2-1A1 1 0 0110 7v6a1 1 0 01-1 1H8a1 1 0 01-1-1V7a3 3 0 011.553-2.447l2-1A3 3 0 0114 4v1.586l1.553-1.033z" />
                  </svg>
                </div>
                <p className="text-gray-400">Waiting for participants...</p>
              </div>
            </div>
          ) : (
            <div
              className="h-full grid gap-4 p-2"
              style={{
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
              }}
            >
              {localStream && (
                <VideoParticipant stream={localStream} isLocal name="You" />
              )}
              {remoteStreams.map((stream, index) => (
                <VideoParticipant
                  key={index}
                  stream={stream}
                  name={`Participant ${index + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Controls */}
        {localStream && (
          <VideoControls
            isVideoEnabled={isVideoEnabled}
            isAudioEnabled={isAudioEnabled}
            isScreenSharing={isScreenSharing}
            onToggleVideo={toggleVideo}
            onToggleAudio={toggleAudio}
            onScreenShare={handleScreenShare}
            onLeaveCall={handleLeaveCall}
          />
        )}
      </div>
    </div>
  );
}

