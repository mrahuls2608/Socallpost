import { Post } from '../models/Post.js';
import { getFreshTokens } from './accounts.js';
import { logger } from '../lib/logger.js';

// Publishes every pending target of a post. The caller must already have claimed it
// (status 'publishing'), so a post is never published twice by concurrent runs.
export async function publishPost(postId) {
  const post = await Post.findById(postId);
  if (!post || post.status !== 'publishing') return post;

  for (const target of post.targets) {
    if (target.status === 'published') continue;
    target.status = 'publishing';
    try {
      const { account, provider, tokens } = await getFreshTokens(target.account);
      const result = await provider.publish({ ...tokens, account, content: post.content });
      Object.assign(target, { status: 'published', externalId: result.externalId, url: result.url, error: undefined, publishedAt: new Date() });
    } catch (err) {
      logger.warn({ postId: post.id, platform: target.platform, err: err.message }, 'publish failed');
      Object.assign(target, { status: 'failed', error: err.message.slice(0, 500) });
    }
  }

  const ok = post.targets.filter((t) => t.status === 'published').length;
  post.status = ok === post.targets.length ? 'published' : ok > 0 ? 'partial' : 'failed';
  if (ok) post.publishedAt = new Date();
  await post.save();
  return post;
}

// Atomically moves a post into 'publishing' so only one worker handles it.
export function claimPost(filter) {
  return Post.findOneAndUpdate({ ...filter, status: { $in: ['scheduled', 'draft', 'failed', 'partial'] } }, { status: 'publishing' }, { returnDocument: 'after' });
}

export async function publishNow(postId, ownerId) {
  const claimed = await claimPost({ _id: postId, owner: ownerId });
  if (!claimed) return null;
  return publishPost(claimed._id);
}
