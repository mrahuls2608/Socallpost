import mongoose from 'mongoose';
import { PLATFORMS } from '../lib/platforms.js';

const targetSchema = new mongoose.Schema(
  {
    platform: { type: String, enum: PLATFORMS, required: true },
    account: { type: mongoose.Schema.Types.ObjectId, ref: 'SocialAccount', required: true },
    status: { type: String, enum: ['pending', 'publishing', 'published', 'failed'], default: 'pending' },
    externalId: String,
    url: String,
    error: String,
    publishedAt: Date,
  },
  { _id: false },
);

const postSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    page: { type: mongoose.Schema.Types.ObjectId, ref: 'Page', required: true, index: true },
    content: {
      text: { type: String, default: '' },
      title: String,
      mediaUrl: String,
      mediaType: { type: String, enum: ['image', 'video', null], default: null },
    },
    targets: { type: [targetSchema], validate: (v) => v.length > 0 },
    status: { type: String, enum: ['draft', 'scheduled', 'publishing', 'published', 'partial', 'failed'], required: true },
    scheduledAt: Date,
    publishedAt: Date,
  },
  { timestamps: true },
);
postSchema.index({ status: 1, scheduledAt: 1 });

postSchema.methods.toPublic = function () {
  return {
    id: this.id,
    pageId: String(this.page),
    content: this.content,
    targets: this.targets.map((t) => ({
      platform: t.platform,
      accountId: String(t.account),
      status: t.status,
      externalId: t.externalId,
      url: t.url,
      error: t.error,
      publishedAt: t.publishedAt,
    })),
    status: this.status,
    scheduledAt: this.scheduledAt,
    publishedAt: this.publishedAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Post = mongoose.model('Post', postSchema);
