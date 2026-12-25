// The script inside .github/workflows/code-review-proof.yml, run with answers of GitHub and policyseed.io that are made up here.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const workflow = readFileSync(fileURLToPath(new URL("../.github/workflows/code-review-proof.yml", import.meta.url)), "utf8");
const script = workflow
  .split("\n        run: |\n")[1]
  .split("\n")
  .map((line) => line.replace(/^ {10}/, ""))
  .join("\n");

const user = (login) => ({ __typename: "User", login });
const review = (author, oid, extra = {}) => ({ state: "APPROVED", submittedAt: "2026-12-01T10:00:00Z", author, commit: { oid }, ...extra });
const pull = (number, reviews, extra = {}) => ({
  number,
  merged: true,
  mergedAt: "2026-12-01T12:00:00Z",
  headRefOid: `head${number}`,
  baseRepository: { nameWithOwner: "acme/app" },
  author: user("ana"),
  latestOpinionatedReviews: { nodes: reviews },
  ...extra,
});
const commit = (...pulls) => ({ oid: "x", associatedPullRequests: { nodes: pulls } });

const PAGES = [
  [
    commit(pull(1, [review(user("ben"), "head1")])),
    commit(pull(1, [review(user("ben"), "head1")])), // a second commit of the same pull request
    commit(pull(2, [review(user("ben"), "older")])), // approved, and then changed again
    commit(pull(3, [review({ __typename: "Bot", login: "helper" }, "head3")])),
    commit(pull(4, [review(user("ana"), "head4")])), // the author
  ],
  [
    commit(pull(5, [review(user("ben"), "head5", { submittedAt: "2026-12-02T10:00:00Z" })])), // after the merge
    commit(pull(6, [review(user("ben"), "head6", { state: "DISMISSED" })])),
    commit(pull(7, [review(user("ben"), "head7")], { baseRepository: { nameWithOwner: "someone/fork" } })),
    commit(pull(8, [review(user("ben"), "head8")], { merged: false, mergedAt: null })),
    commit(),
    commit(pull(9, [review(null, "head9"), review(user("cem"), "head9")])),
  ],
];

const MOCK = `
const { appendFileSync } = require("node:fs");
const { pages, rules, site } = JSON.parse(process.env.MOCK);
const json = (status, body) => ({ ok: status < 300, status, json: async () => body });
globalThis.fetch = async (url, init = {}) => {
  appendFileSync(process.env.CALLS, JSON.stringify({ url, body: init.body ? JSON.parse(init.body) : null }) + "\\n");
  if (url === "https://api.github.com/graphql") {
    const { query, variables } = JSON.parse(init.body);
    if (query.includes("defaultBranchRef")) return json(200, { data: { repository: { defaultBranchRef: { name: "main" } } } });
    if (query.includes("refUpdateRule")) return json(200, rules ? { data: { repository: { ref: rules } } } : { errors: [{ message: "no access" }] });
    if (variables.branch === "refs/heads/nothing") return json(200, { data: { repository: { ref: null } } });
    const at = Number(variables.after || 0);
    return json(200, { data: { repository: { ref: { target: { history: { pageInfo: { hasNextPage: at + 1 < pages.length, endCursor: String(at + 1) }, nodes: pages[at] } } } } } });
  }
  if (url.startsWith("https://token.example/")) return json(200, { value: "signed-token" });
  if (url === "https://policyseed.io/api/code-review-proof") return json(site.status, site.body);
  throw new Error("unexpected address " + url);
};
`;

