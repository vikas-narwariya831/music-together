// Searches YouTube with a key that stays on the server

const CACHE_MS = 6 * 60 * 60 * 1000;
const MAX_CACHED = 200;
const cache = new Map(); // repeat searches don't spend quota

// Uploaders file all sorts of things under "Music", so filter further
const MUSIC_WORDS = /song|music|gana|gaana|bhajan|aarti|lofi|lo-fi|remix|mashup|jukebox|qawwali|गान|गीत|भजन|आरती/i;
const MIN_SECONDS = 90; // shorter ones are mostly Shorts and clips
const NOT_SONGS = /#short|\bshorts\b|speech|comedy|jokes|memes|news|interview|highlights|reaction|status/i;

/** "PT1H2M3S" -> seconds */
const seconds = (duration = '') => {
  const [, h = 0, m = 0, s = 0] = duration.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/) || [];
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
};

const callYouTube = async (path, params) => {
  const response = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(params)}`, {
    signal: AbortSignal.timeout(8000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`${response.status} ${data.error?.message}`);
  return data.items || [];
};

const searchYouTube = async (req, res) => {
  const query = String(req.query.q || '').trim().slice(0, 100);
  if (query.length < 2) return res.status(400).json({ error: 'Type at least 2 characters.' });

  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return res.status(503).json({ error: 'YouTube search is not set up on the server.' });

  const cacheKey = query.toLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_MS) return res.json({ items: cached.items });

  try {
    const found = await callYouTube('search', {
      part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: '30', key,
      videoCategoryId: '10', // Music
      q: MUSIC_WORDS.test(query) ? query : `${query} song`,
    });

    // One cheap extra call (1 quota unit) for the lengths
    const details = found.length
      ? await callYouTube('videos', { part: 'contentDetails', id: found.map((item) => item.id.videoId).join(','), key })
      : [];
    const lengths = new Map(details.map((video) => [video.id, seconds(video.contentDetails.duration)]));

    const items = found
      .filter((item) => lengths.get(item.id.videoId) >= MIN_SECONDS && !NOT_SONGS.test(item.snippet.title))
      .slice(0, 20)
      .map((item) => ({
        videoId: item.id.videoId,
        title: item.snippet.title,
        channel: item.snippet.channelTitle,
        duration: lengths.get(item.id.videoId),
      }));

    if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value);
    cache.set(cacheKey, { at: Date.now(), items });
    res.json({ items });
  } catch (error) {
    console.warn('YouTube search error:', error.message);
    res.status(502).json({ error: 'YouTube search did not work. Try again later.' });
  }
};

module.exports = { searchYouTube };
