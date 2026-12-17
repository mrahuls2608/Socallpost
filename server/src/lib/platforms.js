// Single source of truth for supported platforms and what a post needs on each.
export const PLATFORMS = ['instagram', 'youtube', 'linkedin', 'x'];

export const PLATFORM_RULES = {
  instagram: { label: 'Instagram', maxText: 2200, requiresMedia: ['image', 'video'] },
  youtube: { label: 'YouTube', maxText: 5000, requiresMedia: ['video'], requiresTitle: true, maxTitle: 100 },
  linkedin: { label: 'LinkedIn', maxText: 3000 },
  x: { label: 'X', maxText: 280 },
};

// Returns a list of human-readable problems for posting `content` to `platform`.
export function validateForPlatform(platform, content) {
  const rule = PLATFORM_RULES[platform];
  const errors = [];
  const text = content.text || '';
  if (text.length > rule.maxText) errors.push(`${rule.label}: text is ${text.length} characters, limit is ${rule.maxText}`);
  if (rule.requiresMedia) {
    if (!content.mediaUrl) errors.push(`${rule.label}: a ${rule.requiresMedia.join(' or ')} URL is required`);
    else if (!rule.requiresMedia.includes(content.mediaType)) errors.push(`${rule.label}: media must be ${rule.requiresMedia.join(' or ')}`);
  }
  if (rule.requiresTitle) {
    if (!content.title) errors.push(`${rule.label}: a video title is required`);
    else if (content.title.length > rule.maxTitle) errors.push(`${rule.label}: title limit is ${rule.maxTitle} characters`);
  }
  if (!rule.requiresMedia && !text.trim() && !content.mediaUrl) errors.push(`${rule.label}: post text is required`);
  return errors;
}
