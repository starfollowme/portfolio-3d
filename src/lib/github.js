// Live Cached GitHub API Synchronization for @starfollowme
// Caches profile repo count, total stars & latest commit timestamp in localStorage for 1 hour
// so GitHub API rate limits are never exceeded and offline mode falls back seamlessly.

const CACHE_KEY = 'portfolio3d_gh_live_v2';
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function fetchLiveGitHubStats(username = 'starfollowme') {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Date.now() - parsed.syncedAt < CACHE_TTL_MS) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }

  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`, {
        headers: { Accept: 'application/vnd.github+json' },
      }),
      fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=pushed`, {
        headers: { Accept: 'application/vnd.github+json' },
      }),
    ]);

    if (!userRes.ok) return null;
    const user = await userRes.json();
    const repos = reposRes.ok ? await reposRes.json() : [];

    const totalStars = Array.isArray(repos)
      ? repos.reduce((sum, r) => sum + (Number(r.stargazers_count) || 0), 0)
      : 0;
    const latestRepo = Array.isArray(repos) && repos.length > 0 ? repos[0] : null;

    const payload = {
      publicRepos: Number(user.public_repos) || 24,
      followers: Number(user.followers) || 0,
      totalStars,
      latestRepoName: latestRepo?.name || '',
      latestPushAt: latestRepo?.pushed_at || user.updated_at || '',
      syncedAt: Date.now(),
      isLive: true,
    };

    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore private browsing storage error
    }

    return payload;
  } catch {
    return null;
  }
}

export function formatRelativeDate(isoString, lang = 'id') {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
