# StudyBuddy — Functionality Audit (pre-redesign)

Baseline: branch `dev` at commit `dae130f` (identical to `main` when the redesign started).
Purpose: inventory every existing capability so the redesign can be verified against it. Every feature has a stable ID that `STUDYBUDDY_POST_REDESIGN_AUDIT.md` reuses.

## 0. Stack summary

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16.2 (App Router; request gate lives in `src/proxy.ts`, not `middleware.ts`), React 19.2 |
| Styling | Tailwind CSS v4, shadcn v4 on Base UI (`@base-ui/react`), `tw-animate-css`, lucide-react icons |
| Fonts | Plus Jakarta Sans (`--font-sans`), JetBrains Mono (`--font-geist-mono`) |
| Auth | Clerk (primary) linked to Supabase users; legacy Supabase email/Google pages still routed |
| Data | Supabase Postgres (service-role client in API routes) + Supabase Storage |
| AI | OpenAI `gpt-4o-mini` (generation/chat), `text-embedding-3-small` (1024 dims), OpenAI Vision for images |
| Vectors | Pinecone (RAG for generation, chat, focus validation) |
| i18n | English + Albanian (`src/lib/i18n/translations.ts`, `useLanguage()`, `lang` cookie) |
| Analytics | Google Analytics (`GoogleAnalytics.tsx`) |
| Tests | Playwright e2e only (`e2e/*.spec.ts`); no unit tests |

## 1. Route map

| Route | File | Main UI | In `AppShell` | Access |
|-------|------|---------|---------------|--------|
| `/` | `src/app/page.tsx` | `DashboardContent` | Yes | Signed in |
| `/documents` | `src/app/documents/page.tsx` | inline page + `DocumentCard`, `FolderCard`, `CreateFolderDialog` | Yes | Signed in |
| `/documents/[id]` | `src/app/documents/[id]/page.tsx` | `DocumentDetailContent` | Yes | Signed in, owner (else 404) |
| `/documents/group/[groupId]` | `src/app/documents/group/[groupId]/page.tsx` | `GroupDetailContent` | Yes | Signed in, owner (else 404) |
| `/upload` | `src/app/upload/page.tsx` | `FileUploader` + features aside | Yes | Signed in |
| `/account-settings` | `src/app/account-settings/page.tsx` | inline forms | Yes | Signed in |
| `/admin` | `src/app/admin/page.tsx` | `AdminDashboard` | Yes | Superuser (server redirect otherwise) |
| `/sign-in/[[...]]` | `src/app/sign-in/...` | `AuthPageHeader` + `ClerkSignInPanel` | No | Public |
| `/sign-up/[[...]]` | `src/app/sign-up/...` | `AuthPageHeader` + `ClerkSignUpPanel` | No | Public |
| `/auth/login` | `src/app/auth/login/page.tsx` | Supabase email/password + Google | No | Public (legacy) |
| `/auth/signup` | `src/app/auth/signup/page.tsx` | Supabase sign-up + Google | No | Public (legacy) |
| `/auth/forgot-password` | `src/app/auth/forgot-password/page.tsx` | Supabase reset email | No | Public (legacy) |
| `/auth/reset-password` | `src/app/auth/reset-password/page.tsx` | Supabase password update | No | Public (legacy) |
| `/auth/callback` | `src/app/auth/callback/route.ts` | OAuth code exchange | — | Public (legacy) |

Public routes are declared in `src/proxy.ts` (`/sign-in`, `/sign-up`, `/auth/*`, `/api/webhooks/clerk`, `/api/auth/check-user`); everything else calls `auth.protect()`.

## 2. Component tree

