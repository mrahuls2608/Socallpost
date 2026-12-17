// Socallpost tools for Claude (Model Context Protocol).
// Claude writes the posts; these tools put them on the user's pages: publish now, schedule, or save as drafts.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { Page } from '../models/Page.js';
import { PLATFORMS, PLATFORM_RULES } from '../lib/platforms.js';
import { withAccounts } from '../routes/pages.js';
import { postBody, createPost, updatePost, publishExisting, deletePost, listPosts, findOwnedPost } from '../services/posts.js';
import { getDashboard } from '../services/dashboard.js';
import { HttpError } from '../lib/errors.js';

const json = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] });
const fail = (err) => {
  if (err instanceof HttpError) {
    const details = err.details?.map((d) => d.message || d).join('\n');
    return { isError: true, content: [{ type: 'text', text: details && details !== err.message ? `${err.message}\n${details}` : err.message }] };
  }
  if (err?.name === 'CastError') return { isError: true, content: [{ type: 'text', text: 'Not found: check the id' }] };
  return { isError: true, content: [{ type: 'text', text: 'Socallpost could not complete this request' }] };
};
const safe = (fn) => async (args) => {
  try {
    return await fn(args);
  } catch (err) {
    return fail(err);
  }
};

const platform = z.enum(PLATFORMS);
const postFields = {
  platforms: z.array(platform).min(1).describe('Where to post. Each must have an account linked to the page.'),
  text: z.string().max(5000).describe('Post text / caption / video description. Respect each platform limit (X: 280).'),
  title: z.string().max(100).optional().describe('Video title. Required for YouTube.'),
  mediaUrl: z.string().optional().describe('Public https URL of an image or video. Required for Instagram (image or video) and YouTube (video).'),
  mediaType: z.enum(['image', 'video']).optional().describe('Type of mediaUrl.'),
  when: z.enum(['now', 'schedule', 'draft']).describe('"now" publishes immediately, "schedule" publishes automatically at scheduledAt, "draft" saves for review in the app.'),
  scheduledAt: z.string().optional().describe('ISO 8601 date-time with timezone offset, required when when="schedule", e.g. 2026-12-20T09:30:00+05:30.'),
};

const toBody = (a) =>
  postBody.omit({ pageId: true }).parse({
    platforms: a.platforms,
    content: { text: a.text, title: a.title, mediaUrl: a.mediaUrl, mediaType: a.mediaType },
    mode: a.when,
    scheduledAt: a.scheduledAt,
  });

const summarize = (post) => {
  const p = post.toPublic();
  return { id: p.id, pageId: p.pageId, status: p.status, scheduledAt: p.scheduledAt, text: p.content.text, title: p.content.title, mediaUrl: p.content.mediaUrl, targets: p.targets.map(({ platform: pl, status, url, error }) => ({ platform: pl, status, url, error })) };
};

