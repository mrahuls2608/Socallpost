# Socallpost: the complete workflow

This walks through everything Socallpost does, start to finish: create an account, create a page, link Instagram, YouTube, LinkedIn and X, post to all of them at once, schedule a post, connect Claude, let Claude write and schedule posts, and watch the server publish them on time.

**Demo video (4½ minutes):** [socallpost-demo.mp4](demo/socallpost-demo.mp4)

[![Socallpost demo video](demo/poster.jpg)](demo/socallpost-demo.mp4)

Every picture below is a frame from that video. It was recorded from the real app (the Expo web build at phone size) talking to the real API and MongoDB, with no edits to the data. The platforms ran in **demo mode**, because no Instagram, Google, LinkedIn or X developer keys were set, so nothing went to the real platforms. With keys, the same steps use each platform's real sign-in and real posting.

---

## The big picture

```
You (phone app)            Claude (Desktop / Code)
      │                              │  MCP tools, with your Socallpost key
      ▼                              ▼
┌───────────────────── Socallpost server (Node.js) ─────────────────────┐
│  accounts · pages · linked accounts · posts · scheduler (every 30 s)  │
└──────────────┬───────────────────────────────────────────┬────────────┘
               │                                           │
           MongoDB                       Instagram · YouTube · LinkedIn · X APIs
```

1. You create **pages** (one per brand) and **link** each platform's account to a page.
2. You, or Claude, create **posts** for a page: post now, schedule, or save as a draft.
3. The **server** publishes scheduled posts at their time, even when your phone is off, and records the result for each platform.

---

## Step 1. Create your account

Open the app and tap **Create an account**. Enter your name, email and a password (at least 8 characters, with a letter and a number). Your account and everything in it is stored in MongoDB on your own Socallpost server.

![Sign up](demo/01-sign-up.jpg)

You land on **Home**, which is empty until you create a page.

## Step 2. Create a page

Tap **Create your first page** (or **Pages → New**). A page is one brand, business or creator profile, for example *Bloom Bakery*.

- **Page name**: required.
- **Category**: optional, for example *Bakery*.
- **About**: optional. Claude reads this to match the page's voice when it writes posts.
- **Color**: to tell pages apart.

![Create a page](demo/02-create-page.jpg)

## Step 3. Link Instagram, YouTube, LinkedIn and X

On the page, each platform has a **Link** button. Tap it and the platform's sign-in opens:

| Platform | Real sign-in (with developer keys) | What you need on the account |
|---|---|---|
| Instagram | Instagram Login (Meta) | A Business or Creator account |
| YouTube | Google sign-in | A YouTube channel |
| LinkedIn | LinkedIn sign-in | Your LinkedIn profile |
| X | X sign-in | Any X account |

Approve access and you come straight back to the page with the account linked. In demo mode, a stand-in sign-in page (clearly marked **DEMO MODE**) lets you pick the account name to show.

![Linking accounts](demo/03-link-accounts.jpg)

Each linked account shows its handle, followers, posts and views, with **Refresh**, **Open** and **Unlink**. If a platform's access expires, the account is marked and a **Reconnect** button appears.

## Step 4. Post to all four at once

Tap **Create post for this page** (or the **+** tab).

1. Pick the **page**. All its linked platforms are selected; tap one to leave it out.
2. Write the **caption**.
3. Add a **photo or video link** and choose **Image** or **Video**.
4. For YouTube, add a **video title**.

Socallpost checks each platform's rules as you type and tells you what's missing before you post: X allows 280 characters, Instagram needs a photo or video, and YouTube needs a video and a title.

![Rules check](demo/04-rules-check.jpg)

Tap **Post to 4 platforms**. The post page shows the result **for each platform**, with a link to the live post. If one platform fails, the others still go out, and **Retry failed platforms** retries only the failed ones.

![Posted to all four](demo/05-posted-everywhere.jpg)

## Step 5. Schedule a post

