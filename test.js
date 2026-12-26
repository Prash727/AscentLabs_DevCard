const assert = require("assert");
const { getDeveloper, summarise } = require("./js/api.js");

const reply = (status, headers = {}) => async () => new Response("{}", { status, headers });

(async () => {
  const repo = (stars, language, fork = false) => ({ stargazers_count: stars, language, fork });
  const s = summarise([repo(1, "JS"), repo(9, "Go"), repo(99, "C", true), repo(3, "JS")]);
  assert.deepStrictEqual(s.top.map(r => r.stargazers_count), [9, 3, 1]);
  assert.deepStrictEqual(s.languages, [["JS", 2], ["Go", 1]]);

  global.fetch = reply(404);
  await assert.rejects(getDeveloper("nobody"), /No GitHub user/);
  global.fetch = reply(403, { "x-ratelimit-remaining": "0" });
  await assert.rejects(getDeveloper("octocat"), /request limit/);
  global.fetch = reply(500);
  await assert.rejects(getDeveloper("octocat"), /500/);
  global.fetch = async () => { throw new TypeError("offline"); };
  await assert.rejects(getDeveloper("octocat"), /reach GitHub/);
  await assert.rejects(getDeveloper("bad name!"), /letters/);
  console.log("All tests passed");
})();