```mermaid
flowchart TB
  RootLayout["RootLayout (layout.tsx)"] --> ThemeInitScript
  RootLayout --> GoogleAnalytics
  RootLayout --> ClerkProvider
  ClerkProvider --> SuperuserProvider --> ThemeProvider --> LanguageProvider --> NotesProvider --> TooltipProvider --> Pages
  Pages --> AppShell
  AppShell --> Sidebar
  Sidebar --> AuthControls
  AppShell --> MobileHeader
  AppShell --> LegalFooterLinks
  AppShell --> NotesShell
  NotesShell --> NotesBubble
  NotesShell --> NotesDock --> NotePanel --> NoteEditor
  NoteEditor --> NoteToolbar
  NoteEditor --> NoteDrawingCanvas
  NoteEditor --> TableSizeDialog
  NoteEditor --> TableOptionsMenu
  NotesDock --> NotesMobileBar
  NotesShell --> NotesManager --> NoteMoveMenu
  Pages --> DashboardContent --> StatsCard
  DashboardContent --> DocumentCard
  Pages --> DocumentsPage --> FolderCard --> CreateFolderDialog
  DocumentsPage --> DocumentCard
  Pages --> FileUploader
  Pages --> DetailContent["DocumentDetailContent / GroupDetailContent"]
  DetailContent --> GenerationFocusControls --> GenerationFocusDialog
  DetailContent --> SummaryPanel --> SelectableContent
  DetailContent --> FlashcardViewer
  DetailContent --> QuizInterface
  DetailContent --> ChatInterface --> ChatMarkdown
  ChatInterface --> SelectableContent
  Pages --> AdminDashboard
  Pages --> AuthPages["AuthPageHeader + ClerkSignInPanel / ClerkSignUpPanel / ClerkAuthLoadError"]
```

## 3. Feature inventory

Format per feature: **What** · **Where** · **Backend** · **Interaction** · **Expected** · **Test**.

### 3.1 Authentication & session (AUTH)

**AUTH-01 Clerk sign-in**
- What: email/password + social sign-in via Clerk.
- Where: `/sign-in`, `ClerkSignInPanel.tsx`, `AuthPageHeader.tsx`, `src/lib/auth-clerk-appearance.ts`.
- Backend: Clerk; `src/proxy.ts`.
- Interaction: enter identifier → password → submit.
- Expected: redirect into the app (`/`).
- Test: `e2e/smoke.spec.ts` (sign-in UI renders `input[name=identifier]`), `e2e/auth.setup.ts` (real login).

**AUTH-02 Clerk sign-up**
- Where: `/sign-up`, `ClerkSignUpPanel.tsx`.
- Backend: Clerk → `POST /api/webhooks/clerk` (`user.created`) links/creates Supabase user + `profiles` row.
- Expected: new account created, signed in.
- Test: manual (creates real accounts).

**AUTH-03 Clerk load failure fallback**
- What: if Clerk UI doesn't load within 8 s, show `ClerkAuthLoadError` with retry.
- Test: manual (block Clerk JS).

**AUTH-04 Route protection**
- What: unauthenticated users hitting any protected page are redirected to `/sign-in`.
- Where: `src/proxy.ts`.
- Test: `e2e/smoke.spec.ts`.

**AUTH-05 Sign out**
- Where: Clerk `UserButton` in `AuthControls` (sidebar footer + mobile header).
- Expected: session cleared, redirect to sign-in on next protected request.
- Test: `e2e/zzz-sign-out.spec.ts`.

**AUTH-06 Clerk ↔ Supabase account linking**
- What: on first API call, `requireApiUser()` → `linkClerkToSupabase()` matches by `clerk_id`/email or creates a Supabase user.
- Where: `src/lib/auth/require-api-user.ts`, `link-clerk-user.ts`, `app-user.ts`.
- Expected: every API call resolves the Supabase user id; failure → 500 "Failed to resolve user account".
- Test: any authenticated API call (e.g. `GET /api/me`).

**AUTH-07 Clerk webhook sync**
- `POST /api/webhooks/clerk` (Svix-verified): `user.created/updated` → link; `user.deleted` → full data purge.
- Test: NOT testable locally without a public webhook URL.

