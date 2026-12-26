// GitHub data only, no DOM. Uses the public API without a token.
(function (root) {
  const BASE = "https://api.github.com/users/";
  const MAX_PAGES = 3; // up to 300 repos, to protect the 60 requests/hour limit

  class GitHubError extends Error {}

  async function getJSON(url, signal) {
    let res;
    try {
      res = await fetch(url, { signal, headers: { Accept: "application/vnd.github+json" } });
    } catch (err) {
      if (err.name === "AbortError") throw err;
      throw new GitHubError("Could not reach GitHub. Check your connection and try again.");
    }
    if (res.status === 404) throw new GitHubError("No GitHub user has that name. Check the spelling.");
    const limited = res.status === 429 ||
      (res.status === 403 && (res.headers.get("x-ratelimit-remaining") === "0" || res.headers.has("retry-after")));
    if (limited) {
      const reset = Number(res.headers.get("x-ratelimit-reset")) * 1000;
      const when = reset > Date.now() ? `after ${new Date(reset).toLocaleTimeString()}` : "in a few minutes";
      throw new GitHubError(`GitHub's request limit is used up. Try again ${when}.`);
    }
    if (!res.ok) throw new GitHubError(`GitHub returned an error (${res.status}). Try again shortly.`);
    try { return await res.json(); }
    catch (err) {
      if (err.name === "AbortError") throw err;
      throw new GitHubError("GitHub sent an unreadable reply. Try again.");
    }
  }

  // Forks are left out so the card shows the developer's own work.
  function summarise(repos) {
    const own = repos.filter(r => !r.fork);
    const top = [...own].sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 6);
    const counts = {};
    for (const r of own) if (r.language) counts[r.language] = (counts[r.language] || 0) + 1;
    const languages = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return { top, languages };
  }

  async function getDeveloper(username, signal) {
    const name = username.trim().replace(/^@/, "");
    if (!/^[a-z\d-]{1,39}$/i.test(name))
      throw new GitHubError("Usernames use only letters, numbers and hyphens, up to 39 characters.");
    const user = await getJSON(BASE + name, signal);
    const repos = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const batch = await getJSON(`${BASE}${name}/repos?per_page=100&sort=pushed&page=${page}`, signal);
      repos.push(...batch);
      if (batch.length < 100) break;
    }
    return { user, ...summarise(repos), partial: user.public_repos > MAX_PAGES * 100 };
  }

  const api = { getDeveloper, summarise, GitHubError };
  if (typeof module !== "undefined") module.exports = api;
  else root.GitHub = api;
})(this);
