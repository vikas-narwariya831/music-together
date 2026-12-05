import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play, SkipForward, Shuffle, Radio, ListMusic, Moon, SunMoon, Heart, Link2, Keyboard, UserRound, Maximize2, SlidersHorizontal, Sparkles,
} from 'lucide-react';

import { saveUserProfileToDB, fetchUserProfileFromDB } from './api/musicApi';
import { getOrCreateUserId, getStoredUsername } from './utils/socketClient';
import { isLite, trackKey } from './lib/utils';

import { usePlayback } from './hooks/usePlayback';
import { useJamRoom } from './hooks/useJamRoom';
import { useLibrary } from './hooks/useLibrary';
import { useStored } from './hooks/useStored';
import { useStable } from './hooks/useStable';
import { useMusicSearch, useTrending } from './hooks/useMusicSearch';
import { useArtworkColor } from './hooks/useArtworkColor';
import { useMediaSession } from './hooks/useMediaSession';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useAudioAnalyser } from './hooks/useAudioAnalyser';
import { useListeningStats } from './hooks/useListeningStats';
import { useDocumentTitle } from './hooks/useDocumentTitle';

import YouTubeAudioBridge from './components/YouTubeAudioBridge';
import { Sidebar, MobileNav } from './components/Navigation';
import PlayerBar from './components/Player';
import NowPlaying from './components/NowPlaying';
import MoodMode from './components/MoodMode';
import Visualizer from './components/Visualizer';
import SidePanel from './components/SidePanel';
import CommandPalette from './components/CommandPalette';
import { NameDialog, PlaylistDialog, AddLinkDialog, SleepDialog, ShortcutsDialog, TasteDialog } from './components/Dialogs';
import HomeView from './views/HomeView';
import SearchView from './views/SearchView';
import PlaylistView, { LibraryHome } from './views/LibraryView';