**AUTH-08 Legacy Supabase login / sign-up**
- Where: `/auth/login`, `/auth/signup` (fully translated, language toggle top-right), `GoogleSignInButton` (Supabase OAuth → `/auth/callback`).
- Backend: Supabase Auth; `POST /api/auth/check-user` (email-exists check during sign-up).
- Note: does not create a Clerk session, so a user signing in here is still bounced by `proxy.ts`. Legacy path kept for compatibility.
- Test: page renders and validates fields.

**AUTH-09 Legacy forgot / reset password**
- `/auth/forgot-password` (Supabase reset email), `/auth/reset-password` (set new password). English only.
- Test: page renders, validation messages.

**AUTH-10 Current user endpoint**
- `GET /api/me` → `{ supabaseUserId, email, firstName, lastName, isSuperuser }`.

### 3.2 Navigation & shell (NAV)

**NAV-01 Desktop sidebar** (`Sidebar.tsx`, `lg+` fixed `w-64`)
- Brand (graduation-cap tile + "StudyBuddy" + tagline), nav items with descriptions: Dashboard, Documents, Upload, Account Settings, Admin (superuser only), Contact (external marketing URL).
- Active item highlighted by pathname.
- Test: `e2e/navigation.spec.ts` (links by accessible name `/Documents/`, `/Upload/`, `/Dashboard/`, `/Account Settings/`).

**NAV-02 Mobile/tablet drawer** (`AppShell.tsx`, `< lg`)
- Header with "Open menu" button, brand, `AuthControls`; sidebar slides in with overlay; overlay click / X / nav click closes.
- Test: `e2e/navigation.spec.ts` (mobile viewport, `button "Open menu"`, `complementary` landmark).

**NAV-03 "What you can do" feature card** in sidebar (static list: summaries, flashcards, quizzes).

**NAV-04 Signed-in indicator** — sidebar footer shows user name/email + `UserButton`.

**NAV-05 Legal footer links** — privacy + terms (external, translated), fixed bottom-right on `lg+`.

**NAV-06 Contact link** — external `marketingContactUrl()`.

### 3.3 Preferences (PREF)

**PREF-01 Theme light/dark** — sidebar toggle; persisted in cookie + localStorage; `ThemeInitScript` prevents flash. Test: `e2e/settings.spec.ts` (buttons "Dark"/"Light", `html.dark`).

**PREF-02 Language EN/SQ** — sidebar toggle (and on legacy auth pages); `lang` cookie + localStorage; server components read cookie via `getLocale()`. Test: `e2e/settings.spec.ts` (buttons "SQ"/"EN", heading "Paneli").

**PREF-03 AI output language** — generation and chat requests pass `locale`; Albanian output when `sq`.

### 3.4 Dashboard (DASH)

**DASH-01 Greeting + title** — "Welcome back, {name}" (first name from Supabase profile), heading "Dashboard".
**DASH-02 Stats** — Documents, Flashcards, Quizzes, Attempts (server-side `getUserStats`; also `GET /api/stats`). Test: `e2e/dashboard.spec.ts`.
**DASH-03 Recent documents** — up to N latest docs as `DocumentCard`s; "View all" → `/documents`. Test: `e2e/dashboard.spec.ts`.
**DASH-04 Empty state** — "No documents yet" + "Upload your first document" link. Test: `e2e/dashboard.spec.ts`.
**DASH-05 Upload shortcut** — header button → `/upload`.

### 3.5 Library — documents & folders (LIB)

Page: `src/app/documents/page.tsx`. APIs: `GET /api/documents`, `GET/POST /api/document-groups`, `PATCH/DELETE /api/document-groups/[id]`, `PATCH/DELETE /api/documents/[id]`.

