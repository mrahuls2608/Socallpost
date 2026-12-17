import { Post } from '../models/Post.js';
import { publishPost } from './publisher.js';
import { logger } from '../lib/logger.js';

// Publishes scheduled posts whose time has come. Safe to run on several instances:
// each post is claimed with an atomic update before it is published.
export async function runDuePosts(now = new Date(), limit = 20) {
  let count = 0;
  while (count < limit) {
    const post = await Post.findOneAndUpdate({ status: 'scheduled', scheduledAt: { $lte: now } }, { status: 'publishing' }, { returnDocument: 'after', sort: { scheduledAt: 1 } });
    if (!post) break;
    await publishPost(post._id);
    count++;
  }
  return count;
}

// Posts stuck in 'publishing' (e.g. the server restarted mid-publish) are retried.
export async function recoverStuckPosts(olderThanMs = 15 * 60_000) {
  const res = await Post.updateMany({ status: 'publishing', updatedAt: { $lt: new Date(Date.now() - olderThanMs) } }, { status: 'scheduled' });
  return res.modifiedCount;
}

export function startScheduler(intervalMs) {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await recoverStuckPosts();
      const n = await runDuePosts();
      if (n) logger.info({ published: n }, 'scheduler published posts');
    } catch (err) {
      logger.error({ err }, 'scheduler tick failed');
    } finally {
      running = false;
    }
  };
  const timer = setInterval(tick, intervalMs);
  timer.unref?.();
  tick();
  return () => clearInterval(timer);
}
