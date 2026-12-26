# DevCard

Type a GitHub username to see the profile, top repositories and a language chart.

- Avatar, bio, follower, following and repo counts
- Top 6 repositories by stars, with primary language (forks excluded)
- Language chart, counted by each repository's primary language
- Loading state, and clear messages for unknown users, rate limits and network errors
- Shareable links, such as `index.html#octocat`

## Run it
Open `[index.html](https://prash727.github.io/AscentLabs_DevCard/)` in a browser. No build, install or API token.
Tests (Node.js 18+): `node test.js`

## Limits
GitHub allows about 60 requests an hour without a token. Each new search uses 2 to 4. At most 300 repositories are analysed.

## Screenshot
![DevCard showing a GitHub profile](screenshot.png)