**LIB-01 List documents & folders** — folders section + unfiled documents section; loading spinner. Test: `e2e/documents.spec.ts`, `authenticated.spec.ts`.
**LIB-02 Search** — client filter over folder names + document names; "No documents match …" state. Test: `documents.spec.ts`.
**LIB-03 Create folder** — "New Folder" → `CreateFolderDialog` ("Folder name", "Create"). Test: `documents.spec.ts`.
**LIB-04 Rename folder** — folder card menu → "Rename" → dialog "Rename folder" → "Save". Test: `documents.spec.ts`.
**LIB-05 Delete folder** — menu "Delete folder" → confirm modal → deletes folder **and its documents** (storage, vectors, generated content). Test: `documents.spec.ts`.
**LIB-06 Folder document count** — "1 document" / "N documents". Test: `documents.spec.ts`.
**LIB-07 Move document to folder / remove from folder** — `DocumentCard` menu (Base UI Menu) → folder list → `PATCH /api/documents/[id] {groupId}`; moving invalidates the group's generated content. Test: `documents.spec.ts`.
**LIB-08 Delete document** — card menu "Delete" → `window.confirm` → `DELETE /api/documents/[id]` (storage + Pinecone + content). Test: `documents.spec.ts`.
**LIB-09 Document card** — name, file-type badge, status badge (Processing/Ready/Error), date, chunk count; click → `/documents/[id]`.
**LIB-10 Upload shortcut** — header link to `/upload`.

### 3.6 Upload & quotas (UPL)

Component: `FileUploader.tsx`. APIs: `GET /api/upload/usage`, `POST /api/upload/reserve`, `POST /api/documents`, signed `PUT` to Supabase Storage, `PATCH /api/documents/[id]`, `POST /api/process`, `POST /api/document-groups`.

**UPL-01 File picking** — drag & drop or click (`#file-input`), multi-select. Accepted: PDF, DOCX, PPTX, TXT, PNG, JPEG, HEIC/HEIF; max 20 MB each; invalid files rejected with a message.
**UPL-02 Selected-file list** — name, size, remove button before upload.
**UPL-03 Monthly usage meter** — "{used} of {limit} uploads this month", reset date; unlimited state; hidden if the usage request fails.
**UPL-04 At-limit block** — "You have reached your monthly upload limit…" and disabled upload button. Test: `e2e/upload-limits.spec.ts` (mocked).
**UPL-05 Batch reservation** — `POST /api/upload/reserve {count}` reserves quota before uploading; 429 shows limit message.
**UPL-06 Single upload** — "Upload & Process" → per-file progress (uploading → processing → done) → redirect to `/documents/[id]`. Test: `e2e/upload.spec.ts` (real backend).
**UPL-07 Multi-file upload → auto folder** — "Upload & Process N Files" creates a document group and redirects to `/documents/group/[id]`. Test: `e2e/group-upload.spec.ts` (real backend).
**UPL-08 Per-file error + retry** — failed rows show the error; retry available.
**UPL-09 Default limits** — 15 uploads/month, per-user overrides via admin; period = calendar month in the user's timezone.

### 3.7 Document processing (PROC)

**PROC-01 Extraction** — `POST /api/process`: download from storage, extract (pdf-parse, mammoth, officeparser, plain text, OpenAI Vision OCR for images incl. HEIC conversion).
**PROC-02 Chunk + embed** — 1000/200 splitter, embeddings to Pinecone with `documentId`/`userId` metadata; `documents.status` → `ready`/`error`, `chunk_count` stored.
**PROC-03 Status polling** — single-document page polls `GET /api/documents/[id]` every 3 s while `processing`; shows processing / error banners.

### 3.8 Generation focus (FOCUS)

**FOCUS-01 Required focus dialog** — first visit to a ready doc/group without generated content opens "How should we generate your study materials?" with "Generate material on the entire document/study set" vs "Generate material focusing specifically on…" (`#generation-focus` input) → "Generate". Test: `document-detail.spec.ts`, `study-content.spec.ts`.
**FOCUS-02 Focus validation** — `POST /api/generate/validate-focus` (Pinecone similarity); off-topic → 422 → alert "…" inside dialog. Test: `document-detail.spec.ts` (mocked).
**FOCUS-03 Change focus** — "Change generation focus" button + "Focused on: {topic}" badge; changing focus regenerates all materials. Test: `document-detail.spec.ts`.

### 3.9 AI generation pipeline (GEN)

