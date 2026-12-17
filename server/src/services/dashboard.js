import mongoose from 'mongoose';
import { Page } from '../models/Page.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { Post } from '../models/Post.js';
import { PLATFORMS } from '../lib/platforms.js';

export async function getDashboard(userId) {
  const owner = new mongoose.Types.ObjectId(String(userId));
  const [pages, accounts, statusCounts, upcoming, recent] = await Promise.all([
    Page.countDocuments({ owner }),
    SocialAccount.find({ owner }),
    Post.aggregate([{ $match: { owner } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    Post.find({ owner, status: 'scheduled' }).sort({ scheduledAt: 1 }).limit(5),
    Post.find({ owner, status: { $in: ['published', 'partial', 'failed'] } }).sort({ updatedAt: -1 }).limit(5),
  ]);
  const byPlatform = Object.fromEntries(
    PLATFORMS.map((p) => {
      const list = accounts.filter((a) => a.platform === p);
      return [p, { accounts: list.length, followers: list.reduce((s, a) => s + (a.stats?.followers || 0), 0) }];
    }),
  );
  return {
    pages,
    linkedAccounts: accounts.length,
    needsAttention: accounts.filter((a) => a.status !== 'active').length,
    totalFollowers: accounts.reduce((s, a) => s + (a.stats?.followers || 0), 0),
    byPlatform,
    posts: Object.fromEntries(statusCounts.map((c) => [c._id, c.n])),
    upcoming: upcoming.map((p) => p.toPublic()),
    recent: recent.map((p) => p.toPublic()),
  };
}
