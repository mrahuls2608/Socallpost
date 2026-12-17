import { z } from 'zod';
import { Post } from '../models/Post.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { PLATFORMS, PLATFORM_RULES, validateForPlatform } from '../lib/platforms.js';
import { badRequest, notFound, conflict } from '../lib/errors.js';
import { publishPost, publishNow } from './publisher.js';
import { Page } from '../models/Page.js';

// Shared post logic used by the REST API and the Claude MCP connector.

export async function findOwnedPage(id, owner) {
  const page = await Page.findOne({ _id: id, owner });
  if (!page) throw notFound('Page not found');
  return page;
}

export const contentSchema = z.object({
  text: z.string().max(5000).default(''),
  title: z.string().trim().max(100).optional(),
  mediaUrl: z
    .string()
    .trim()
    .url('Media URL must be a valid link')
    .refine((u) => u.startsWith('https://'), 'Media URL must start with https://')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  mediaType: z.enum(['image', 'video']).nullable().optional(),
});

export const postBody = z.object({
  pageId: z.string().min(1),
  platforms: z.array(z.enum(PLATFORMS)).min(1, 'Pick at least one platform').max(PLATFORMS.length),
  content: contentSchema,
  mode: z.enum(['draft', 'schedule', 'now']),
  scheduledAt: z.coerce.date().optional(),
});

const EDITABLE = ['draft', 'scheduled', 'failed'];

// Checks the request against the page's linked accounts and each platform's rules.
export async function buildPost(body, owner) {
  const page = await findOwnedPage(body.pageId, owner);
  const platforms = [...new Set(body.platforms)];
  const c = { ...body.content };
  if (c.mediaUrl && !c.mediaType) throw badRequest('Choose whether the media is an image or a video');
  if (!c.mediaUrl) c.mediaType = null;

  const accounts = await SocialAccount.find({ page: page._id, platform: { $in: platforms } });
  const errors = [];
  for (const p of platforms) {
    const acc = accounts.find((a) => a.platform === p);
    if (!acc) errors.push(`${PLATFORM_RULES[p].label}: no account is linked to this page`);
    else if (acc.status === 'expired') errors.push(`${PLATFORM_RULES[p].label}: access expired, reconnect the account`);
    if (body.mode !== 'draft') errors.push(...validateForPlatform(p, c));
  }
  if (body.mode === 'schedule') {
    if (!body.scheduledAt) errors.push('Pick a date and time to schedule the post');
    else if (body.scheduledAt.getTime() < Date.now() - 60_000) errors.push('Scheduled time must be in the future');
  }
  if (errors.length) throw badRequest(errors[0], errors.map((message) => ({ message })));

  return {
    page: page._id,
    content: c,
    targets: platforms.map((p) => ({ platform: p, account: accounts.find((a) => a.platform === p)._id, status: 'pending' })),
    status: body.mode === 'draft' ? 'draft' : body.mode === 'schedule' ? 'scheduled' : 'publishing',
    scheduledAt: body.mode === 'schedule' ? body.scheduledAt : body.mode === 'now' ? new Date() : body.scheduledAt,
  };
}

// Publishing can take a while (video uploads), so wait briefly, then return the current state.
export async function publishAndWait(postId, waitMs = 8000) {
  const job = publishPost(postId).catch(() => {});
  await Promise.race([job, new Promise((r) => setTimeout(r, waitMs))]);
  return Post.findById(postId);
}

export async function createPost(owner, body) {
  const post = await Post.create({ ...(await buildPost(body, owner)), owner });
  return post.status === 'publishing' ? publishAndWait(post._id) : post;
}

export async function findOwnedPost(id, owner) {
  const post = await Post.findOne({ _id: id, owner });
  if (!post) throw notFound('Post not found');
  return post;
}

export async function updatePost(id, owner, body) {
  const post = await findOwnedPost(id, owner);
  if (!EDITABLE.includes(post.status)) throw conflict(`A ${post.status} post cannot be edited`);
  const next = await buildPost({ ...body, pageId: String(post.page) }, owner);
  const updated = await Post.findOneAndUpdate({ _id: post._id, status: post.status }, next, { returnDocument: 'after' });
  if (!updated) throw conflict('The post changed while you were editing it, reload and try again');
  return updated.status === 'publishing' ? publishAndWait(updated._id) : updated;
}

// Publishes now, or retries the targets that failed.
export async function publishExisting(id, owner) {
  const post = await findOwnedPost(id, owner);
  if (post.status === 'published') throw conflict('This post is already published');
  if (post.status === 'publishing') throw conflict('This post is being published');
  const errors = post.targets.filter((t) => t.status !== 'published').flatMap((t) => validateForPlatform(t.platform, post.content));
  if (errors.length) throw badRequest(errors[0], errors.map((message) => ({ message })));
  const job = publishNow(post._id, owner).catch(() => {});
  await Promise.race([job, new Promise((r) => setTimeout(r, 8000))]);
  return Post.findById(post._id);
}

export async function deletePost(id, owner) {
  const post = await findOwnedPost(id, owner);
  if (post.status === 'publishing') throw conflict('This post is being published, try again in a moment');
  await post.deleteOne();
}

export async function listPosts(owner, { pageId, status, limit = 50 } = {}) {
  const filter = { owner };
  if (pageId) filter.page = pageId;
  if (status) filter.status = { $in: Array.isArray(status) ? status : status.split(',') };
  const sort = status === 'scheduled' ? { scheduledAt: 1 } : { createdAt: -1 };
  return Post.find(filter).sort(sort).limit(limit);
}
