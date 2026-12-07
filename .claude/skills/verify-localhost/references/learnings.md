# verify-localhost — learnings log

Append an entry every time you hit a blocker. Read this file at the start of every run and
apply known workarounds proactively. Newest entries at the bottom.

Format:
```
## <YYYY-MM-DD> — <short blocker title>
- **Symptom:** what you observed
- **Root cause:** why it happened
- **Workaround/fix applied:** what unblocked it
- **Prevention for next run:** what to do up front next time
```

---

## 2026-06-18 — Playwright Chromium download blocked; pre-installed version works
- **Symptom:** `npx playwright install chromium` fails with download error (network policy).
- **Root cause:** Cloud environment blocks downloading new browser binaries.
- **Workaround/fix applied:** Used pre-installed headless shell at
  `/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell` via
  `chromiumBrowser.launch({ executablePath: EXEC })` in the test.
- **Prevention for next run:** Always use this executablePath in custom Playwright specs;
  avoid `npx playwright install`.

## 2026-06-18 — Curly apostrophes and multi-section selectors in Coda specs
- **Symptom:** `getByText("Coda's thought bubble")` with straight apostrophe found 0
  elements; `getByText('Exit')` strict mode violation; `getByText('Your mission')`
  strict mode violation.
- **Root cause:** (1) Components use `&rsquo;` (U+2019) — rendered as `'`, not `'`.
  (2) Multiple scroll sections stay in DOM, so a selector can match the same text in
  section 1 AND section 2 simultaneously.
- **Workaround/fix applied:** Use partial text (e.g. `text=thought bubble`), `{ exact: true }`
  on unambiguous labels, `.first()` for labels that appear in multiple live sections.
- **Prevention for next run:** In multi-section scroll layouts, always add `.first()` or
  a more specific ancestor locator. Avoid matching `&rsquo;` with straight apostrophes.

## 2026-06-14 — Seed: Chrome MCP often absent in headless/cloud routine runs
- **Symptom:** mcp__Claude_in_Chrome__* tools unavailable when invoked from the daily
  roadmap routine (no interactive browser/extension session).
- **Root cause:** the Claude-in-Chrome extension is interactively authenticated; headless
  cron/cloud runs don't have it connected.
- **Workaround/fix applied:** use the Playwright headless fallback (already a repo dep) for
  screenshots and console/network capture.
- **Prevention for next run:** in headless contexts, skip straight to the Playwright
  fallback instead of waiting on Chrome MCP to time out.

## 2026-12-06 — Port 3000 owned by another checkout; nested worktree breaks `next lint`
- **Symptom:** Playwright runs hit an unrelated app on :3000 (another checkout's dev server);
  `npm run lint` in `.claude/worktrees/<name>` fails with `Plugin "@next/next" was conflicted`.
- **Root cause:** worktrees share the machine with the main checkout's dev server; ESLint
  walks up and also loads the main checkout's `.eslintrc.json`.
- **Workaround/fix applied:** dev server on another port (`npm run dev -- -p 3017` via a
  `.claude/launch.json` entry) plus a throwaway Playwright config that spreads
  `playwright.config.ts` with `baseURL: http://localhost:3017` and `webServer: undefined`;
  lint with `npx eslint --no-eslintrc -c .eslintrc.json --ext .ts,.tsx app components lib`.
- **Prevention for next run:** in a worktree, check `lsof -iTCP:3000 -sTCP:LISTEN` first and
  pick a free port; never kill a :3000 server you didn't start.
