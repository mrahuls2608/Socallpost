<div align="center">

# Socallpost

**One app to manage all your social media pages.**
Create pages, link Instagram, YouTube, LinkedIn and X, then post or schedule to all of them at once, from your phone or by asking Claude.

React Native (Expo) · Node.js + Express · MongoDB · Claude MCP connector

</div>

<p align="center">
  <a href="docs/demo/socallpost-demo.mp4"><img src="docs/demo/poster.jpg" width="720" alt="Watch the Socallpost demo video" /></a><br />
  <b><a href="docs/ad/socallpost-ad.mp4">▶ Watch the 45-second ad</a></b> · <a href="docs/demo/socallpost-demo.mp4">Full 4½-minute demo</a> · <a href="docs/WORKFLOW.md">Complete workflow, step by step</a> · <b><a href="docs/SETUP.md">Setup guide: clone to live posting</a></b>
</p>

<p align="center">
  <img src="docs/screenshots/02-home.png" width="230" alt="Home" />
  <img src="docs/screenshots/05-page-detail.png" width="230" alt="Page with linked accounts" />
  <img src="docs/screenshots/07-compose.png" width="230" alt="Create post" />
</p>

---

## Contents

1. [What it does](#what-it-does)
2. [Screenshots](#screenshots) and the [complete workflow with demo video](docs/WORKFLOW.md)
3. [How it fits together](#how-it-fits-together)
4. [Do I need to host it?](#do-i-need-to-host-it)
5. [Run it locally](#run-it-locally)
6. [Run the app on your phone](#run-the-app-on-your-phone)
7. [Deploy the backend for free (MongoDB Atlas + Render)](#deploy-the-backend)
8. [Landing page and web app (free)](#landing-page-and-web-app)
9. [Build the Android APK](#build-the-android-apk)
10. [Link real Instagram, YouTube, LinkedIn and X accounts](#link-real-accounts)
11. [Write and auto-post with Claude (MCP)](#claude-connector)
12. [API](#api)
13. [Security](#security)
14. [Tests](#tests)
15. [Project structure](#project-structure)
16. [Limits and next steps](#limits-and-next-steps)

---

## What it does

| | |
|---|---|
| **Pages** | Create a page for each brand, business or creator profile you run (for example "Bloom Bakery"). Each page has its own color, category and description. |
| **Linked accounts** | Link one Instagram, YouTube, LinkedIn and X account to each page with the platform's own sign-in (OAuth). Socallpost shows followers, posts and views, and tells you when an account needs reconnecting. |
| **Post everywhere** | Write once, pick the platforms, and post now. Socallpost checks each platform's rules as you type: X's 280 characters, Instagram needs an image or video, YouTube needs a video and a title. |
| **Schedule and auto-post** | Pick a date and time. The server publishes the post automatically at that time, even when your phone is off. Failed platforms can be retried on their own. |
| **Drafts** | Save ideas and finish them later. |
| **Dashboard** | Total followers, followers per platform, what's coming up and what was posted recently. |
| **Claude connector** | Connect Claude to Socallpost. Ask Claude to write a week of posts for a page, and it schedules them for you. |
| **Demo mode** | Before you have developer keys for a platform, you can "link" it in demo mode and try the whole flow. Nothing is sent to the real platform, and demo accounts are clearly labelled. |

## Screenshots

| Sign in | Home | Pages |
|---|---|---|
| <img src="docs/screenshots/01-login.png" width="240" /> | <img src="docs/screenshots/02-home.png" width="240" /> | <img src="docs/screenshots/04-pages.png" width="240" /> |

| Page and linked accounts | Linking an account (demo) | Create post |
|---|---|---|
| <img src="docs/screenshots/05-page-detail.png" width="240" /> | <img src="docs/screenshots/15-demo-consent.png" width="240" /> | <img src="docs/screenshots/07-compose.png" width="240" /> |

| Schedule | Posts | Post detail |
|---|---|---|
| <img src="docs/screenshots/08-compose-schedule.png" width="240" /> | <img src="docs/screenshots/09-posts.png" width="240" /> | <img src="docs/screenshots/10-post-detail.png" width="240" /> |

| Claude connector | Settings |
|---|---|
| <img src="docs/screenshots/11-claude.png" width="240" /> | <img src="docs/screenshots/12-settings.png" width="240" /> |

Screenshots were taken from the app running in a browser at phone size, with the sample data from `npm run seed:demo`.

For the whole flow from sign-up to Claude auto-posting, see the **[demo video](docs/demo/socallpost-demo.mp4)** and the **[step-by-step workflow](docs/WORKFLOW.md)**.

## How it fits together

```
 ┌──────────────────────┐        ┌───────────────────────────────┐        ┌──────────────┐
 │  Socallpost app      │ HTTPS  │  Socallpost API (Node/Express)│        │  MongoDB     │
 │  (Android / iOS APK) │ ─────▶ │  • accounts & sessions        │ ─────▶ │  (Atlas or   │
 └──────────────────────┘        │  • pages, posts               │        │   local)     │
                                 │  • OAuth linking              │        └──────────────┘
 ┌──────────────────────┐        │  • scheduler (auto-posting)   │
 │  Claude (Desktop /   │  MCP   │  • /mcp Claude connector      │ ─────▶  Instagram · YouTube
 │  Claude Code)        │ ─────▶ │                               │         LinkedIn · X APIs
 └──────────────────────┘        └───────────────────────────────┘
```

- The **app** is the screen you use. It stores only your sign-in session, in the phone's secure storage.
- The **API** holds your data in **MongoDB**, keeps the platform access tokens encrypted, talks to Instagram, YouTube, LinkedIn and X, and runs the **scheduler** that publishes posts on time.
- **Claude** connects to the same API through the MCP connector at `/mcp`.

## Do I need to host it?

**Yes, the backend needs to run somewhere, and the app installs as an APK.** It cannot be phone-only, for three reasons:

1. **Platform sign-in needs secrets.** Instagram, LinkedIn, YouTube and X give your app a client secret. It must live on a server; anything inside an APK can be extracted.
2. **Scheduled posts must go out when your phone is off.** The server's scheduler does this.
3. **MongoDB** is a database server, and Claude needs a URL to reach.

Everything can run for free:

| Piece | Where | Cost |
|---|---|---|
| Database | MongoDB Atlas, M0 cluster | Free |
| API | Render free web service | Free |
| Keep-awake pinger | cron-job.org or UptimeRobot, opening `/health` every 10 minutes | Free |
| App | APK built with EAS, installed on your phone | Free |

Free plans and their limits change, so check each service's pricing page when you sign up.

## Run it locally

Requirements: Node.js 20+, and MongoDB (Docker is easiest).

```bash
git clone https://github.com/mrahuls2608/Socallpost.git
cd Socallpost

# 1. MongoDB
docker run -d --name socallpost-mongo -p 27017:27017 mongo:7

# 2. API (http://localhost:4000)
cd server
npm install
cp .env.example .env          # defaults work for local development
npm run dev

# 3. Optional: sample pages, linked demo accounts and posts
npm run seed:demo             # sign in with demo@socallpost.app / Demo12345

# 4. App (in another terminal)
cd ../mobile
npm install
npx expo start                # press w for the browser, or scan the QR code
```

In development every platform runs in **demo mode** until you add its keys (see [Link real accounts](#link-real-accounts)).

Alternatively, run MongoDB and the API together:

```bash
JWT_SECRET=$(openssl rand -hex 32) ENCRYPTION_KEY=$(openssl rand -hex 32) docker compose up --build
```

## Run the app on your phone

1. Put your phone and computer on the same Wi‑Fi.
2. Find your computer's local IP address, for example `192.168.1.20`.
3. Start the API with `PUBLIC_API_URL=http://192.168.1.20:4000 npm run dev`.
4. Start the app with `EXPO_PUBLIC_API_URL=http://192.168.1.20:4000 npx expo start` and scan the QR code with **Expo Go**.

You can also change the server address inside the app: **Settings → Server address**, or "change" on the sign-in screen.

## Deploy the backend

### 1. MongoDB Atlas (free)

1. Create a free account at mongodb.com/atlas and an **M0** cluster.
2. **Database Access**: add a user with a strong password.
3. **Network Access**: allow your host's IP addresses, or `0.0.0.0/0` if your host has no fixed IP.
4. **Connect → Drivers**: copy the connection string and add a database name:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/socallpost`

### 2. Render (or any Docker host)

1. Create a free account at render.com. In Render: **New → Blueprint**, then pick this repository. It reads [`render.yaml`](render.yaml), which uses the **free** plan.
2. Fill in `MONGODB_URI` (from Atlas) and `PUBLIC_API_URL` (your service URL, for example `https://socallpost-api.onrender.com`). Render generates `JWT_SECRET` and `ENCRYPTION_KEY` for you.
3. Deploy, then open `https://YOUR-API/health`. It should show `{"ok":true,"db":"up"}`.

In Atlas **Network Access**, allow `0.0.0.0/0`, because Render's free plan has no fixed IP address.

### 3. Keep the server awake (free)

Render's free web services **go to sleep after 15 minutes without requests**. While asleep, the app is slow to open (about a minute) and **scheduled posts are not published** until something wakes the server. A free pinger keeps it awake:

1. Create a free account at cron-job.org (or UptimeRobot).
2. Add a job that opens `https://YOUR-API.onrender.com/health` **every 10 minutes**.
3. Done. The server stays awake, and scheduled posts go out within about 30 seconds of their time.

One always-on service fits in Render's free monthly hours (750 hours; a month has about 730). The free plan can still restart the server occasionally. If that happens in the middle of publishing, the scheduler picks the post up again and finishes it.

Any other host works the same way: build `server/Dockerfile` and set the variables from [`server/.env.example`](server/.env.example).

## Landing page and web app

`web/` is the public website, built around real screens from the app: a hero with two phones, a scrolling walkthrough where a sticky phone changes screen as you read each step, a feature grid, a Claude section, how it works, FAQ and a sign-up band. Motion is kept subtle: sections fade up as they appear, the phones drift slightly, and the Claude chat plays once. It's plain HTML, CSS and JavaScript with no build step, and it honours the phone's "reduce motion" setting.

The app screens in `web/img/` show sample data (Bloom Bakery and friends). To refresh them after the app changes, sign in to the app in a phone-sized browser window with the demo data from `npm run seed:demo` and take new screenshots.

<p align="center">
  <img src="docs/screenshots/landing-hero.png" width="420" alt="Landing page hero: Post once. Show up everywhere." />
  <img src="docs/screenshots/landing-claude.png" width="420" alt="Landing page: Ask Claude for a week of posts" />
</p>

The same Blueprint also deploys two free static sites:

| Service | What it is | Address (example) |
|---|---|---|
| `socallpost-web` | The landing page in `web/` | `https://socallpost-web.onrender.com` |
| `socallpost-app` | The app itself in the browser (Expo web build of `mobile/`) | `https://socallpost-app.onrender.com` |

Static sites on Render are free and don't sleep. After they're live:

1. **Point the web app at your API.** In `socallpost-app` → **Environment**, set `EXPO_PUBLIC_API_URL` to your API address, then **Manual Deploy**.
2. **Let the API accept the web app.** In `socallpost-api` → **Environment**:
   - set `CORS_ORIGINS` to the web app address, for example `https://socallpost-app.onrender.com`;
   - add `,https://socallpost-app.onrender.com` to the end of `APP_REDIRECT_PREFIXES` so linking accounts from the browser can return to it.
3. **Connect the landing page buttons.** Edit [`web/config.js`](web/config.js): set `webAppUrl` to the web app address and `androidApkUrl` to your APK link from EAS, then push. "Log in" and "Sign up" open `/login` and `/register` on the web app; "Download for Android" downloads the APK. Until they're set, those buttons show "Coming soon".

To preview the landing page locally: `cd web && python3 -m http.server 8080`, then open http://localhost:8080.

## Build the Android APK

The app is built in the cloud with **EAS Build**. You don't need Android Studio.

```bash
cd mobile
npm install -g eas-cli
eas login                      # free Expo account
eas init                       # links the project to your Expo account (once)
```

Edit [`mobile/eas.json`](mobile/eas.json) and set `EXPO_PUBLIC_API_URL` to your API's URL, for example `https://socallpost-api.onrender.com`. Then run:

```bash
eas build -p android --profile preview      # builds an installable .apk
```

When the build finishes, EAS gives you a link and a QR code. Open it on your phone to download and install the APK. For the Play Store, use `--profile production` (an `.aab`), then `eas submit -p android`.

For iOS, run `eas build -p ios --profile preview`. This needs an Apple Developer account.

## Link real accounts

Every platform uses the same callback address on your API:

```
https://YOUR-API/oauth/callback/<platform>      (instagram, youtube, linkedin or x)
```

Register that exact URL in each developer console, add the keys to the server's environment, and restart the API. The platform switches from **Demo** to **Live** in Settings.

<details>
<summary><b>Instagram</b></summary>

- Needs an Instagram **Business or Creator** account. Personal accounts cannot publish through the API.
- On developers.facebook.com, create an app, add the **Instagram** product, and choose **API setup with Instagram login**.
- Add the redirect URL `https://YOUR-API/oauth/callback/instagram`.
- Permissions: `instagram_business_basic`, `instagram_business_content_publish`.
- Set `INSTAGRAM_CLIENT_ID` and `INSTAGRAM_CLIENT_SECRET` (the Instagram app ID and secret).
- Until Meta approves your app (App Review), only accounts added as testers can link.
- Every Instagram post needs a public **https** image or video URL. Videos are published as Reels.
</details>

<details>
<summary><b>YouTube</b></summary>

- In Google Cloud Console, create a project and enable **YouTube Data API v3**.
- Set up the OAuth consent screen, then create an **OAuth client ID** of type **Web application**.
- Add the authorized redirect URI `https://YOUR-API/oauth/callback/youtube`.
- Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- Videos are uploaded from the public video URL in the post, with your title and caption as the description.
- Google uploads videos as **private** from projects that haven't passed its audit, and the default quota allows only a few uploads a day.
</details>

<details>
<summary><b>LinkedIn</b></summary>

- On linkedin.com/developers, create an app and add the products **Sign In with LinkedIn using OpenID Connect** and **Share on LinkedIn**.
- Add the redirect URL `https://YOUR-API/oauth/callback/linkedin`.
- Set `LINKEDIN_CLIENT_ID` and `LINKEDIN_CLIENT_SECRET`.
- Posts go to the **member's own profile**. Posting as a LinkedIn **company page** needs the Community Management API, which LinkedIn approves separately.
- Access lasts 60 days. After that, the app shows "Reconnect".
</details>

<details>
<summary><b>X (Twitter)</b></summary>

- On developer.x.com, create a project and app. Under **User authentication settings**, turn on OAuth 2.0 with type **Web App (confidential client)** and **Read and write** permissions.
- Add the callback URL `https://YOUR-API/oauth/callback/x`.
- Set `X_CLIENT_ID` and `X_CLIENT_SECRET`.
- How many posts you can publish depends on your X API plan. Check its limits.
- Images are uploaded with the post. For videos, the link is added to the text.
</details>

To turn demo mode off completely in production, set `SOCIAL_DEMO_MODE=false`.

<a id="claude-connector"></a>

## Write and auto-post with Claude (MCP)

Socallpost includes a **Claude connector** (an MCP server) at `https://YOUR-API/mcp`. With it, Claude can read your pages and create, schedule, publish and manage posts for you.

**1. Create a key.** In the app, go to **Settings → Claude connector → Create key**. Copy the `sp_...` key; it is only shown once.

**2. Add it to Claude.**

Claude Code:

```bash
claude mcp add --transport http socallpost https://YOUR-API/mcp --header "Authorization: Bearer sp_YOUR_KEY"
```

Claude Desktop (Settings → Developer → Edit config):

```json
{
  "mcpServers": {
    "socallpost": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://YOUR-API/mcp", "--header", "Authorization: Bearer ${SOCALLPOST_KEY}"],
      "env": { "SOCALLPOST_KEY": "sp_YOUR_KEY" }
    }
  }
}
```

**3. Ask Claude.** For example:

- *"Write 5 posts for Bloom Bakery about our Christmas menu and schedule one a day at 9 AM starting tomorrow."*
- *"Post 'We're open on Sunday!' to X and LinkedIn on all my pages now."*
- *"What's scheduled this week? Move Friday's post to Saturday at 6 PM."*
- *"Read my last 10 posts and plan next month's content in the same tone."*

Claude writes each post to fit each platform's limits, then calls Socallpost. Scheduled posts are published **automatically** by the server at their time. You can review and edit them in the app before then.

| Tool | What it does |
|---|---|
| `list_pages` | Your pages, linked platforms and follower counts |
| `get_posting_rules` | Character limits and media rules per platform |
| `list_posts` / `get_post` | Scheduled, published, draft and failed posts |
| `create_post` | One post: publish now, schedule, or save as a draft |
| `schedule_posts` | Up to 30 posts at once, for example a content calendar |
| `update_post` / `publish_post` / `delete_post` | Change, publish now (or retry failed platforms), delete |
| `get_dashboard` | Totals and what's coming up |

There is also a `content_plan` prompt that asks Claude to plan a batch of posts and show it to you before scheduling.

Keys can be revoked any time in the app. A key can use the API and the connector, but it cannot create or manage other keys.

## API

All endpoints are JSON. Send `Authorization: Bearer <access token or sp_ API key>`, except for the auth endpoints and the OAuth callbacks.

| Method | Path | |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Returns `user`, `accessToken` (15 min) and `refreshToken` (30 days, rotated on every use) |
| POST | `/api/auth/refresh`, `/api/auth/logout` | Refresh or revoke a session |
| GET / PATCH / DELETE | `/api/auth/me` | Profile; DELETE erases the account and all its data (password required) |
| GET / POST | `/api/pages` | List pages (with linked accounts), create a page |
| GET / PATCH / DELETE | `/api/pages/:id` | Page detail with post counts; edit; delete (removes its accounts and posts) |
| GET | `/api/platforms` | Whether each platform is `live`, `demo` or `unavailable` on this server |
| POST | `/api/pages/:id/connect/:platform` | Start linking. Body: `{ appRedirect }`. Returns `{ authUrl }` to open in a browser |
| GET | `/oauth/callback/:platform` | Where the platform sends the user back; redirects to the app |
| POST / DELETE | `/api/accounts/:id/sync`, `/api/accounts/:id` | Refresh profile stats; unlink |
| GET / POST | `/api/posts` | List (`?pageId=&status=scheduled`); create with `mode: now \| schedule \| draft` |
| GET / PATCH / DELETE | `/api/posts/:id` | Read, edit (draft, scheduled or failed posts), delete |
| POST | `/api/posts/:id/publish` | Publish now, or retry the platforms that failed |
| GET | `/api/dashboard` | Totals, per-platform followers, upcoming and recent posts |
| GET / POST / DELETE | `/api/keys` | API keys for the Claude connector (app sessions only) |
| POST | `/mcp` | Claude connector (MCP, Streamable HTTP) |
| GET | `/health` | Health check |

Create-post body:

```json
{
  "pageId": "…",
  "platforms": ["instagram", "x"],
  "content": { "text": "Fresh bread!", "mediaUrl": "https://…/bread.jpg", "mediaType": "image", "title": "(YouTube only)" },
  "mode": "schedule",
  "scheduledAt": "2026-12-20T09:00:00+05:30"
}
```

## Security

- **Passwords** are hashed with bcrypt (cost 12). Sign-in answers the same way, and in about the same time, whether or not the email exists.
- **Sessions**: short-lived JWT access tokens, plus refresh tokens stored only as SHA-256 hashes and rotated on every use. Reusing an old refresh token revokes the whole session family.
- **Platform tokens** are encrypted at rest with AES-256-GCM, are never returned by the API, and are deleted when you unlink an account or delete your account.
- **OAuth**: single-use `state` values that expire after 10 minutes and cannot be replayed, PKCE for X and YouTube, and an allowlist for the address the app is sent back to (no open redirects).
- **Isolation**: every query is scoped to the signed-in user. Other users' pages, accounts and posts return 404.
- **API keys** are stored hashed, shown once, revocable, and cannot manage other keys.
- Also: Helmet security headers, a strict CSP on the server's HTML pages, rate limits on sign-in and the API, request size limits, input validation with zod, and secrets redacted from logs.
- On the phone, the session is kept in the Android Keystore / iOS Keychain (`expo-secure-store`).
- Production refuses to start with the development secrets.

## Tests

```bash
cd server && npm test        # needs MongoDB on localhost:27017 (or set MONGODB_URI)
cd mobile && npx tsc --noEmit && npx expo lint
```

44 API tests cover:

- auth, refresh-token rotation and theft detection, and account deletion
- page CRUD and isolation between users
- the full demo OAuth linking flow: replay protection, cancel, open-redirect protection, token encryption and HTML escaping
- posting rules for every platform, publish now, scheduling and the scheduler, drafts, partial failures and retry
- API keys and the Claude MCP connector
- each real platform integration (Instagram, YouTube, LinkedIn, X) against recorded API responses

CI runs all of this on every push ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Project structure

```
server/                    Node.js API
  src/
    app.js                 Express app: security middleware and routes
    index.js               Starts the server and the scheduler
    config.js              Environment configuration
    models/                MongoDB models: User, Page, SocialAccount, Post, OAuthState, ApiKey, RefreshToken
    routes/                auth, pages, accounts (linking), oauth (callbacks), posts, dashboard, keys, mcp
    providers/             instagram.js, youtube.js, linkedin.js, x.js, demo.js
    services/              posts, publisher, scheduler, accounts (token refresh), tokens, dashboard
    mcp/server.js          Claude connector tools
  scripts/seed-demo.js     Sample data
  test/                    Vitest + Supertest
mobile/                    React Native app (Expo, Expo Router)
  src/app/                 Screens: (tabs)/index, pages, compose, posts, settings; page/…; post/…; settings/claude
  src/components/          UI kit, Composer, PostCard, PlatformIcon, DateTimeField
  src/lib/                 API client (with token refresh), auth, platform rules, storage
web/                       Landing page (static): index.html, config.js (app and APK links), img/ (app screens)
render.yaml                One-click deploy on Render: API, web app and landing page
docker-compose.yml         MongoDB + API
```

## Limits and next steps

- **Media is added by link.** Posts use a public `https` image or video URL. Uploading from the phone's gallery needs file storage (for example S3 or Cloudinary), which is the next feature to add.
- **Video on LinkedIn and X** is shared as a link. Native video upload uses those platforms' chunked upload APIs.
- **One account per platform per page.** Make another page to manage a second account on the same platform.
- Platform API approval (Meta App Review, Google verification, LinkedIn products, your X API plan) is needed before people outside your test users can link accounts.
- Ideas: post analytics (likes, comments, reach), a calendar view, team members per page, Facebook Pages, Threads and TikTok, and AI caption suggestions inside the app.

## Credits

- Font: [Inter](https://rsms.me/inter/) by Rasmus Andersson, SIL Open Font License, bundled via `@expo-google-fonts/inter`.
- Login screen sample photo (`mobile/assets/sample-post.jpg`): from [Unsplash](https://unsplash.com/photos/d83430b64dcd), free to use under the [Unsplash License](https://unsplash.com/license).
- Landing page fonts: [Inter and Inter Tight](https://fonts.google.com/specimen/Inter), SIL Open Font License, loaded from Google Fonts. The croissant and bread photos inside the app screens are from Unsplash ([croissants](https://unsplash.com/photos/d83430b64dcd), [bread](https://unsplash.com/photos/0249088772ff)), free to use under the [Unsplash License](https://unsplash.com/license).

---

© M N Santhi Swarup. All rights reserved.
