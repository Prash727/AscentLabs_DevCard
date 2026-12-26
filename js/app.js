const form = document.querySelector("#search");
const input = document.querySelector("#username");
const statusLine = document.querySelector("#status");
const card = document.querySelector("#card");
const button = form.querySelector("button");
const cache = new Map(); // repeat searches cost no API requests
let controller;

// textContent only, so profile text can never inject HTML.
function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
}
const link = (href, text) => el("a", { href, textContent: text, target: "_blank", rel: "noopener" });
const num = n => n.toLocaleString("en-IN");

function setStatus(text, kind = "") {
  statusLine.textContent = text;
  statusLine.className = kind;
}

function render({ user, top, languages, partial }) {
  const total = languages.reduce((sum, [, n]) => sum + n, 0);
  const stat = (value, label) => el("div", {}, el("b", { textContent: num(value) }), label);
  card.replaceChildren(
    el("div", { className: "profile" },
      el("img", { src: user.avatar_url, alt: `Avatar of ${user.login}` }),
      el("div", {}, el("h2", { textContent: user.name || user.login }), link(user.html_url, "@" + user.login))),
    el("p", { textContent: user.bio || "No bio yet." }),
    el("div", { className: "stats" },
      stat(user.followers, "followers"), stat(user.following, "following"), stat(user.public_repos, "public repos")),
    el("h2", { textContent: "Top repositories" }),
    top.length
      ? el("ul", {}, ...top.map(r => el("li", {},
          link(r.html_url, r.name),
          el("p", { textContent: r.description || "" }),
          el("small", { textContent: `★ ${num(r.stargazers_count)}, ${r.language || "no language listed"}` }))))
      : el("p", { textContent: "No original public repositories yet." }),
    el("h2", { textContent: "Languages by repository" }),
    total
      ? el("ul", {}, ...languages.slice(0, 6).map(([name, n]) => {
          const bar = el("span");
          bar.style.width = `${(n / total) * 100}%`;
          return el("li", { className: "bar" }, el("span", { textContent: name }), bar,
            el("span", { textContent: `${Math.round((n / total) * 100)}%` }));
        }))
      : el("p", { textContent: "No language data." }),
    ...(partial ? [el("p", { textContent: "Based on the 300 most recently pushed repositories." })] : []),
  );
  card.hidden = false;
}

async function show(username) {
  controller?.abort(); // a newer search cancels the older one
  const current = (controller = new AbortController());
  const key = username.trim().replace(/^@/, "").toLowerCase();
  card.hidden = true;
  button.disabled = true;
  setStatus(`Fetching ${key}…`, "loading");
  const timer = setTimeout(() => current.abort("timeout"), 15000);
  try {
    const data = cache.get(key) || await GitHub.getDeveloper(key, current.signal);
    if (current !== controller) return;
    cache.set(key, data);
    render(data);
    setStatus("");
  } catch (err) {
    if (current !== controller) return;
    if (current.signal.aborted) setStatus("GitHub took too long to reply. Try again.", "error");
    else if (err instanceof GitHub.GitHubError) setStatus(err.message, "error");
    else { console.error(err); setStatus("Something went wrong. Try again.", "error"); }
  } finally {
    clearTimeout(timer);
    if (current === controller) button.disabled = false;
  }
}

// The username lives in the URL (#octocat), so a card can be shared as a link.
function fromHash() {
  const name = location.hash.slice(1);
  if (!name) return;
  input.value = name;
  show(name);
}

form.addEventListener("submit", e => {
  e.preventDefault();
  const name = input.value.trim().replace(/^@/, "");
  if (location.hash.slice(1) === name) show(name);
  else location.hash = name;
});
addEventListener("hashchange", fromHash);
fromHash();