export function buildMcpServer(userId) {
  const server = new McpServer({ name: 'socallpost', version: '1.0.0' }, {
    instructions:
      'Socallpost manages the user\'s social media pages. Each page groups linked Instagram, YouTube, LinkedIn and X accounts. ' +
      'Call list_pages first to get page ids and which platforms are linked. Call get_posting_rules before writing posts. ' +
      'Write the posts yourself in the page\'s voice, then use create_post or schedule_posts. ' +
      'Ask the user before publishing with when="now" unless they already asked you to post right away. Accounts marked demo=true are practice links: nothing reaches the real platform.',
  });

  server.registerTool(
    'list_pages',
    { title: 'List pages', description: 'Lists the user\'s pages with their linked social accounts, follower counts and post counts.', inputSchema: {}, annotations: { readOnlyHint: true } },
    safe(async () => {
      const pages = await withAccounts(await Page.find({ owner: userId }).sort({ createdAt: -1 }));
      return json(
        pages.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          category: p.category,
          accounts: p.accounts.map((a) => ({ platform: a.platform, username: a.username, followers: a.stats?.followers, status: a.status, demo: a.demo })),
        })),
      );
    }),
  );

  server.registerTool(
    'get_posting_rules',
    { title: 'Posting rules', description: 'Character limits and media requirements for each platform.', inputSchema: {}, annotations: { readOnlyHint: true } },
    safe(async () => json(PLATFORM_RULES)),
  );

  server.registerTool(
    'list_posts',
    {
      title: 'List posts',
      description: 'Lists posts, newest first. Use it to see what is scheduled, or recent posts to match the page\'s tone and avoid repeats.',
      inputSchema: {
        pageId: z.string().optional(),
        status: z.enum(['draft', 'scheduled', 'publishing', 'published', 'partial', 'failed']).optional(),
        limit: z.number().int().min(1).max(50).default(20),
      },
      annotations: { readOnlyHint: true },
    },
    safe(async (a) => json((await listPosts(userId, a)).map(summarize))),
  );

  server.registerTool(
    'create_post',
    {
      title: 'Create post',
      description: 'Creates one post on a page: publish now, schedule it to auto-publish later, or save it as a draft.',
      inputSchema: { pageId: z.string().describe('Page id from list_pages'), ...postFields },
      annotations: { destructiveHint: false, openWorldHint: true },
    },
    safe(async (a) => json(summarize(await createPost(userId, { ...toBody(a), pageId: a.pageId })))),
  );

  server.registerTool(
    'schedule_posts',
    {
      title: 'Schedule many posts',
      description: 'Creates up to 30 posts at once, e.g. a week or month content plan. Each item is created independently; the result lists successes and errors.',
      inputSchema: { posts: z.array(z.object({ pageId: z.string(), ...postFields })).min(1).max(30) },
      annotations: { destructiveHint: false, openWorldHint: true },
    },
    safe(async ({ posts }) => {
      const results = [];
      for (const [i, a] of posts.entries()) {
        try {
          results.push({ index: i, ok: true, post: summarize(await createPost(userId, { ...toBody(a), pageId: a.pageId })) });
        } catch (err) {
          results.push({ index: i, ok: false, error: fail(err).content[0].text });
        }
      }
      return json({ created: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length, results });
    }),
  );

  server.registerTool(
    'update_post',
    {
      title: 'Update post',
      description: 'Replaces the content, platforms or timing of a draft, scheduled or failed post.',
      inputSchema: { postId: z.string(), ...postFields },
      annotations: { destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    safe(async (a) => json(summarize(await updatePost(a.postId, userId, toBody(a))))),
  );

  server.registerTool(
    'publish_post',
    { title: 'Publish post now', description: 'Publishes a draft or scheduled post immediately, or retries the platforms that failed.', inputSchema: { postId: z.string() }, annotations: { openWorldHint: true } },
    safe(async ({ postId }) => json(summarize(await publishExisting(postId, userId)))),
  );

  server.registerTool(
    'get_post',
    { title: 'Get post', description: 'Shows one post with its per-platform status and links.', inputSchema: { postId: z.string() }, annotations: { readOnlyHint: true } },
    safe(async ({ postId }) => json(summarize(await findOwnedPost(postId, userId)))),
  );

  server.registerTool(
    'delete_post',
    {
      title: 'Delete post',
      description: 'Deletes a post from Socallpost. Already-published posts stay on the platforms.',
      inputSchema: { postId: z.string() },
      annotations: { destructiveHint: true },
    },
    safe(async ({ postId }) => {
      await deletePost(postId, userId);
      return json({ deleted: postId });
    }),
  );

  server.registerTool(
    'get_dashboard',
    { title: 'Dashboard', description: 'Totals: pages, linked accounts, followers per platform, post counts, upcoming and recent posts.', inputSchema: {}, annotations: { readOnlyHint: true } },
    safe(async () => json(await getDashboard(userId))),
  );

  server.registerPrompt(
    'content_plan',
    {
      title: 'Plan and schedule posts',
      description: 'Writes a batch of posts for a page and schedules them.',
      argsSchema: {
        page: z.string().describe('Page name'),
        topic: z.string().describe('What the posts should be about'),
        count: z.string().optional().describe('How many posts (default 7)'),
        startDate: z.string().optional().describe('First day, e.g. tomorrow'),
      },
    },
    ({ page, topic, count, startDate }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text:
              `Plan ${count || 7} social posts for my Socallpost page "${page}" about: ${topic}. ` +
              `Start ${startDate || 'tomorrow'}, one per day at a good local time. ` +
              'Use list_pages to find the page and its linked platforms, get_posting_rules for limits, and list_posts to match my recent tone and avoid repeats. ' +
              'Adapt each post to each platform. Show me the plan first, then schedule it with schedule_posts once I approve.',
          },
        },
      ],
    }),
  );

  return server;
}
