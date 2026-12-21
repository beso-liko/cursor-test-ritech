# StudyBuddy — Post-redesign audit

Redesign branch: `dev` (from `dae130f` on `main`).
Compared against the original app in worktree `sb-baseline` at `dae130f`.
Feature IDs match `STUDYBUDDY_FUNCTIONALITY_AUDIT.md`.

Status key: **PASS** · **FAIL** · **NOT TESTED** · **BLOCKED**

## 1. Outcome

The redesign keeps the original brand palette, logo, routes, APIs, schemas, and integrations. Every Playwright spec on the redesigned app passed. Live upload, processing, summary, flashcards, and chat succeeded against the real backend. Live quiz generation still fails with HTTP 500 because the model omitted `difficulty` on generated questions; that is a backend issue and was left unchanged.

| Check | Result |
|-------|--------|
| `npx tsc --noEmit` | PASS |
| `npm run build` | PASS (pre-existing `getAppUser` dynamic-server logs) |
| `npm run lint` | FAIL — 35 errors, same count as baseline `dae130f`. All remaining errors are pre-existing `react-hooks/set-state-in-effect`, `react-hooks/refs`, `react-hooks/immutability`, and `preserve-manual-memoization`. One redesign-only `set-state-in-effect` in `AppShell.tsx` was removed during this audit. |
| Playwright serial on `:3000` | **51 passed** (5.7m) |
| Baseline serial on `:3100` | 47 passed, 2 failed, 2 did not run (8.0m) |

Baseline failures that now pass on the redesign:

- `documents` “opens folder and views document inside”
- `upload` “uploaded document appears on the documents list”

## 2. Color scheme and branding

`:root` / `.dark` colour tokens are unchanged from `dae130f`:

- Light primary `oklch(0.63 0.20 42)`, canvas `oklch(0.98 0.012 80)`
- Dark primary `oklch(0.74 0.20 42)`, canvas `oklch(0.08 0.008 265)`

`--radius` moved from `0.625rem` to `0.75rem`. New shadow and marker utilities were added. Logo mark and “StudyBuddy” wordmark remain. Hard-coded `bg-*-50` tints were replaced with `*-500/10` so they work in dark mode.

## 3. Static and automated tests

Playwright was run with `PORT=3000`, `PLAYWRIGHT_BASE_URL=http://localhost:3000`, `--workers=1`.

Covered by the passing suite: smoke redirects, Clerk sign-in UI, dashboard, documents CRUD/search/move, real upload and group upload, study tabs with mocked generation, quiz start/score/retake with mocked APIs, notes create/rename/move/delete, theme, locale, profile save, password mismatch, generation focus, chat off-topic mock, upload-limit UI, sign-out.

`e2e/documents.spec.ts` was updated so delete and “Remove from folder” confirm through the in-app `alertdialog` instead of `window.confirm`.

## 4. Live browser verification

Signed in as the E2E Clerk user on `http://localhost:3000`.

| Flow | Result | Evidence |
|------|--------|----------|
| Upload page usage meter | PASS | “42 uploads this month (unlimited)” |
| Real TXT upload + Ready | PASS | Playwright `upload.spec.ts` 2/2; document page showed Ready, 1 chunk |
| Focus dialog → whole document | PASS | Dialog “How should we generate your study materials?” |
| Live summary | PASS | Photosynthesis summary, 5 key points, 4 topics |
| Live flashcards | PASS | Tab “Flashcards 15”; next card moved 1/15 → 2/15; questions matched the fixture |
| Live quiz generation | FAIL (backend) | `POST /api/generate/quiz` 500; Zod missing `difficulty`. UI timed out to “No quiz yet” + Generate Quiz |
| Live chat | PASS | Question about light energy; answer described chemical energy / glucose and oxygen; `POST /api/chat` 200 |
| Group study page | PASS | `/documents/group/…` showed 2 files, View / File actions, four tabs, study-set focus dialog |
| Notes create/save/manager | PASS | Earlier live QA plus notes spec 7/7 after the move-menu viewport fix |
| Account profile + password mismatch | PASS | Earlier live QA plus settings spec |
| Auth pages EN/SQ, forgot, signup, reset expired | PASS | Earlier live QA |
| Responsive 375 / 768 | PASS | Study tabs fit at 375px with no horizontal overflow; documents library at 768px; mobile drawer opens |
| Admin dashboard | NOT TESTED | E2E user is not a superuser; `/admin` redirects away |
| Delete account | NOT TESTED | Confirm dialog was not opened (destructive) |

