import { useCallback, useEffect, useRef, useState } from 'react';
import socket from '../utils/socketClient';
import { fetchActiveRooms } from '../api/musicApi';
import { cleanRoomId } from '../lib/utils';
import { useStable } from './useStable';

const dedupeMembers = (list = []) => {
  const map = new Map();
  for (const m of list) {
    const key = m.userId || m.id;
    if (!map.has(key) || m.isHost) map.set(key, m);
  }
  return Array.from(map.values());
};

export function useJamRoom({ playback, userId, username, setUsername, onNotice }) {
  const [isConnected, setConnected] = useState(socket.connected);
  const [roomId, setRoomId] = useState('');
  const [members, setMembers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reactions, setReactions] = useState([]);
  const [activeRooms, setActiveRooms] = useState([]);

  const roomRef = useRef('');
  const seedRef = useRef(null); // host's own queue, pushed into a brand new room
  const { remote, live, syncRef, actions } = playback;

  const refreshRooms = useCallback(async () => {
    const rooms = await fetchActiveRooms();
    setActiveRooms(Array.isArray(rooms) ? rooms : []);
  }, []);

  const resetRoom = () => {
    roomRef.current = '';
    seedRef.current = null;
    setRoomId('');
    setMembers([]);
    setMessages([]);
    window.history.replaceState({}, document.title, window.location.pathname);
    refreshRooms();
  };

  const sendJoin = () => socket.emit('join_room', { roomId: roomRef.current, username, userId });

  const api = useStable({
    join(rawId, { create = false } = {}) {
      const id = cleanRoomId(rawId);
      if (!id) return;
      if (roomRef.current && roomRef.current !== id) {
        socket.emit('leave_room', { roomId: roomRef.current, userId });
      }
      roomRef.current = id;
      const { queue, index, isPlaying, currentTime } = live.current;
      seedRef.current = create && queue.length ? { queue, index, isPlaying, time: currentTime } : null;
      setRoomId(id);
      setMessages([]);
      window.history.replaceState({}, document.title, `?room=${id}`);
      sendJoin();
    },
    leave() {
      socket.emit('leave_room', { roomId: roomRef.current, userId });
      resetRoom();
    },
    /** Re-pull the room's live position (used after the browser blocked autoplay) */
    resync() {
      if (roomRef.current) sendJoin();
    },
    async copyInvite() {
      try {
        await navigator.clipboard.writeText(`${window.location.origin}/?room=${roomRef.current}`);
        onNotice('Invite link copied');
      } catch {
        onNotice(`Couldn't copy. Share the room code: ${roomRef.current}`);
      }
    },
    sendMessage(text) {
      const message = text.trim().slice(0, 500);
      if (message && roomRef.current) {
        socket.emit('send_message', { roomId: roomRef.current, message, username });
      }
    },
    sendReaction(emoji) {
      if (roomRef.current) socket.emit('reaction', { roomId: roomRef.current, emoji });
    },
    rename(name) {
      socket.auth = { userId, username: name };
      socket.emit('save_user_profile', { browserId: userId, username: name });
      if (roomRef.current) {
        socket.emit('update_nickname', { roomId: roomRef.current, username: name, userId });
      }
    },
    refreshRooms,
  });

  // Local player actions -> room
  useEffect(() => {
    syncRef.current = (type, { queue, index, time }) => {
      const id = roomRef.current;
      if (!id) return;
      if (type === 'play') socket.emit('sync_play', { roomId: id, currentTime: time });
      else if (type === 'pause') socket.emit('sync_pause', { roomId: id, currentTime: time });
      else if (type === 'seek') socket.emit('sync_seek', { roomId: id, currentTime: time });
      else if (type === 'track') socket.emit('sync_change_track', { roomId: id, trackIndex: index, playlist: queue });
      else if (type === 'queue') socket.emit('update_queue', { roomId: id, playlist: queue, currentTrackIndex: index });
    };
    return () => { syncRef.current = null; };
  }, [syncRef]);

  const handlers = useStable({
    connect() {
      setConnected(true);
      refreshRooms();
      socket.emit('check_user', { userId, username });
      const fromUrl = cleanRoomId(new URLSearchParams(window.location.search).get('room') || '');
      if (roomRef.current) sendJoin();
      else if (fromUrl) api.join(fromUrl);
    },
    disconnect() { setConnected(false); },
    syncState(data) {
      const state = data?.room || data;
      setMembers(dedupeMembers(state.members));
      setMessages(state.messages || []);

      const seed = seedRef.current;
      if (seed) {
        seedRef.current = null;
        const id = roomRef.current;
        socket.emit('sync_change_track', { roomId: id, trackIndex: seed.index, playlist: seed.queue });
        socket.emit(seed.isPlaying ? 'sync_play' : 'sync_pause', { roomId: id, currentTime: seed.time });
        return;
      }
      remote.state({
        queue: state.playlist,
        index: state.currentTrackIndex || 0,
        isPlaying: Boolean(state.isPlaying),
        time: state.liveTime ?? state.currentTime ?? 0,
      });
    },
    members(list) { setMembers(dedupeMembers(list)); },
    play({ currentTime }) { remote.play(currentTime); },
    pause({ currentTime }) { remote.pause(currentTime); },
    seek({ currentTime }) { remote.seek(currentTime); },
    track({ currentTrackIndex, isPlaying, currentTime }) {
      remote.track({ index: currentTrackIndex, isPlaying, time: currentTime || 0 });
    },
    playlist(list) { remote.queue(list); },
    queueSynced({ playlist, currentTrackIndex }) { remote.queue(playlist, currentTrackIndex); },
    message(msg) {
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    },
    reaction({ id, emoji, name }) {
      setReactions((prev) => [...prev.slice(-14), { id, emoji, name, left: 10 + Math.random() * 80 }]);
      setTimeout(() => setReactions((prev) => prev.filter((r) => r.id !== id)), 2600);
    },
    closed({ message }) {
      actions.pause();
      resetRoom();
      onNotice(message || 'The host ended the room.');
    },
    full({ message }) {
      resetRoom();
      onNotice(message || 'That room is full.');
    },
    assigned({ username: name }) {
      if (name) setUsername(name);
    },
    verified({ userId: confirmed }) {
      if (confirmed) localStorage.setItem('musictogether_uid', confirmed);
    },
  });

  useEffect(() => {
    const events = {
      connect: handlers.connect,
      disconnect: handlers.disconnect,
      connect_error: handlers.disconnect,
      room_sync_state: handlers.syncState,
      members_updated: handlers.members,
      sync_play_state: handlers.play,
      sync_pause_state: handlers.pause,
      sync_seek_state: handlers.seek,
      track_changed: handlers.track,
      playlist_updated: handlers.playlist,
      queue_synced: handlers.queueSynced,
      new_message: handlers.message,
      reaction: handlers.reaction,
      room_closed: handlers.closed,
      room_full: handlers.full,
      username_assigned: handlers.assigned,
      user_verified: handlers.verified,
    };
    Object.entries(events).forEach(([name, fn]) => socket.on(name, fn));
    if (socket.connected) handlers.connect();
    return () => Object.entries(events).forEach(([name, fn]) => socket.off(name, fn));
  }, [handlers]);

  const isHost = members.some((m) => m.id === socket.id && m.isHost);

  return { ...api, isConnected, roomId, isActive: Boolean(roomId), isHost, members, messages, reactions, activeRooms };
}
