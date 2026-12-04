import React, { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';

let apiPromise;
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve();
  apiPromise ||= new Promise((resolve) => {
    window.onYouTubeIframeAPIReady = resolve;
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  });
  return apiPromise;
}

/** Drives the official YouTube IFrame player from playback state */
const YouTubeAudioBridge = forwardRef(function YouTubeAudioBridge(
  { videoId, loadId, isPlaying, volume, isMuted, startAtRef, media },
  ref
) {
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const createdRef = useRef(false);
  const wanted = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    wanted.current = { videoId, isPlaying };
  });

  useImperativeHandle(ref, () => ({
    seekTo: (seconds) => playerRef.current?.seekTo?.(seconds, true),
  }), []);

  // Create one player, the first time a YouTube song is needed
  const needed = Boolean(videoId);
  useEffect(() => {
    if (!needed || createdRef.current) return;
    createdRef.current = true;
    loadYouTubeApi().then(() => {
      // YT replaces this node with an iframe, so React must not own it
      const node = document.createElement('div');
      hostRef.current.appendChild(node);
      const player = new window.YT.Player(node, {
        width: '100%',
        height: '100%',
        playerVars: { controls: 0, disablekb: 1, fs: 0, playsinline: 1, origin: window.location.origin },
        events: {
          onReady: () => {
            playerRef.current = player;
            setReady(true);
          },
          onStateChange: ({ data }) => {
            if (!wanted.current.videoId) return;
            if (data === 3) media.buffering(true);
            else if (data === 1) {
              media.playing();
              media.duration(player.getDuration());
            } else if (data === 2 || data === 5) media.buffering(false);
            else if (data === 0) media.ended();
          },
          onError: () => {
            if (wanted.current.videoId) media.error();
          },
        },
      });
    });
  }, [needed, media]);

  useEffect(() => {
    const player = playerRef.current;
    if (!ready || !player) return;
    if (!videoId) {
      player.stopVideo();
      return;
    }
    const options = { videoId, startSeconds: startAtRef.current };
    if (wanted.current.isPlaying) player.loadVideoById(options);
    else player.cueVideoById(options);
  }, [ready, videoId, loadId, startAtRef]);

  useEffect(() => {
    const player = playerRef.current;
    if (!ready || !player || !videoId) return;
    if (!isPlaying) {
      player.pauseVideo();
      return;
    }
    player.playVideo();
    // Autoplay refusal is silent in the IFrame API, so check whether it started
    const timer = setTimeout(() => {
      const state = player.getPlayerState();
      if (state === -1 || state === 5) media.blocked();
    }, 3500);
    return () => clearTimeout(timer);
  }, [ready, videoId, loadId, isPlaying, media]);

  useEffect(() => {
    const player = playerRef.current;
    if (!ready || !player) return;
    player.setVolume(Math.round(volume * 100));
    if (isMuted) player.mute();
    else player.unMute();
  }, [ready, volume, isMuted, videoId]);

  useEffect(() => {
    if (!ready || !videoId) return;
    const timer = setInterval(() => {
      const player = playerRef.current;
      if (player?.getPlayerState() === 1) media.time(player.getCurrentTime());
    }, 500);
    return () => clearInterval(timer);
  }, [ready, videoId, media]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      style={{ position: 'fixed', bottom: 0, right: 0, width: 200, height: 200, opacity: 0.01, pointerEvents: 'none', zIndex: -1 }}
    />
  );
});

export default YouTubeAudioBridge;
