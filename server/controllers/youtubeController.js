// Searches YouTube with a key that stays on the server

const CACHE_MS = 6 * 60 * 60 * 1000;
const MAX_CACHED = 200;
const cache = new Map(); // repeat searches don't spend quota

const searchYouTube = async (req, res) => {
  const query = String(req.query.q || '').trim().slice(0, 100);
  if (query.length < 2) return res.status(400).json({ error: 'Type at least 2 characters.' });

  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return res.status(503).json({ error: 'YouTube search is not set up on the server.' });

  const cacheKey = query.toLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_MS) return res.json({ items: cached.items });

  const params = new URLSearchParams({
    part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: '20', q: query, key,
  });

  try {
    const response = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, {
      signal: AbortSignal.timeout(8000),
    });
    const data = await response.json();
    if (!response.ok) {
      console.warn('YouTube search error:', response.status, data.error?.message);
      return res.status(502).json({ error: 'YouTube refused the search.' });
    }

    const items = (data.items || []).map((item) => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      channel: item.snippet.channelTitle,
    }));

    if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value);
    cache.set(cacheKey, { at: Date.now(), items });
    res.json({ items });
  } catch (error) {
    console.warn('YouTube search error:', error.message);
    res.status(502).json({ error: 'Could not reach YouTube.' });
  }
};

module.exports = { searchYouTube };
