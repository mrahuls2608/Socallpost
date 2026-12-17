import type { Platform, PostContent } from './platforms';

export type User = { id: string; name: string; email: string; createdAt: string };

export type Account = {
  id: string;
  pageId: string;
  platform: Platform;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  profileUrl?: string;
  stats: { followers?: number; following?: number; posts?: number; views?: number };
  demo: boolean;
  status: 'active' | 'expired' | 'error';
  lastError?: string;
  lastSyncedAt?: string;
  connectedAt: string;
};

export type Page = {
  id: string;
  name: string;
  description: string;
  category: string;
  color: string;
  accounts: Account[];
  postCounts?: Record<string, number>;
  createdAt: string;
};

export type PostStatus = 'draft' | 'scheduled' | 'publishing' | 'published' | 'partial' | 'failed';

export type Post = {
  id: string;
  pageId: string;
  content: PostContent;
  targets: { platform: Platform; accountId: string; status: 'pending' | 'publishing' | 'published' | 'failed'; url?: string; error?: string; publishedAt?: string }[];
  status: PostStatus;
  scheduledAt?: string;
  publishedAt?: string;
  createdAt: string;
};

export type Dashboard = {
  pages: number;
  linkedAccounts: number;
  needsAttention: number;
  totalFollowers: number;
  byPlatform: Record<Platform, { accounts: number; followers: number }>;
  posts: Partial<Record<PostStatus, number>>;
  upcoming: Post[];
  recent: Post[];
};

export type PlatformStatus = { platform: Platform; mode: 'live' | 'demo' | 'unavailable'; label: string };
export type ApiKey = { id: string; name: string; prefix: string; lastUsedAt?: string; createdAt: string };