export default function App() {
  const [userId] = useState(getOrCreateUserId);
  const [username, setUsernameState] = useState(getStoredUsername);
  const [theme, setTheme] = useStored('theme', 'dark');
  const [view, setView] = useState({ name: 'home' });
  const [taste, setTaste] = useStored('taste', []);
  const [panel, setPanel] = useState(() =>
    new URLSearchParams(window.location.search).get('room') ? 'room' : null
  ); // 'queue' | 'room' | null
  const [dialog, setDialog] = useState(() =>
    localStorage.getItem('musictogether_has_visited') ? null : { type: 'name' }
  );
  const [expanded, setExpanded] = useState(false);
  const [mood, setMood] = useState(false);
  const [toast, setToast] = useState(null);
  const [sleep, setSleep] = useState(null); // { until, setAt } | { track: true }
  const [searchFocus, setSearchFocus] = useState(0);
  const [seenMessages, setSeenMessages] = useState(0);
  const toastTimer = useRef(null);

  const notify = useCallback((text) => {
    clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const setUsername = useCallback((name) => {
    setUsernameState(name);
    localStorage.setItem('musictogether_user', name);
  }, []);

  const player = usePlayback({ onNotice: notify });
  const room = useJamRoom({ playback: player, userId, username, setUsername, onNotice: notify });
  const library = useLibrary({ onNotice: notify });
  const search = useMusicSearch(library.rememberSearch);
  const trending = useTrending();

  const { track, actions, isPlaying, setEndedHandler } = player;
  const currentKey = trackKey(track);
  const tint = useArtworkColor(track?.cover, track?.title);
  const analyser = useAudioAnalyser(player.audioProps.ref);
  const stats = useListeningStats(track, isPlaying && !player.isBuffering, player.loadId);

  useDocumentTitle(track, isPlaying);

  // The whole interface takes its colours from the current song
  const songColor = track ? tint : null;
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.toggleAttribute('data-song', Boolean(songColor));
    if (songColor) root.style.setProperty('--song', `rgb(${songColor})`);
  }, [theme, songColor]);
  useMediaSession(track, isPlaying, actions);

  // Restore the saved name for returning visitors
  useEffect(() => {
    fetchUserProfileFromDB(userId).then((profile) => {
      if (!profile?.username || profile.username.startsWith('Guest ')) return;
      setUsername(profile.username);
      localStorage.setItem('musictogether_has_visited', 'true');
      setDialog((d) => (d?.type === 'name' ? null : d));
    });
  }, [userId, setUsername]);

  const { remember } = library;
  useEffect(() => {
    if (isPlaying && track) remember(track);
  }, [currentKey, isPlaying]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sleep timer
  useEffect(() => {
    if (!sleep?.until) return;
    const timer = setTimeout(() => {
      actions.pause();
      setSleep(null);
      notify('Sleep timer ended. Music paused.');
    }, sleep.until - Date.now());
    return () => clearTimeout(timer);
  }, [sleep, actions, notify]);

  const handleEnded = useStable({
    run() {
      if (sleep?.track) {
        setSleep(null);
        actions.pause();
        return;
      }
      // In a room only the host advances, so listeners don't skip on top of each other
      if (room.isActive && room.members.length > 1 && !room.isHost) return;
      actions.next(true);
    },
  });
  useEffect(() => setEndedHandler(handleEnded.run), [setEndedHandler, handleEnded]);

  const ui = useStable({
    navigate(next) {
      setMood(false);
      setView(next);
      if (window.innerWidth < 1280) setPanel(null);
    },
    openSearch(term) {
      if (typeof term === 'string') search.setQuery(term);
      setView({ name: 'search' });
      setExpanded(false);
      setMood(false);
      setSearchFocus((n) => n + 1);
      if (window.innerWidth < 1280) setPanel(null);
    },
    togglePanel(tab) {
      setExpanded(false);
      setMood(false);
      setPanel((open) => (open === tab ? null : tab));
      if (tab === 'room') setSeenMessages(room.messages.length);
    },
    openPanel(tab) {
      setExpanded(false);
      setMood(false);
      setPanel(tab);
    },
    openMood() {
      setExpanded(false);
      setMood(true);
    },
    newPlaylist(firstTrack) {
      setDialog({ type: 'playlist', firstTrack });
    },
    toggleTheme() {
      setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
    },
    toggleLikeCurrent() {
      if (track) library.toggleLike(track);
    },
    saveName(name) {
      setUsername(name);
      localStorage.setItem('musictogether_has_visited', 'true');
      room.rename(name);
      saveUserProfileToDB(userId, name).then((res) => {
        if (res?.success === false) notify('Name saved on this device only. The server is unreachable.');
      });
    },
    closeDialog() {
      if (dialog?.type === 'name') localStorage.setItem('musictogether_has_visited', 'true');
      setDialog(null);
    },
    resumeAudio() {
      if (room.isActive) room.resync();
      else actions.toggle();
    },
  });

  const chatVisible = panel === 'room';
  const chatCount = room.messages.length;
  if (chatVisible && seenMessages !== chatCount) setSeenMessages(chatCount);
  const unread = chatVisible ? 0 : Math.max(0, chatCount - seenMessages);

  const shortcuts = useMemo(
    () => ({
      ' ': () => actions.toggle(),
      arrowleft: () => actions.seekBy(-5),
      arrowright: () => actions.seekBy(5),
      'shift+arrowleft': () => actions.prev(),
      'shift+arrowright': () => actions.next(),
      arrowup: () => actions.volumeBy(0.05),
      arrowdown: () => actions.volumeBy(-0.05),
      m: () => actions.toggleMute(),
      s: () => actions.toggleShuffle(),
      r: () => actions.cycleRepeat(),
      l: () => ui.toggleLikeCurrent(),
      q: () => ui.togglePanel('queue'),
      f: () => !mood && setExpanded((e) => !e),
      t: () => (mood ? setMood(false) : ui.openMood()),
      '/': () => ui.openSearch(),
      '?': () => setDialog({ type: 'shortcuts' }),
      'mod+k': () => setDialog((d) => (d?.type === 'palette' ? null : { type: 'palette' })),
      escape: () => {
        if (dialog) ui.closeDialog();
        else if (expanded) setExpanded(false);
        else if (mood) setMood(false);
        else if (window.innerWidth < 1280) setPanel(null);
      },
    }),
    [actions, ui, dialog, expanded, mood]
  );
  useKeyboardShortcuts(shortcuts);

  const commands = [
    { label: isPlaying ? 'Pause' : 'Play', icon: Play, run: actions.toggle },
    { label: 'Next song', icon: SkipForward, run: () => actions.next() },
    { label: 'Toggle shuffle', icon: Shuffle, run: actions.toggleShuffle },
    { label: 'Like current song', icon: Heart, run: ui.toggleLikeCurrent },
    { label: 'Open visual stage', icon: Maximize2, run: () => setExpanded(Boolean(track)) },
    { label: 'Open mood mode', icon: Sparkles, run: ui.openMood },
    { label: 'Show queue', icon: ListMusic, run: () => ui.openPanel('queue') },
    { label: 'Listen together (rooms)', icon: Radio, run: () => ui.openPanel('room') },
    { label: 'Add a YouTube or MP3 link', icon: Link2, run: () => setDialog({ type: 'link' }) },
    { label: 'Set sleep timer', icon: Moon, run: () => setDialog({ type: 'sleep' }) },
    { label: 'Switch light or dark theme', icon: SunMoon, run: ui.toggleTheme },
    { label: 'Tune my home', icon: SlidersHorizontal, run: () => setDialog({ type: 'taste' }) },
    { label: 'Change your name', icon: UserRound, run: () => setDialog({ type: 'name' }) },
    { label: 'Keyboard shortcuts', icon: Keyboard, run: () => setDialog({ type: 'shortcuts' }) },
  ];

  const listProps = {
    currentKey,
    isPlaying,
    actions,
    library,
    onNewPlaylist: ui.newPlaylist,
  };

  return (
    <div className="flex h-full flex-col gap-2 bg-bg text-text md:p-2 md:pb-0">
      <audio {...player.audioProps} />
      <YouTubeAudioBridge
        ref={player.ytRef}
        videoId={track?.isYouTube ? track.videoId : null}
        loadId={player.loadId}
        isPlaying={isPlaying}
        volume={player.volume}
        isMuted={player.isMuted}
        startAtRef={player.startAtRef}
        media={player.media}
      />

      <div className="relative flex min-h-0 flex-1 gap-2">
        <Sidebar
          view={view}
          navigate={ui.navigate}
          library={library}
          username={username}
          theme={theme}
          onToggleTheme={ui.toggleTheme}
          onEditName={() => setDialog({ type: 'name' })}
          onShortcuts={() => setDialog({ type: 'shortcuts' })}
          onNewPlaylist={ui.newPlaylist}
          onMood={ui.openMood}
        />

        <div className="relative min-w-0 flex-1 overflow-hidden bg-surface md:rounded-xl">
          <div
            aria-hidden="true"
            className="absolute inset-0 transition-[background] duration-1000"
            style={{ background: `radial-gradient(70% 55% at 0% 0%, rgb(${tint} / 0.32), transparent), radial-gradient(60% 60% at 100% 45%, rgb(${tint} / 0.2), transparent), radial-gradient(80% 45% at 40% 100%, rgb(${tint} / 0.18), transparent)` }}
          />
          {view.name === 'home' && !expanded && !isLite() && (
            <Visualizer style="ambient" tint={tint} analyser={analyser} isPlaying={isPlaying} usesAudioElement={!track?.isYouTube} />
          )}
        <main className="relative h-full overflow-y-auto">
          <div className={`mx-auto p-4 pb-8 sm:p-6 ${view.name === 'home' ? 'max-w-[96rem]' : 'max-w-5xl'}`}>
            {player.isBlocked && (
              <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-raised p-3 text-sm">
                <span>Your browser paused the audio. Tap to start listening.</span>
                <button type="button" className="btn btn-primary h-9" onClick={ui.resumeAudio}>
                  <Play size={14} fill="currentColor" /> Start audio
                </button>
              </div>
            )}

            {view.name === 'home' && (
              <HomeView
                username={username}
                trending={trending}
                onRetry={trending.retry}
                room={room}
                onOpenRoom={() => ui.openPanel('room')}
                onAddLink={() => setDialog({ type: 'link' })}
                listProps={listProps}
                stats={stats}
                taste={taste}
                onTune={() => setDialog({ type: 'taste' })}
                player={player}
                tint={tint}
                analyser={analyser}
                onExpand={() => setExpanded(Boolean(track))}
              />
            )}
            {view.name === 'search' && <SearchView search={search} listProps={listProps} focusSignal={searchFocus} />}
            {view.name === 'library' && (
              <LibraryHome
                navigate={ui.navigate}
                library={library}
                username={username}
                theme={theme}
                onToggleTheme={ui.toggleTheme}
                onEditName={() => setDialog({ type: 'name' })}
                onNewPlaylist={ui.newPlaylist}
                onMood={ui.openMood}
              />
            )}
            {view.name === 'playlist' && <PlaylistView key={view.id} id={view.id} navigate={ui.navigate} listProps={listProps} />}
          </div>
        </main>
        </div>

        {panel && (
          <SidePanel
            tab={panel}
            setTab={setPanel}
            onClose={() => setPanel(null)}
            player={player}
            room={room}
            username={username}
            unread={unread}
          />
        )}
      </div>

      <PlayerBar
        tint={tint}
        player={player}
        library={library}
        onExpand={() => setExpanded(true)}
        onQueue={() => ui.togglePanel('queue')}
        queueOpen={panel === 'queue'}
        onSleep={() => setDialog({ type: 'sleep' })}
        sleepActive={Boolean(sleep)}
        onMood={ui.openMood}
      />
      <MobileNav
        view={view}
        navigate={ui.navigate}
        roomOpen={panel === 'room'}
        roomActive={room.isActive}
        unread={unread}
        onRoom={() => ui.openPanel('room')}
      />

      {expanded && track && (
        <NowPlaying
          player={player}
          library={library}
          tint={tint}
          room={room}
          analyser={analyser}
          onClose={() => setExpanded(false)}
          onQueue={() => ui.openPanel('queue')}
          onSleep={() => setDialog({ type: 'sleep' })}
          sleepActive={Boolean(sleep)}
          onMood={ui.openMood}
        />
      )}

      {mood && (
        <MoodMode analyser={analyser} player={player} library={library} trending={trending.tracks} onClose={() => setMood(false)} />
      )}

      {dialog?.type === 'name' && <NameDialog current={username} onSave={ui.saveName} onClose={ui.closeDialog} />}
      {dialog?.type === 'playlist' && (
        <PlaylistDialog onCreate={(name) => library.createPlaylist(name, dialog.firstTrack)} onClose={ui.closeDialog} />
      )}
      {dialog?.type === 'link' && (
        <AddLinkDialog
          username={username}
          onPlay={(item) => actions.playFrom([item, ...player.queue], 0)}
          onQueue={actions.addToQueue}
          onClose={ui.closeDialog}
        />
      )}
      {dialog?.type === 'sleep' && (
        <SleepDialog
          sleep={sleep}
          onSelect={(value) => {
            if (value === null) setSleep(null);
            else if (value === 'track') setSleep({ track: true });
            else setSleep({ until: Date.now() + value * 60000, setAt: Date.now() });
            notify(value === null ? 'Sleep timer off' : 'Sleep timer set');
          }}
          onClose={ui.closeDialog}
        />
      )}
      {dialog?.type === 'taste' && (
        <TasteDialog
          current={taste}
          onSave={(picks) => { setTaste(picks); notify('Your home is updated'); }}
          onClose={ui.closeDialog}
        />
      )}
      {dialog?.type === 'shortcuts' && <ShortcutsDialog onClose={ui.closeDialog} />}
      {dialog?.type === 'palette' && <CommandPalette commands={commands} onSearch={ui.openSearch} onClose={ui.closeDialog} />}

      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[55] h-0" aria-hidden="true">
        {room.reactions.map((r) => (
          <span key={r.id} className="animate-float absolute bottom-0 flex flex-col items-center" style={{ left: `${r.left}%` }}>
            <span className="text-4xl">{r.emoji}</span>
            <span className="rounded-full bg-black/70 px-2 text-xs text-white">{r.name}</span>
          </span>
        ))}
      </div>

      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-36 z-[80] flex justify-center px-4 md:bottom-24">
        {toast && (
          <p className="animate-rise max-w-sm rounded-full bg-text px-4 py-2 text-center text-sm font-semibold text-bg shadow-xl">
            {toast}
          </p>
        )}
      </div>
    </div>
  );
}