## 5. Feature matrix

### AUTH
| ID | Status | Notes |
|----|--------|-------|
| AUTH-01 | PASS | Clerk sign-in UI and authenticated session |
| AUTH-02 | NOT TESTED | Would create a real account |
| AUTH-03 | NOT TESTED | Clerk load-failure fallback not forced |
| AUTH-04 | PASS | smoke spec |
| AUTH-05 | PASS | zzz-sign-out spec |
| AUTH-06 | PASS | Authenticated API calls during upload/generation/chat |
| AUTH-07 | BLOCKED | Needs a public Clerk webhook URL |
| AUTH-08 | PASS | Legacy login/signup pages render and are translated |
| AUTH-09 | PASS | Forgot/reset pages render; reset shows expired-link state |
| AUTH-10 | PASS | Session-backed pages load user data |

### NAV / PREF / DASH
| ID | Status | Notes |
|----|--------|-------|
| NAV-01–06 | PASS | Desktop sidebar, mobile drawer, contact, legal footer |
| PREF-01–02 | PASS | Theme and EN/SQ toggles |
| PREF-03 | NOT TESTED | Live generation was run in English only |
| DASH-01–05 | PASS | Greeting, stats, recent docs, upload shortcut |

### LIB / UPL / PROC
| ID | Status | Notes |
|----|--------|-------|
| LIB-01–10 | PASS | List, search, folders, move, delete via ConfirmDialog |
| UPL-01–09 | PASS | Real upload, group upload, usage meter, mocked cap UI |
| PROC-01–03 | PASS | Uploaded TXT reached Ready with chunk count |

### FOCUS / GEN / SUM / FC / QUIZ / CHAT / GRP
| ID | Status | Notes |
|----|--------|-------|
| FOCUS-01, FOCUS-03 | PASS | Required dialog and “Change generation focus” |
| FOCUS-02 | PASS | Mocked off-topic path in document-detail spec; live off-topic focus NOT TESTED |
| GEN-01–03 | PASS | Summary and flashcards generated live; quiz generation FAIL at API |
| SUM-01–03 | PASS | Live summary content |
| SUM-04 | NOT TESTED | Add selection to note |
| FC-01–03 | PASS | Live cards plus study-content spec (mocked copy) |
| FC-04 | PASS | Difficulty stored server-side; still hidden in UI |
| QUIZ-01–05 | PASS | Mocked study-content spec. Live quiz blocked by generation 500 |
| CHAT-01–04, CHAT-06 | PASS | Live RAG answer; off-topic mock; session save |
| CHAT-05 | NOT TESTED | Monthly chat cap not exhausted |
| CHAT-07–08 | NOT TESTED | Retry card and selection-to-note |
| GRP-01–03 | PASS | Group upload spec and live group page |