In the composer, switch **When** to **Schedule**, then pick **In 1 hour**, **Tomorrow 9 AM**, **Tomorrow 6 PM**, or any date and time. Tap **Schedule post**.

The **server** publishes it at that time, so your phone can be off. Scheduled posts appear in **Posts → Upcoming**, where you can still edit them, post them now or delete them. **Draft** saves a post without a time.

![Scheduled](demo/06-scheduled.jpg)

## Step 6. Connect Claude (MCP)

Go to **Settings → Claude connector** and tap **Create key**. The key is shown **once**. Below it are settings ready to paste:

- **Claude Code** (terminal):
  ```bash
  claude mcp add --transport http socallpost https://YOUR-API/mcp --header "Authorization: Bearer sp_…"
  ```
- **Claude Desktop**: Settings → Developer → Edit config, then paste the JSON shown in the app.

![Claude connector](demo/07-claude-key.jpg)

You can revoke a key at any time; Claude then loses access immediately. A key can manage your pages and posts, but it can't create or list keys, and deleting the account still needs your password.

## Step 7. Ask Claude to write and schedule posts

Ask Claude in plain words, for example:

> Write 3 Christmas posts for Bloom Bakery. Post the first one in 30 seconds, then Dec 24 and Dec 25 at 9 AM.

Claude uses the Socallpost tools to do it:

| Tool | What Claude does with it |
|---|---|
| `list_pages` | Finds *Bloom Bakery* and which platforms are linked |
| `get_posting_rules` | Checks limits (X 280 characters, Instagram needs media, YouTube needs a video) |
| `schedule_posts` | Creates up to 30 posts at once, each with its own platforms and time |
| `create_post`, `update_post`, `publish_post`, `delete_post` | Writes, changes, posts now or removes a single post |
| `list_posts`, `get_post`, `get_dashboard` | Answers "what's scheduled this week?", "how did my last post do?" |

There is also a built-in **content plan** prompt that plans a week of posts for a page.

![Claude scheduling posts](demo/08-claude-schedules.jpg)

> In the video, the panel shows the exact tool calls Claude makes, sent by a test client using the key from Step 6. The post text in it was written for the demo, not by Claude.

## Step 8. Auto-post on time

Claude's posts appear in **Posts → Upcoming** right away. When a post's time arrives, the server publishes it on every chosen platform, with nobody pressing anything. It then moves to **Published**, with the result for each platform.

![Auto-posted](demo/09-auto-posted.jpg)

How it works: the server checks for due posts every 30 seconds. Each post is claimed by one server process only, so it can't be posted twice, and a post stuck mid-publish (for example after a restart) is picked up again.

## Step 9. Dashboard and settings

**Home** shows your pages, total followers, followers per platform, what's coming up next and what was posted recently.

![Dashboard](demo/10-dashboard.jpg)

**Settings** shows each platform's mode: **Demo** until its developer keys are added on the server, then **Live**. You can also change the server address, sign out, or delete your account (which removes your pages, linked accounts, posts and keys).

![Settings](demo/11-settings.jpg)

---

## Going live

| Step | Where | Guide |
|---|---|---|
| Free database | MongoDB Atlas M0 | [README → Deploy the backend](../README.md#deploy-the-backend) |
| Free server | Render free plan, kept awake by a free pinger | [README → Deploy the backend](../README.md#deploy-the-backend) |
| Android app | APK built with EAS | [README → Build the Android APK](../README.md#build-the-android-apk) |
| Real Instagram, YouTube, LinkedIn, X | Each platform's developer app and keys | [README → Link real accounts](../README.md#link-real-accounts) |
| Claude | Key from the app + Claude Desktop or Claude Code | [README → Claude connector](../README.md#claude-connector) |

## Recording the video again

The video was made with a Playwright script that drives the app inside a phone frame with captions, captures frames with the Chrome DevTools screencast and joins them with ffmpeg. To get the same result, run MongoDB, the API (`SCHEDULER_INTERVAL_MS=5000` makes the auto-post step quicker) and `npx expo start --web`, then follow the steps above.