function run({ env = {}, pages = PAGES, rules = { refUpdateRule: null, rules: { nodes: [] } }, site = { status: 200, body: { url: "https://policyseed.io/code-review-proof/acme?proof=x", text: "Counted. https://policyseed.io/code-review-proof/acme?proof=x" } } } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "policyseed-proof-"));
  try {
    const at = (name) => join(dir, name);
    writeFileSync(at("script.cjs"), script);
    writeFileSync(at("mock.cjs"), MOCK);
    for (const name of ["calls", "output", "summary"]) writeFileSync(at(name), "");
    const done = spawnSync(process.execPath, ["--require", at("mock.cjs"), at("script.cjs")], {
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        MOCK: JSON.stringify({ pages, rules, site }),
        CALLS: at("calls"),
        GITHUB_OUTPUT: at("output"),
        GITHUB_STEP_SUMMARY: at("summary"),
        GITHUB_TOKEN: "t",
        GITHUB_REPOSITORY: "acme/app",
        RUNNER_ENVIRONMENT: "github-hosted",
        ACTIONS_ID_TOKEN_REQUEST_URL: "https://token.example/?v=1",
        ACTIONS_ID_TOKEN_REQUEST_TOKEN: "t",
        DAYS: "90",
        BRANCH: "",
        HIDE: "false",
        ...env,
      },
    });
    const calls = readFileSync(at("calls"), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
    const sent = calls.find((c) => c.url.startsWith("https://policyseed.io/"));
    return { status: done.status, out: done.stdout + done.stderr, calls, sent: sent?.body, result: sent && JSON.parse(sent.body.result), output: readFileSync(at("output"), "utf8"), summary: readFileSync(at("summary"), "utf8") };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("code review proof", () => {
  test("counts pull requests once, and only approvals of another person before the merge", () => {
    const { status, result, out } = run();
    assert.equal(status, 0, out);
    // 1 to 6 and 9 are merged here; 7 belongs to another repository, 8 is not merged, and one commit has no pull request.
    assert.deepEqual([result.pulls, result.approved, result.final, result.direct], [7, 3, 2, 3]);
    assert.deepEqual([result.v, result.branch, result.main, result.required, result.hide], [1, "main", "main", null, false]);
    assert.equal(Math.round((Date.parse(result.until) - Date.parse(result.since)) / 86400000), 90);
  });

  test("the token is asked for the hash of exactly what is sent", () => {
    const { calls, sent, output, summary } = run();
    const audience = new URL(calls.find((c) => c.url.startsWith("https://token.example/")).url).searchParams.get("audience");
    assert.equal(audience, `https://policyseed.io/code-review-proof#${createHash("sha256").update(sent.result).digest("hex")}`);
    assert.equal(sent.token, "signed-token");
    assert.deepEqual(Object.keys(sent).sort(), ["result", "token"]);
    assert.equal(output, "url=https://policyseed.io/code-review-proof/acme?proof=x\n");
    assert.match(summary, /https:\/\/policyseed\.io\/code-review-proof\/acme\?proof=x/);
  });

  test("sends no name of a person and no number of a pull request", () => {
    assert.doesNotMatch(run().sent.result, /ana|ben|cem|helper|head|number/);
  });

  test("reads the rule for merging from rulesets and from branch protection, and goes on without it", () => {
    assert.equal(run({ rules: { refUpdateRule: { requiredApprovingReviewCount: 1 }, rules: { nodes: [{ parameters: null }, { parameters: {} }, { parameters: { requiredApprovingReviewCount: 2 } }] } } }).result.required, 2);
    assert.equal(run({ rules: { refUpdateRule: null, rules: { nodes: [{ parameters: { requiredApprovingReviewCount: 0 } }] } } }).result.required, 0);
    const none = run({ rules: null });
    assert.equal(none.status, 0);
    assert.equal(none.result.required, null);
  });

  test("another branch, and a hidden repository", () => {
    const { result } = run({ env: { BRANCH: "release/2", HIDE: "true" } });
    assert.deepEqual([result.branch, result.main, result.hide], ["release/2", "main", true]);
  });

  test("stops with a reason", () => {
    const own = run({ env: { RUNNER_ENVIRONMENT: "self-hosted" } });
    assert.equal(own.status, 1);
    assert.match(own.out, /::error::.*machine of GitHub/);
    assert.equal(own.calls.length, 0);
    assert.match(run({ env: { DAYS: "3" } }).out, /::error::days must be/);
    assert.match(run({ env: { ACTIONS_ID_TOKEN_REQUEST_URL: "" } }).out, /::error::.*id-token: write/);
    assert.match(run({ env: { BRANCH: "nothing" } }).out, /::error::There is no branch "nothing"/);
    const refused = run({ site: { status: 400, body: { error: "This version is not known." } } });
    assert.equal(refused.status, 1);
    assert.match(refused.out, /::error::.*This version is not known/);
    assert.equal(refused.output, "");
  });

  test("the job uses no other action, opens no code and may write nothing but the token", () => {
    assert.doesNotMatch(workflow, /^\s*-?\s*uses:/m);
    assert.deepEqual([...workflow.matchAll(/^ {6}([a-z-]+): (read|write)$/gm)].map((m) => `${m[1]}:${m[2]}`), ["contents:read", "pull-requests:read", "id-token:write"]);
    assert.match(workflow, /^permissions: \{\}$/m);
    // An input inside the script would let a caller change what is counted.
    assert.doesNotMatch(script, /\$\{\{/);
  });
});