### NOTE / ACC / ADM / PLAT / RESP
| ID | Status | Notes |
|----|--------|-------|
| NOTE-01–03, NOTE-06–07 | PASS | Bubble, dock, editor, manager, folders |
| NOTE-04–05, NOTE-08 | NOT TESTED | Tables, drawing, selection-to-note |
| ACC-01, ACC-03 | PASS | Profile save; password mismatch |
| ACC-02 | NOT TESTED | Change-email stub |
| ACC-04 | NOT TESTED | Delete account not executed |
| ADM-01, ADM-04 | PASS | Non-superuser `/admin` redirect |
| ADM-02–03 | NOT TESTED | Superuser session unavailable |
| PLAT-01 | NOT TESTED | GA ID not asserted |
| PLAT-02–04 | PASS | Storage upload, Pinecone index, OpenAI summary/flashcards/chat |
| PLAT-05 | PASS | Still no payments UI |
| RESP-01–02 | PASS | Drawer below `lg`; notes dock contract kept |
| RESP-03 | NOT TESTED | Admin table/cards need a superuser |
| RESP-04 | NOT TESTED | Selection-to-note bars |

## 6. UI bugs fixed in the redesign

| ID | Result |
|----|--------|
| BUG-01 Admin i18n | Fixed — `admin.*` keys in EN and SQ |
| BUG-02 DocumentCard menu i18n | Fixed |
| BUG-03 Forgot/reset i18n | Fixed |
| BUG-04 AuthControls / AuthPageHeader i18n | Fixed; `AuthLanguageSwitcher` added |
| BUG-05 FileUploader English fallbacks | Fixed |
| BUG-06 Search key | Not a bug — `folder.search` is “Search folders and documents…” |
| BUG-07 `window.confirm` | Fixed — `ConfirmDialog` |
| BUG-08 Delete redirect | Fixed — `/sign-in` |
| BUG-09 `html lang` and zoom | Fixed — `lang={locale}`, viewport without `maximumScale` |
| BUG-13 Silent usage failure | Fixed — `uploader.usage.error` |

## 7. Outstanding backend / product issues (unchanged)

| ID | Status | Detail |
|----|--------|--------|
| BUG-10 | Open | `GET /api/quiz-variant` loads a quiz by id with the admin client and does not check ownership. `POST /api/quiz-result` inserts a result for any `quizId` without verifying the quiz belongs to the caller. |
| BUG-11 | Open | Unused upload reservations are not refunded. |
| BUG-12 | Open | Legacy `/auth/*` still cannot create a Clerk session. |
| Quiz generation 500 | Open | Live `POST /api/generate/quiz` failed because generated questions omitted required `difficulty`. Prompt already asks for the field. Left unchanged per backend-bug policy. |
| Quiz empty copy | Open | `quiz.empty.desc` still says “10-question”; the playable quiz is 9 questions from an ~18 pool. Pre-existing copy. |
| DEBT-01–03 | Open | Unused `stripe` dependency; README counts; CI upload secrets. |
| ACC-04 live delete | NOT TESTED | Redirect target is `/sign-in` in code. |

## 8. Files changed vs `dae130f`

Docs: `STUDYBUDDY_FUNCTIONALITY_AUDIT.md`, this file.

App: `src/app/globals.css`, `layout.tsx`, `account-settings/page.tsx`, `admin/page.tsx`, `documents/page.tsx`, `upload/page.tsx`, auth and Clerk sign-in/up pages.

Components: shell, dashboard, library, upload, study workspace, notes chrome, admin, auth, shared primitives (`PageHeader`, `EmptyState`, `StatusPill`, `ConfirmDialog`, `AuthLanguageSwitcher`).

Lib: `src/lib/i18n/translations.ts`, `src/lib/file-types.ts`, `src/lib/auth-clerk-appearance.ts`.

Tests / scripts: `e2e/documents.spec.ts`, `scripts/dev-sign-in-url.mjs` (local visual QA helper).

No API route, schema, or integration files were modified.

## 9. Follow-ups

1. Fix quiz generation so every question includes `difficulty`, then retest live quiz start, score, and retake.
2. Close BUG-10 and BUG-11 in a backend change set.
3. Sign in as a superuser to exercise ADM-02, ADM-03, and RESP-03.
4. Optional: notes tables/drawing, selection-to-note, delete-account confirm, Albanian live generation.
5. `dev` is ahead of `origin/dev` and has not been pushed.
