import { useEffect, useRef, useCallback } from 'react';
import { getSocket } from '../lib/socket';
import { useVoiceStore } from '../stores/voiceStore';
import { useAuthStore } from '../stores/authStore';

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

const GATE_ATTACK = 0.01;
const GATE_RELEASE = 0.15;

export function useWebRTC() {
  const peerConnections = useRef<Map<string, RTCPeerConnection>>(new Map());
  const rawMicStream = useRef<MediaStream | null>(null);
  const processedStream = useRef<MediaStream | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const localGainNode = useRef<GainNode | null>(null);
  const analysers = useRef<Map<string, AnalyserNode>>(new Map());

  const { activeChannelId, isMuted, isDeafened, setActiveChannel, setUsers, addUser, removeUser, setSpeaking, setMicLevel, reset } = useVoiceStore();
  const user = useAuthStore((s) => s.user);

  const createPeerConnection = useCallback((targetSocketId: string, targetUserId: string) => {
    const socket = getSocket();
    if (!socket) return null;

    const pc = new RTCPeerConnection(ICE_SERVERS);

    if (processedStream.current) {
      processedStream.current.getTracks().forEach((track) => {
        pc.addTrack(track, processedStream.current!);
      });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('voice:ice-candidate', {
          to: targetSocketId,
          candidate: event.candidate.toJSON(),
        });
      }
    };

    pc.ontrack = (event) => {
      const remoteStream = event.streams[0];
      if (remoteStream) {
        const audio = new Audio();
        audio.srcObject = remoteStream;
        audio.autoplay = true;
        audio.id = `audio-${targetUserId}`;

        const existing = document.getElementById(`audio-${targetUserId}`);
        if (existing) existing.remove();
        document.body.appendChild(audio);

        setupSpeakingDetection(targetUserId, remoteStream);
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        pc.close();
        peerConnections.current.delete(targetSocketId);
      }
    };

    peerConnections.current.set(targetSocketId, pc);
    return pc;
  }, [setSpeaking]);

  // Speaking detection for remote users
  const setupSpeakingDetection = useCallback((userId: string, stream: MediaStream) => {
    if (!audioContext.current) {
      audioContext.current = new AudioContext();
    }

    const source = audioContext.current.createMediaStreamSource(stream);
    const analyser = audioContext.current.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.4;
    source.connect(analyser);
    analysers.current.set(userId, analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let speaking = false;

    const check = () => {
      if (!analysers.current.has(userId)) return;
      analyser.getByteFrequencyData(dataArray);
      const avg = dataArray.reduce((sum, v) => sum + v, 0) / dataArray.length;
      // Use the store sensitivity for remote detection too
      const threshold = useVoiceStore.getState().sensitivity;
      const nowSpeaking = avg > threshold;

      if (nowSpeaking !== speaking) {
        speaking = nowSpeaking;
        setSpeaking(userId, speaking);
      }
      requestAnimationFrame(check);
    };
    check();
  }, [setSpeaking]);

  /**
   * Build a noise-gated audio pipeline:
   *   Raw mic -> AnalyserNode (level detection + mic meter)
   *           -> GainNode (noise gate: 0 when quiet, 1 when speaking)
   *           -> MediaStreamDestination (stream sent to peers)
   */
  const buildNoisGatedStream = useCallback((rawStream: MediaStream, userId: string): MediaStream => {
    if (!audioContext.current) {
      audioContext.current = new AudioContext();
    }
    const ctx = audioContext.current;

    const source = ctx.createMediaStreamSource(rawStream);

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.4;
    analysers.current.set(userId, analyser);

    const gain = ctx.createGain();
    gain.gain.value = 0;
    localGainNode.current = gain;

    source.connect(analyser);
    analyser.connect(gain);

    const destination = ctx.createMediaStreamDestination();
    gain.connect(destination);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let speaking = false;

    const check = () => {
      if (!analysers.current.has(userId)) return;

      analyser.getByteFrequencyData(dataArray);
      const avg = dataArray.reduce((sum, v) => sum + v, 0) / dataArray.length;

      // Read the latest sensitivity from the store each frame
      const threshold = useVoiceStore.getState().sensitivity;

      // Report mic level (scale to 0-100 for the UI meter)
      const level = Math.min(100, Math.round((avg / 80) * 100));
      setMicLevel(level);

      const nowSpeaking = avg > threshold;

      if (nowSpeaking !== speaking) {
        speaking = nowSpeaking;
        setSpeaking(userId, speaking);

        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        if (speaking) {
          gain.gain.setTargetAtTime(1, now, GATE_ATTACK);
        } else {
          gain.gain.setTargetAtTime(0, now, GATE_RELEASE);
        }
      }

      requestAnimationFrame(check);
    };
    check();

    return destination.stream;
  }, [setSpeaking, setMicLevel]);

  // Join a voice channel
  const joinVoiceChannel = useCallback(async (channelId: string) => {
    const socket = getSocket();
    if (!socket || !user) return;

    try {
      rawMicStream.current = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      processedStream.current = buildNoisGatedStream(rawMicStream.current, user.id);

      setActiveChannel(channelId);

      const selfUser = {
        socketId: socket.id!,
        userId: user.id,
        username: user.username,
      };
      addUser(selfUser);

      socket.off('voice:existing-users');
      socket.off('voice:user-joined');
      socket.off('voice:user-left');
      socket.off('voice:offer');
      socket.off('voice:answer');
      socket.off('voice:ice-candidate');

      socket.on('voice:existing-users', async (data: { channelId: string; users: Array<{ socketId: string; userId: string; username: string }> }) => {
        setUsers([selfUser, ...data.users]);

        for (const existingUser of data.users) {
          const pc = createPeerConnection(existingUser.socketId, existingUser.userId);
          if (!pc) continue;

          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('voice:offer', { to: existingUser.socketId, offer });
        }
      });

      socket.on('voice:user-joined', (data: { socketId: string; userId: string; username: string; users: Array<{ socketId: string; userId: string; username: string }> }) => {
        addUser({ socketId: data.socketId, userId: data.userId, username: data.username });
        const allUsers = data.users.some((u) => u.userId === user.id)
          ? data.users
          : [selfUser, ...data.users];
        setUsers(allUsers);
      });

      socket.on('voice:user-left', (data: { userId: string; users: Array<{ socketId: string; userId: string; username: string }> }) => {
        removeUser(data.userId);
        const allUsers = data.users.some((u) => u.userId === user.id)
          ? data.users
          : [selfUser, ...data.users];
        setUsers(allUsers);

        const audioEl = document.getElementById(`audio-${data.userId}`);
        if (audioEl) audioEl.remove();
        analysers.current.delete(data.userId);
      });

      socket.on('voice:offer', async (data: { from: string; userId: string; username: string; offer: RTCSessionDescriptionInit }) => {
        const pc = createPeerConnection(data.from, data.userId);
        if (!pc) return;

        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('voice:answer', { to: data.from, answer });
      });

      socket.on('voice:answer', async (data: { from: string; answer: RTCSessionDescriptionInit }) => {
        const pc = peerConnections.current.get(data.from);
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        }
      });

      socket.on('voice:ice-candidate', async (data: { from: string; candidate: RTCIceCandidateInit }) => {
        const pc = peerConnections.current.get(data.from);
        if (pc) {
          await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        }
      });

      socket.emit('voice:join', { channelId });

    } catch (error) {
      console.error('Failed to join voice channel:', error);
      setActiveChannel(null);
      reset();
    }
  }, [user, createPeerConnection, buildNoisGatedStream, setActiveChannel, setUsers, addUser, removeUser, reset]);

  // Leave voice channel
  const leaveVoiceChannel = useCallback(() => {
    const socket = getSocket();
    if (socket && activeChannelId) {
      socket.emit('voice:leave', { channelId: activeChannelId });
      socket.off('voice:existing-users');
      socket.off('voice:user-joined');
      socket.off('voice:user-left');
      socket.off('voice:offer');
      socket.off('voice:answer');
      socket.off('voice:ice-candidate');
    }

    peerConnections.current.forEach((pc) => pc.close());
    peerConnections.current.clear();

    rawMicStream.current?.getTracks().forEach((t) => t.stop());
    rawMicStream.current = null;
    processedStream.current = null;
    localGainNode.current = null;

    document.querySelectorAll('audio[id^="audio-"]').forEach((el) => el.remove());

    analysers.current.clear();
    if (audioContext.current) {
      audioContext.current.close();
      audioContext.current = null;
    }

    reset();
  }, [activeChannelId, reset]);

  useEffect(() => {
    if (rawMicStream.current) {
      rawMicStream.current.getAudioTracks().forEach((track) => {
        track.enabled = !isMuted;
      });
    }
  }, [isMuted]);

  useEffect(() => {
    document.querySelectorAll<HTMLAudioElement>('audio[id^="audio-"]').forEach((el) => {
      el.muted = isDeafened;
    });
  }, [isDeafened]);

  useEffect(() => {
    return () => {
      leaveVoiceChannel();
    };
  }, []);

  return {
    joinVoiceChannel,
    leaveVoiceChannel,
  };
}