**GEN-01 Parallel generation** — `useParallelGenerate` fires `POST /api/generate/{summary|flashcards|quiz}` and polls `GET /api/content` (fallback 60 s poll, timeout state).
**GEN-02 Caching** — content cached per document/group + locale + focus; regenerate with `{ regenerate: true }`.
**GEN-03 Off-topic recovery** — 422 `off_topic` reopens the focus dialog.

### 3.10 Summary (SUM)

**SUM-01 Summary view** — `SummaryPanel`: summary paragraph(s), key points list, topics chips. Test: `study-content.spec.ts`.
**SUM-02 Loading / empty / timeout** — skeleton; empty + "Generate Summary"/regenerate. Test: `document-detail.spec.ts` ("Generate Summary").
**SUM-03 Regenerate** — ghost button regenerates.
**SUM-04 Add selection to note** — select text → "Add to note" (requires an open note).

### 3.11 Flashcards (FC)

**FC-01 Card flip** — click card ("Click to reveal answer") → 3D flip to answer. Test: `study-content.spec.ts`.
**FC-02 Navigation** — previous/next chevron buttons, dot indicators, counter, restart. Test: `study-content.spec.ts`.
**FC-03 Regenerate / loading / empty states.**
**FC-04 Difficulty** — stored per card (easy/medium/hard), not shown in UI.

### 3.12 Quiz (QUIZ)

**QUIZ-01 Start** — "Start Quiz". Test: `study-content.spec.ts`.
**QUIZ-02 Answer** — option buttons; immediate correct/incorrect feedback + explanation; "Next Question"; "Question X of N" + progress bar.
**QUIZ-03 Results** — "See Results" → percentage, "X / N correct", feedback message (e.g. "Need more practice"); `POST /api/quiz-result`.
**QUIZ-04 Retake with variant** — "Retake Quiz" → `GET /api/quiz-variant?quizId=` (9 questions balanced by difficulty, shuffled answers).
**QUIZ-05 Regenerate / loading / empty / variant-error states.**

### 3.13 AI chat (CHAT)

**CHAT-01 Streaming RAG chat** — `useChat` → `POST /api/chat` (Pinecone retrieval + OpenAI stream), Markdown rendering (`ChatMarkdown`, GFM). Test: `study-content.spec.ts`, `document-detail.spec.ts` (mocked).
**CHAT-02 Composer** — placeholder "Ask anything about this document…", Enter sends, Shift+Enter newline.
**CHAT-03 Suggestions** — empty-state suggestion chips fill the input.
**CHAT-04 Session persistence** — `GET/POST /api/chat-session` (load on mount, save after replies, `keepalive` on unmount).
**CHAT-05 Monthly chat limit** — `GET /api/chat/usage` usage footer; `chat_limit_exceeded` message; default 20/month.
**CHAT-06 Off-topic guard** — irrelevant questions get an off-topic assistant reply.
**CHAT-07 Retry** — failed assistant reply shows an error card with retry (`reload()`).
**CHAT-08 Add selection to note** — via `SelectableContent`.

### 3.14 Group study sets (GRP)

**GRP-01 Group detail** — `/documents/group/[groupId]`: header, file list, same four tabs over all documents in the group. Test: `group-upload.spec.ts`, `documents.spec.ts`.
**GRP-02 File list actions** — per-file menu: view, "Remove from folder", delete. Removing/moving invalidates and regenerates group content. Test: `documents.spec.ts`.
**GRP-03 Back to documents** — "All documents" button. Test: `document-detail.spec.ts`.

### 3.15 Notes (NOTE)

Provider: `NotesProvider` (global). APIs: `GET/POST /api/notes`, `GET/PATCH/DELETE /api/notes/[id]`, `GET/POST /api/note-folders`, `PATCH/DELETE /api/note-folders/[id]`.

