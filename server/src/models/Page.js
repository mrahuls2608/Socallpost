import mongoose from 'mongoose';

// A Page is a brand or channel group (e.g. "Bloom Bakery") that social accounts are linked to.
const pageSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    category: { type: String, trim: true, maxlength: 40, default: '' },
    color: { type: String, match: /^#[0-9a-fA-F]{6}$/, default: '#6C5CE7' },
  },
  { timestamps: true },
);

pageSchema.methods.toPublic = function (accounts = []) {
  return {
    id: this.id,
    name: this.name,
    description: this.description,
    category: this.category,
    color: this.color,
    accounts,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Page = mongoose.model('Page', pageSchema);
