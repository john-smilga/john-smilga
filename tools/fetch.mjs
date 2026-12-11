// Reads the public GitHub numbers and saves them to data/stats.json.
// GITHUB_TOKEN is optional; it only raises the rate limit.
import { mkdir, writeFile } from 'node:fs/promises';
import config from '../profile.config.mjs';

const ROOT = new URL('../', import.meta.url);
const TOP_COUNT = 6;

const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'profile-readme-builder' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function getJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

async function getOwnRepos(user) {
  const repos = [];
  for (let page = 1; ; page++) {
    const batch = await getJson(`https://api.github.com/users/${user}/repos?type=owner&per_page=100&page=${page}`);
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  // Own public work only: no forks, no archived repos, not the profile repo itself.
  return repos.filter((r) => !r.fork && !r.archived && r.name !== user);
}

const [profile, repos] = await Promise.all([
  getJson(`https://api.github.com/users/${config.user}`),
  getOwnRepos(config.user),
]);

const stats = {
  fetchedAt: new Date().toISOString(),
  followers: profile.followers,
  publicRepos: repos.length,
  totalStars: repos.reduce((sum, r) => sum + r.stargazers_count, 0),
  topRepos: [...repos]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, TOP_COUNT)
    .map((r) => ({
      name: r.name,
      url: r.html_url,
      stars: r.stargazers_count,
      language: r.language,
      description: r.description,
    })),
};

await mkdir(new URL('data/', ROOT), { recursive: true });
await writeFile(new URL('data/stats.json', ROOT), JSON.stringify(stats, null, 2) + '\n');
console.log(`Saved stats: ${stats.followers} followers, ${stats.totalStars} stars, ${stats.publicRepos} repos.`);
