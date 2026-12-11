import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Send,
  Video,
  VideoOff,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { liveInterviewApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { createAuthenticatedStompClient } from '../utils/stompClient';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';

const ICE_CONFIG = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export default function LiveInterviewRoomPage() {
  const { roomCode } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [roomInfo, setRoomInfo] = useState(null);
  const [connState, setConnState] = useState('Connecting...');
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const peerRef = useRef(null);
  const stompRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function initLiveRoom() {
      try {
        // 1. Verify JWT ownership on server before opening camera or WebSocket.
        const authorizedRoom = await liveInterviewApi.joinRoom(roomCode);
        if (!active) return;
        setRoomInfo(authorizedRoom);

        // 2. Acquire local camera + microphone stream (fallback gracefully if device missing).
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
          });
          localStreamRef.current = stream;
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
          }
        } catch {
          toast.error('Camera/microphone unavailable — joined room in audio/chat fallback mode');
        }

        // 3. Create RTCPeerConnection with public Google STUN server.
        const pc = new RTCPeerConnection(ICE_CONFIG);
        peerRef.current = pc;

        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach((track) => {
            pc.addTrack(track, localStreamRef.current);
          });
        }

        pc.ontrack = (event) => {
          if (remoteVideoRef.current && event.streams?.[0]) {
            remoteVideoRef.current.srcObject = event.streams[0];
            setConnState('Live Connected');
          }
        };

        pc.oniceconnectionstatechange = () => {
          const state = pc.iceConnectionState;
          if (state === 'connected' || state === 'completed') setConnState('Live Connected');
          else if (state === 'disconnected' || state === 'failed') setConnState('Peer Disconnected');
        };

        pc.onicecandidate = (event) => {
          if (event.candidate && stompRef.current?.connected) {
            stompRef.current.publish({
              destination: `/app/live/${roomCode}/signal`,
              body: JSON.stringify({ type: 'ICE', candidate: event.candidate }),
            });
          }
        };

        // 4. Connect authenticated STOMP over WebSocket at /ws for signaling and side chat.
        const client = createAuthenticatedStompClient({
          onConnect: (stomp) => {
            setConnState('Waiting for participant...');
            stomp.subscribe(`/topic/live/${roomCode}`, async (msg) => {
              const signal = JSON.parse(msg.body);
              const fromSelf = signal.senderEmail === user?.email;

              if (signal.type === 'CHAT') {
                setChatMessages((prev) => [...prev, signal]);
                return;
              }
              if (fromSelf) return;

              try {
                if (signal.type === 'JOIN') {
                  setConnState('Negotiating WebRTC...');
                  const offer = await pc.createOffer();
                  await pc.setLocalDescription(offer);
                  stomp.publish({
                    destination: `/app/live/${roomCode}/signal`,
                    body: JSON.stringify({ type: 'OFFER', sdp: pc.localDescription }),
                  });
                } else if (signal.type === 'OFFER' && signal.sdp) {
                  await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
                  const answer = await pc.createAnswer();
                  await pc.setLocalDescription(answer);
                  stomp.publish({
                    destination: `/app/live/${roomCode}/signal`,
                    body: JSON.stringify({ type: 'ANSWER', sdp: pc.localDescription }),
                  });
                  setConnState('Live Connected');
                } else if (signal.type === 'ANSWER' && signal.sdp) {
                  await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
                  setConnState('Live Connected');
                } else if (signal.type === 'ICE' && signal.candidate) {
                  await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
                } else if (signal.type === 'LEAVE') {
                  setConnState('Participant left');
                  toast('Other participant left the call');
                }
              } catch {
                // Ignore duplicate SDP state races during rapid reconnects.
              }
            });

            stomp.publish({
              destination: `/app/live/${roomCode}/signal`,
              body: JSON.stringify({ type: 'JOIN' }),
            });
          },
          onDisconnect: () => setConnState('Reconnecting...'),
        });

        stompRef.current = client;
        client.activate();
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Unauthorized or invalid live interview room'));
        navigate('/interviews');
      }
    }

    initLiveRoom();

    return () => {
      active = false;
      if (stompRef.current?.connected) {
        try {
          stompRef.current.publish({
            destination: `/app/live/${roomCode}/signal`,
            body: JSON.stringify({ type: 'LEAVE' }),
          });
        } catch {}
      }
      stompRef.current?.deactivate();
      peerRef.current?.close();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [navigate, roomCode, user?.email]);

  const toggleMute = () => {
    if (!localStreamRef.current) return;
    localStreamRef.current.getAudioTracks().forEach((t) => {
      t.enabled = muted;
    });
    setMuted((m) => !m);
  };

  const toggleCamera = () => {
    if (!localStreamRef.current) return;
    localStreamRef.current.getVideoTracks().forEach((t) => {
      t.enabled = camOff;
    });
    setCamOff((c) => !c);
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !stompRef.current?.connected) return;
    stompRef.current.publish({
      destination: `/app/live/${roomCode}/signal`,
      body: JSON.stringify({ type: 'CHAT', text: chatInput.trim() }),
    });
    setChatInput('');
  };

  const handleEndCall = async () => {
    try {
      await liveInterviewApi.endRoom(roomCode);
    } catch {}
    toast.success('Live interview call ended');
    navigate('/interviews');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Top Room Status Strip */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              {roomInfo?.jobTitle || 'Live Interview Room'}
            </h1>
            <Badge variant={connState === 'Live Connected' ? 'emerald' : 'amber'}>
              <Radio className="w-3 h-3" />
              {connState}
            </Badge>
          </div>
          {roomInfo && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {roomInfo.companyName} • {roomInfo.recruiterName} ↔ {roomInfo.candidateName} • Room{' '}
              <span className="font-mono">{roomCode}</span>
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={muted ? 'danger' : 'outline'}
            size="sm"
            icon={muted ? MicOff : Mic}
            onClick={toggleMute}
          >
            {muted ? 'Unmute' : 'Mute'}
          </Button>
          <Button
            variant={camOff ? 'danger' : 'outline'}
            size="sm"
            icon={camOff ? VideoOff : Video}
            onClick={toggleCamera}
          >
            {camOff ? 'Cam Off' : 'Cam On'}
          </Button>
          <Button variant="danger" size="sm" icon={PhoneOff} onClick={handleEndCall}>
            End Call
          </Button>
        </div>
      </Card>

      {/* Main Video Feeds + Side Text Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Remote Participant Video */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video border border-slate-800 flex items-center justify-center">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-slate-900/80 text-white text-xs font-semibold">
              Remote Participant
            </span>
          </div>

          {/* Local Self Video */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video border border-slate-800 flex items-center justify-center">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-indigo-600/90 text-white text-xs font-semibold">
              You ({user?.fullName})
            </span>
          </div>
        </div>

        {/* Side Text-Chat Panel */}
        <Card className="lg:col-span-4 p-4 flex flex-col h-[420px]">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-indigo-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Room Side Chat
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto py-3 space-y-2.5 text-xs">
            {chatMessages.length === 0 ? (
              <p className="text-slate-400 text-center py-8">
                Share links, code snippets, or quick notes here during the call.
              </p>
            ) : (
              chatMessages.map((m, idx) => {
                const mine = m.senderEmail === user?.email;
                return (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-xl max-w-[85%] ${
                      mine
                        ? 'ml-auto bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <p className="text-[10px] font-bold opacity-80 mb-0.5">{m.senderName}</p>
                    <p>{m.text}</p>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendChat} className="pt-2 flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Message participant..."
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
            />
            <Button type="submit" variant="primary" size="sm" icon={Send}>
              Send
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
