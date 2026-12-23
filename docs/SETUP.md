# Socallpost: complete setup, from clone to live posting

This guide takes you from an empty computer to Socallpost running on your phone and posting for real to Instagram, YouTube, LinkedIn and X, with Claude connected. Everything here uses free plans.

| Part | What you get | Time |
|---|---|---|
| [0. Before you start](#0-before-you-start) | Tools and accounts | 15 min |
| [1. Get the code](#1-get-the-code) | The project on your computer | 5 min |
| [2. Try it on your computer (optional)](#2-try-it-on-your-computer-optional) | The app running locally in demo mode | 15 min |
| [3. Database: MongoDB Atlas](#3-database-mongodb-atlas) | A free cloud database | 10 min |
| [4. Server: Render](#4-server-render) | Your API online at `https://….onrender.com` | 15 min |
| [5. Keep the server awake](#5-keep-the-server-awake) | Scheduled posts go out on time | 3 min |
| [6. Android app (APK)](#6-android-app-apk) | Socallpost installed on your phone | 25 min |
| [7. Real accounts](#7-real-accounts) | Instagram, YouTube, LinkedIn, X go from Demo to Live | 15–30 min each |
| [8. Connect Claude](#8-connect-claude) | Claude writes and schedules posts | 5 min |
| [9. Everyday use](#9-everyday-use) | How to use it | |
| [10. Problems](#10-problems) | What to check when something fails | |

Throughout this guide, **`YOUR-API`** means your Render address, for example `https://socallpost-api.onrender.com`.

---

## 0. Before you start

Install on your computer:

1. **Git**: git-scm.com/downloads
2. **Node.js 20 or newer** (the LTS version): nodejs.org. Check it with `node -v`.
3. **Docker Desktop** (only for Part 2): docker.com/products/docker-desktop

Create these free accounts (sign up as you reach each part):

| Account | Used for |
|---|---|
| GitHub | Already done: the code is at `github.com/mrahuls2608/Socallpost` |
| MongoDB Atlas (mongodb.com/atlas) | Database |
| Render (render.com) | Hosting the server |
| cron-job.org | Keeping the server awake |
| Expo (expo.dev) | Building the Android app |
| Meta for Developers, Google Cloud, LinkedIn Developers, X Developer | Real posting (Part 7) |

On your phone, install **Expo Go** from the Play Store (only for Part 2).

---

## 1. Get the code

If you have already cloned it, just update it:

```bash
cd Desktop/Socallpost
git pull
```

Otherwise:

```bash
cd Desktop
git clone https://github.com/mrahuls2608/Socallpost.git
cd Socallpost
```

What's inside:

```
server/   the API (Node.js + Express + MongoDB): accounts, pages, posting, scheduler, Claude connector
mobile/   the app (React Native + Expo)
docs/     guides, screenshots, the demo video and the ad
render.yaml   one-click hosting setup for Render
```

---

## 2. Try it on your computer (optional)

This runs everything on your computer in demo mode, so you can try it before hosting. Skip to Part 3 if you want to go straight online.

**Terminal 1: database and server**

```bash
cd Desktop/Socallpost
docker run -d --name socallpost-mongo -p 27017:27017 mongo:7
cd server
npm install
cp .env.example .env          # on Windows: copy .env.example .env
npm run seed:demo             # optional: sample pages and posts
npm run dev
```

Open http://localhost:4000/health in your browser. It should say `{"ok":true,"db":"up"}`.

**Terminal 2: the app**

Find your computer's Wi-Fi IP address (Windows: `ipconfig`, Mac: System Settings → Wi-Fi → Details, Linux: `ip addr`), for example `192.168.1.20`.

```bash
cd Desktop/Socallpost/mobile
npm install
npx expo start
```

- **On your phone:** connect to the same Wi-Fi, open Expo Go and scan the QR code. At the bottom of the sign-in screen, tap **Server: … · change** and enter `http://192.168.1.20:4000`.
- **In your browser:** press `w` in the terminal.

Sign in with `demo@socallpost.app` / `Demo12345` (if you ran `seed:demo`) or create an account.

To stop: press `Ctrl+C` in both terminals, then `docker stop socallpost-mongo`.

---

## 3. Database: MongoDB Atlas

1. Sign up at **mongodb.com/atlas** → **Create** a cluster → choose **M0 (Free)**, any region near you → **Create Deployment**.
2. **Create a database user** (Atlas asks right away, or go to **Database Access → Add New Database User**):
   - Username: `socallpost`
   - Password: **Autogenerate Secure Password**. Copy it somewhere safe. Avoid `@ : / ? #` in the password, or it breaks the connection string.
   - Role: **Read and write to any database**.
3. **Network Access → Add IP Address → Allow Access from Anywhere** (`0.0.0.0/0`) → **Confirm**. Render's free plan has no fixed address, so this is needed.
4. **Clusters → Connect → Drivers**. Copy the connection string:
   ```
   mongodb+srv://socallpost:<db_password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
   ```
5. Replace `<db_password>` with your password and put `socallpost` (the database name) after `.net/`:
   ```
   mongodb+srv://socallpost:YOURPASSWORD@cluster0.abcde.mongodb.net/socallpost?retryWrites=true&w=majority&appName=Cluster0
   ```

This is your **`MONGODB_URI`**. Keep it private: anyone with it can read your database.

---

## 4. Server: Render

1. Sign up at **render.com** using **Sign in with GitHub**. When asked, allow Render to see the **Socallpost** repository.
2. **New + → Blueprint** → choose **mrahuls2608/Socallpost** → **Connect**. Render reads `render.yaml` and prepares three free services: `socallpost-api` (the server), `socallpost-app` (the app in a browser) and `socallpost-web` (the landing page).
3. Render asks for the values marked "sync: false". Fill in:
   | Variable | Value |
   |---|---|
   | `MONGODB_URI` | The string from Part 3 |
   | `PUBLIC_API_URL` | `https://socallpost-api.onrender.com` (a guess; you'll fix it in step 5 if needed) |
   | `EXPO_PUBLIC_API_URL` | The same address as `PUBLIC_API_URL` |
   | `CORS_ORIGINS` | `https://socallpost-app.onrender.com` (a guess; fix it in Part 5b if needed) |
   | Everything else (`INSTAGRAM_…`, `GOOGLE_…`, `LINKEDIN_…`, `X_…`) | Leave empty for now |

   `JWT_SECRET` and `ENCRYPTION_KEY` are generated for you. **Never change `ENCRYPTION_KEY` later:** it encrypts the stored platform logins, and changing it means everyone has to link their accounts again.
4. Click **Apply**. The first build takes 5–10 minutes. Watch it in the **Logs** tab.
5. When the status shows **Live**, copy the address at the top of the page. If it isn't the one you guessed (for example `https://socallpost-api-x7k2.onrender.com`), go to **Environment**, set `PUBLIC_API_URL` to the real address (no `/` at the end) and **Save Changes**. Render redeploys.
6. Test: open **`YOUR-API/health`**. You should see `{"ok":true,"db":"up"}`.

Render redeploys automatically every time you push to the `main` branch.

---

## 5. Keep the server awake

Render's free server sleeps after 15 minutes without visitors. A sleeping server is slow to open and **doesn't publish scheduled posts**.

1. Sign up at **cron-job.org** → **Create cronjob**.
2. Title: `Socallpost`, URL: **`YOUR-API/health`**.
3. Execution schedule: **Every 10 minutes** → **Create**.

After a few minutes the job's history should show successful runs (status 200).

---

## 5b. Website: landing page and web app

The Blueprint from Part 4 also made two free static sites. They don't sleep, so they need no pinger.

1. In Render, open **socallpost-app** and copy its address (for example `https://socallpost-app.onrender.com`). Open it: you should see the Socallpost sign-in screen, working in the browser.
2. Open **socallpost-api → Environment**:
   - set `CORS_ORIGINS` to the socallpost-app address (no `/` at the end);
   - add `,` and the same address to the end of `APP_REDIRECT_PREFIXES`.

   **Save Changes**. Without these two, the browser app can't sign in or link accounts.
3. If `EXPO_PUBLIC_API_URL` on **socallpost-app** isn't your real API address, fix it and click **Manual Deploy → Deploy latest commit**.
4. On your computer, open `web/config.js` in the Socallpost folder and fill in:
   ```js
   androidApkUrl: 'https://expo.dev/artifacts/eas/....apk', // from Part 6, once you have it
   webAppUrl: 'https://socallpost-app.onrender.com',
   ```
   Then push:
   ```bash
   git add web/config.js && git commit -m "Set website links" && git push
   ```
5. Open **socallpost-web**'s address. Scroll from morning to night. "Log in" and "Sign up" should open the web app, and "Download for Android" should download the APK.

---

## 6. Android app (APK)

1. In the project folder:
   ```bash
   cd Desktop/Socallpost
   git pull
   cd mobile
   npm install
   npm install -g eas-cli
   eas login          # your Expo account
   eas init           # "Create a new project?" → Yes
   ```
   `eas init` adds your Expo project ID to `app.json`.
2. Open **`mobile/eas.json`** in a text editor. Replace both `https://YOUR-API-HOST` with your Render address:
   ```json
   "env": { "EXPO_PUBLIC_API_URL": "https://socallpost-api.onrender.com" }
   ```
3. Save the changes to GitHub and build:
   ```bash
   cd ..
   git add -A
   git commit -m "Point the app at my server"
   git push
   cd mobile
   eas build -p android --profile preview
   ```
   - "Generate a new Android Keystore?" → **Yes** (Expo stores it for you).
   - The build runs in Expo's cloud. It takes 10–20 minutes, longer if the free queue is busy. You can close the terminal; the build also shows on expo.dev under your project → Builds.
4. When it finishes you get a link and a QR code. Open it **on your phone**, download the `.apk` and open it. Allow "Install unknown apps" for your browser when Android asks.
5. Open **Socallpost** → **Create an account**.
6. Try the demo flow: **Pages → New** → create a page → **Link** each platform (they show **DEMO** until Part 7) → **Create** → post.

To change the server address without rebuilding: tap **Server: … · change** at the bottom of the sign-in screen, or use **Settings → Server address**.

> iPhone: `eas build -p ios --profile preview` needs a paid Apple Developer account, so the free route is Android only.

---

## 7. Real accounts

**How linking works once it's set up:** you tap **Link**, the platform's own login page opens (Instagram, Google, LinkedIn or X), you sign in there and tap Allow. Socallpost never sees your password: it gets a permission token, which the server stores encrypted.

**What you do once, as the app's owner:** register Socallpost as an app with each platform. That gives you a **client ID** and **client secret**, which you paste into Render. Each platform switches from **Demo** to **Live** in the app's Settings as soon as its keys are on the server. Platforms without keys stay in demo mode.

Every platform needs this **redirect URL** (also called callback URL), with your own address:

```
YOUR-API/oauth/callback/instagram
YOUR-API/oauth/callback/youtube
YOUR-API/oauth/callback/linkedin
YOUR-API/oauth/callback/x
```

It must match **exactly**: `https`, no `/` at the end.

After adding keys in Render (**Environment → Add Environment Variable → Save Changes**), wait for the redeploy, then in the app open **Settings**: that platform should show **Live**. If an account was linked in demo mode, **Unlink** it on the page and **Link** it again.

Developer websites change their menus often. If a button has moved, look for the same words nearby.

### 7a. LinkedIn (easiest, start here)

You need a **LinkedIn Page** (company page) to create an app. If you don't have one: LinkedIn → **For Business → Create a Company Page** (free, 2 minutes).

1. Go to **linkedin.com/developers → Create app**.
   - App name: `Socallpost`, LinkedIn Page: your page, Privacy policy URL: optional, App logo: any square image (you can use `mobile/assets/icon.png`).
   - Accept the terms → **Create app**.
2. **Settings** tab → **Verify** the app with your page (LinkedIn sends a link to the page admin, which is you).
3. **Products** tab → **Request access** for both:
   - **Sign In with LinkedIn using OpenID Connect**
   - **Share on LinkedIn**

   Both are usually approved instantly.
4. **Auth** tab:
   - Copy the **Client ID** and **Primary Client Secret**.
   - Under **Authorized redirect URLs for your app** → add `YOUR-API/oauth/callback/linkedin` → **Update**.
5. In Render → **Environment**, add:
   ```
   LINKEDIN_CLIENT_ID      = (Client ID)
   LINKEDIN_CLIENT_SECRET  = (Primary Client Secret)
   LINKEDIN_API_VERSION    = (the newest version listed in LinkedIn's API docs, as YYYYMM)
   ```
   LinkedIn retires API versions about a year after release, and Socallpost's default (`202511`) may already be retired. To find a current version, search for "LinkedIn Marketing API versioning". If posts fail with a version error, this is the cause.
6. In the app: open your page → LinkedIn → **Link** → sign in → **Allow** → post.

Posts go to **your personal profile**. Posting as the company page needs LinkedIn's Community Management API, which is a separate approval.
Access lasts 60 days; after that, the app asks you to **Reconnect**.

### 7b. X (Twitter)

1. Go to **developer.x.com** → sign in with your X account → sign up for developer access. Pick a plan; check what it allows. How many posts you can publish depends on your X API plan, and X changes its plans often.
2. In the **Developer Portal**: **Projects & Apps** → create a **Project**, then an **App** inside it.
3. In the app → **User authentication settings → Set up**:
   - App permissions: **Read and write**
   - Type of app: **Web App, Automated App or Bot** (confidential client)
   - Callback URI / Redirect URL: `YOUR-API/oauth/callback/x`
   - Website URL: your GitHub repo URL or `YOUR-API`
   - **Save**
4. X shows the **OAuth 2.0 Client ID and Client Secret**. Copy both now: the secret is shown only once. (Use these, not the "API Key and Secret".)
5. In Render, add:
   ```
   X_CLIENT_ID      = (OAuth 2.0 Client ID)
   X_CLIENT_SECRET  = (OAuth 2.0 Client Secret)
   ```
6. In the app: **Link** X → sign in → **Authorize app**.

Images are uploaded with the post. For videos, Socallpost adds the video link to the text.

### 7c. Instagram

Requirements:
- The Instagram account must be **Professional (Business or Creator)**, not personal. Switch for free: Instagram → **Settings → Account type and tools → Switch to professional account**.
- Every Instagram post needs a photo or video at a **public https link**. Videos are posted as Reels.

1. Go to **developers.facebook.com** → **My Apps → Create App**.
   - Use case: **Manage messaging & content on Instagram**.
   - Name it `Socallpost` → create.
2. In the app dashboard: **Instagram → API setup with Instagram login**.
3. Section **Set up Instagram business login** (or **Business login settings**):
   - **OAuth redirect URIs**: `YOUR-API/oauth/callback/instagram` → **Save**.
4. On the same page, copy the **Instagram app ID** and **Instagram app secret**. These are different from the Facebook "App ID" at the top of the dashboard: use the **Instagram** ones.
5. **Add yourself as a tester** (needed until Meta approves the app):
   - **App roles → Roles → Add People → Instagram Tester** → enter your Instagram username.
   - Accept the invite in Instagram: on instagram.com, **Settings → Apps and websites → Tester invites → Accept**.
6. In Render, add:
   ```
   INSTAGRAM_CLIENT_ID      = (Instagram app ID)
   INSTAGRAM_CLIENT_SECRET  = (Instagram app secret)
   ```
7. In the app: **Link** Instagram → log in → **Allow**.

Only accounts added as testers can link while the app is in development mode. That's enough for your own pages. To let **anyone** link their Instagram, submit the app for **App Review** in the Meta dashboard (it needs a privacy policy URL and a screen recording of the flow; the demo video in `docs/demo` helps).

### 7d. YouTube

1. Go to **console.cloud.google.com** → project menu at the top → **New Project** → name `Socallpost` → **Create** and select it.
2. **APIs & Services → Library** → search **YouTube Data API v3** → **Enable**.
3. **APIs & Services → OAuth consent screen** (also called **Google Auth Platform**) → **Get started**:
   - App name `Socallpost`, support email: yours.
   - Audience: **External**.
   - Contact email: yours → **Create**.
   - **Audience** → **Test users → Add users** → add the Google account that owns your YouTube channel.
4. **Clients** (or **Credentials → Create credentials → OAuth client ID**):
   - Application type: **Web application**, name `Socallpost`.
   - **Authorized redirect URIs**: `YOUR-API/oauth/callback/youtube`.
   - **Create**, then copy the **Client ID** and **Client secret**.
5. In Render, add:
   ```
   GOOGLE_CLIENT_ID      = (Client ID)
   GOOGLE_CLIENT_SECRET  = (Client secret)
   ```
6. In the app: **Link** YouTube → choose your Google account. Google warns **"Google hasn't verified this app"**: since it's your own app, click **Continue** → allow access.

Limits to know:
- Every YouTube post needs a **video** at a public https link, plus a title.
- Until Google audits your project, **videos uploaded through the API are private**. You can make them public in YouTube Studio. For automatic public uploads, apply for an audit via the YouTube API Services audit form.
- The daily API quota allows only a few uploads a day.
- While the consent screen is in **Testing**, Google may ask you to link again every 7 days. Publishing the consent screen (**Audience → Publish app**) removes that.

### 7e. Turn demo mode off (when all four are live)

In Render → Environment, set `SOCIAL_DEMO_MODE` = `false`. Then no one can link a practice account by mistake.

---

## 8. Connect Claude

1. In the app: **Settings → Claude connector → Create key**. Copy the key (`sp_…`): it's shown only once.
2. Connect it:
   - **Claude Code** (terminal):
     ```bash
     claude mcp add --transport http socallpost YOUR-API/mcp --header "Authorization: Bearer sp_YOUR_KEY"
     ```
   - **Claude Desktop:** **Settings → Developer → Edit Config**, paste the JSON shown on the Claude connector screen, save and restart Claude Desktop.
3. Ask Claude, for example:
   - "List my Socallpost pages."
   - "Write 5 posts for Bloom Bakery about our Christmas menu and schedule them daily at 9 AM starting tomorrow."
   - "What's scheduled this week? Move Friday's post to Saturday 6 PM."

Scheduled posts go out from the server at their time, whether or not Claude or your phone is open. Revoke a key any time on the same screen.

---

## 9. Everyday use

1. **Pages:** one per brand. Link that brand's Instagram, YouTube, LinkedIn and X to it.
2. **Create:** pick the page and platforms, write the caption, add an image or video link (and a title for YouTube), then **Post now**, **Schedule** or **Draft**. The app warns you if a platform's rules aren't met.
3. **Posts:** Upcoming, Published, Drafts, Failed. Open a post to see the result for each platform, retry failed platforms, edit or delete it.
4. **Home:** followers per platform, what's next, what was posted.

Images and videos are added **by link** (a public https URL), not uploaded from the gallery. Tip: put files in a public cloud folder or your website and paste the direct link.

---

## 10. Problems

| What you see | What to check |
|---|---|
| `/health` shows `"db":"down"` | `MONGODB_URI` (password, `/socallpost` database name) and Atlas **Network Access** `0.0.0.0/0` |
| Render deploy fails | Render → **Logs**. A message about `JWT_SECRET` or `ENCRYPTION_KEY` means those variables are missing |
| App says it can't reach the server | `EXPO_PUBLIC_API_URL` in `eas.json` (rebuild after changing it), or set it in **Settings → Server address** |
| App is slow on first open | The server was asleep: check the cron-job.org job |
| Scheduled post went out late | Same: the server was asleep at that time |
| Platform still shows **Demo** after adding keys | Wait for Render's redeploy to finish; check the variable names exactly; reopen Settings |
| "redirect_uri mismatch" / "Invalid redirect" on a platform's login page | The redirect URL in that developer console must be exactly `YOUR-API/oauth/callback/<platform>`, and `PUBLIC_API_URL` must be exactly `YOUR-API` |
| Instagram: "Insufficient developer role" | Add the account as an **Instagram Tester** and accept the invite (7c step 5) |
| Instagram post fails | The account must be Business or Creator; the post needs a public https image or video link |
| YouTube video is private | Expected until Google's audit (7d) |
| LinkedIn post fails with a version error | Set `LINKEDIN_API_VERSION` to a current version (7a step 5) |
| An account shows **Reconnect** | Its access expired or was revoked: tap **Reconnect** and sign in again |
| Claude says unauthorized | The key was revoked or mistyped: create a new one in **Settings → Claude connector** |

Logs for any problem: Render → your service → **Logs**.