**NOTE-01 Notes bubble (FAB)** — button "Notes" → menu: "View notes", "Create note", open dock, close all. Test: `notes.spec.ts`.
**NOTE-02 Notes dock** — desktop right panel (`w-80`/`xl:w-96`, main content padded), mobile full-screen sheet with body scroll lock; minimise → `NotesMobileBar`. Tabs for up to 6 open notes (toast at cap); state persisted in sessionStorage.
**NOTE-03 Note editing** — title input + TipTap editor (bold/italic/underline/highlight colours, lists, undo/redo); debounced autosave (800 ms) with saving/saved indicator. Test: `notes.spec.ts`.
**NOTE-04 Tables** — insert with size dialog, edit handle menu (add/remove rows/cols, delete table).
**NOTE-05 Drawing** — draw mode overlay (perfect-freehand), pen/eraser, colours, clear; stored as `drawing_data`.
**NOTE-06 Notes manager** — dialog "Your notes": folder filter ("All notes", folders), note rows with Rename / Move note / Delete; "New folder" ("New note folder" dialog). Test: `notes.spec.ts`.
**NOTE-07 Note folders** — create/rename/delete (deleting unlinks notes).
**NOTE-08 Add selection to note** — floating "Add to note" button near the selection (desktop) / bottom bar (mobile) inserts into the focused note.

### 3.16 Account (ACC)

Page: `/account-settings`. APIs: `GET/PATCH /api/account`, `PATCH /api/account/change-email`, `PATCH /api/account/change-password`, `DELETE /api/account/delete`.

**ACC-01 Profile name** — "First Name", "Last Name", "Save Profile" → "Profile saved successfully." Test: `settings.spec.ts`.
**ACC-02 Change email** — form; API is a stub returning 400 (directs to Clerk) — existing behaviour.
**ACC-03 Change password** — "New Password", "Confirm Password", "Update Password"; client validation "Passwords do not match."; API stub (400). Test: `settings.spec.ts`.
**ACC-04 Delete account** — confirm flow → `DELETE /api/account/delete` (Clerk user, storage, vectors, all rows) → redirect (currently `/auth/login`).

### 3.17 Admin (ADM)

**ADM-01 Superuser detection** — email allowlist (`SUPERUSER_EMAILS`/`NEXT_PUBLIC_SUPERUSER_EMAILS`); `SuperuserProvider` (SSR seed) + `useIsSuperuser()`; sidebar link only for superusers.
**ADM-02 User list** — `GET /api/admin/users`: email, name, upload usage/limit, chat usage/limit; desktop table, mobile cards.
**ADM-03 Limit management** — `PATCH /api/admin/users/[id]` actions: set/reset/remove upload limit, reset usage, set/reset/remove chat limit, reset chat usage.
**ADM-04 Access control** — non-superusers redirected from `/admin`; API returns 403.

### 3.18 Integrations & platform (PLAT)

**PLAT-01 Google Analytics** — `NEXT_PUBLIC_GA_MEASUREMENT_ID`.
**PLAT-02 Supabase Storage** — signed uploads, deletes on document removal.
**PLAT-03 Pinecone** — upsert on processing, delete on document removal, query for RAG.
**PLAT-04 OpenAI** — generation, chat, embeddings, vision.
**PLAT-05 Payments** — **none implemented**. `stripe` is a dependency but is never imported; no subscription tables or pricing UI exist.

### 3.19 Responsive behaviour (RESP)

**RESP-01** Sidebar fixed on `lg+`, drawer below.
**RESP-02** Notes dock: right panel on `lg+`, full-screen sheet + mobile bar below.
**RESP-03** Admin: table on desktop, cards on mobile.
**RESP-04** Selection-to-note: bottom bar on mobile, floating button on desktop.

## 4. Existing design problems

