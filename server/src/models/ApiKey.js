import mongoose from 'mongoose';

// Personal API keys, used by the Claude MCP connector and scripts. Only a SHA-256 hash is stored.
const apiKeySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    prefix: { type: String, required: true },
    keyHash: { type: String, required: true, unique: true },
    lastUsedAt: Date,
  },
  { timestamps: true },
);

apiKeySchema.methods.toPublic = function () {
  return { id: this.id, name: this.name, prefix: this.prefix, lastUsedAt: this.lastUsedAt, createdAt: this.createdAt };
};

export const ApiKey = mongoose.model('ApiKey', apiKeySchema);