1. Generic SaaS look: four coloured stat cards (indigo/emerald/amber/rose), repeated rounded card grids, icon-in-tinted-square headers everywhere.
2. Sidebar is dense: every nav item has an icon tile + description; a decorative "features" card takes space; heavy gradient logo shadow.
3. Inconsistent page padding (`account-settings` uses `px-6 py-10`), grids using `md:grid-cols-2` instead of mobile-first.
4. Hard-coded `bg-green-50` on forgot-password (invisible-ish in dark mode).
5. Hover-only document actions (`opacity-0 group-hover:opacity-100`) — undiscoverable on touch.
6. Mixed confirm patterns: `window.confirm()`, a bespoke folder-delete modal, and `AlertDialog`.
7. Weak typographic hierarchy (most headings `text-2xl font-bold`, little contrast between levels).
8. Legal footer fixed bottom-right can overlap content.
9. Accessibility: `lang="en"` fixed, `maximumScale: 1` blocks zoom, toggles lack `aria-pressed`, flashcards not keyboard-operable.

## 5. Known bugs, gaps and technical debt

| ID | Type | Description | Location |
|----|------|-------------|----------|
| BUG-01 | i18n | Admin page entirely English | `AdminDashboard.tsx`, `admin/page.tsx` |
| BUG-02 | i18n | `DocumentCard` menu strings English ("Move to folder", "Remove from folder", "Delete") | `DocumentCard.tsx` |
| BUG-03 | i18n | Forgot/reset password pages English only | `auth/forgot-password`, `auth/reset-password` |
| BUG-04 | i18n | `AuthControls` ("Sign in"/"Sign up") and `AuthPageHeader` hard-coded | components |
| BUG-05 | i18n | Some `FileUploader` error fallbacks English | `FileUploader.tsx` |
| BUG-06 | i18n | Documents search uses `folder.search` key instead of `documents.search` | `documents/page.tsx` |
| BUG-07 | UX | `window.confirm()` for destructive deletes | documents page, group detail |
| BUG-08 | Flow | Account deletion redirects to legacy `/auth/login` instead of `/sign-in` | `account-settings/page.tsx` |
| BUG-09 | a11y | `<html lang="en">` regardless of locale; pinch-zoom disabled | `layout.tsx` |
| BUG-10 | Security (backend) | `/api/quiz-variant` and `POST /api/quiz-result` don't verify quiz ownership | API routes |
| BUG-11 | Backend | Unused upload reservations are never refunded | `015_upload_limits.sql` |
| BUG-12 | Auth | Legacy Supabase auth pages cannot create a Clerk session | `/auth/*` |
| BUG-13 | Silent failure | Upload usage request failure hides the usage meter silently | `FileUploader.tsx` |
| DEBT-01 | Deps | `stripe` installed but unused | `package.json` |
| DEBT-02 | Docs | README describes older flashcard/quiz counts | `README.md` |
| DEBT-03 | Tests | Real upload specs need OpenAI/Pinecone keys not in CI | `.github/workflows/test.yml` |

Decision for this redesign: fix UI-only bugs (BUG-01–09); document backend bugs (BUG-10–13) without changing them.

## 6. Redesign risks

| Risk | Mitigation |
|------|-----------|
| e2e selectors depend on class names (`.group` on document/folder cards, `.rounded-xl.border` on note rows, `.group.flex.items-center` on group file rows), lucide chevron icons on flashcards, accessible names and exact copy | Keep these classes/icons/labels; update specs in the same commit if anything must change |
| Base UI `render` prop pattern on `Button`/`Menu` | Keep the primitives' API; only change styling variants |
| Flashcard 3D flip uses inline transform styles | Keep the mechanism, restyle surfaces |
| `SelectableContent` portal positioning | Don't change its positioning logic |
| `AppShell` padding coupled to notes dock width | Keep the `lg:pr-80 xl:pr-96` contract |
| Clerk appearance + shadcn theme | Restyle only via `appearance` and CSS variables |
| i18n parity | Every new key added to both `en` and `sq` |
| Brand palette | `:root` / `.dark` colour values remain byte-identical |

## 7. How to test (baseline)

- Static: `npm run lint`, `npx tsc --noEmit`, `npm run build`.
- E2E: `npm run test:e2e` (needs `.env.local` with Clerk test keys, `E2E_CLERK_USER_EMAIL/PASSWORD`, Supabase; upload specs need OpenAI + Pinecone).
- Live: browser walk-through of upload → processing → generation → quiz → chat → notes with a small TXT fixture.
