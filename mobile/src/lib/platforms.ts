import { colors } from './theme';

export type Platform = 'instagram' | 'youtube' | 'linkedin' | 'x';
export const PLATFORMS: Platform[] = ['instagram', 'youtube', 'linkedin', 'x'];

export const PLATFORM_INFO: Record<
  Platform,
  { label: string; color: string; icon: string; maxText: number; needs?: string; requiresMedia?: ('image' | 'video')[]; requiresTitle?: boolean }
> = {
  instagram: { label: 'Instagram', color: '#E1306C', icon: 'instagram', maxText: 2200, needs: 'Needs an image or video', requiresMedia: ['image', 'video'] },
  youtube: { label: 'YouTube', color: '#FF0033', icon: 'youtube', maxText: 5000, needs: 'Needs a video and title', requiresMedia: ['video'], requiresTitle: true },
  linkedin: { label: 'LinkedIn', color: '#0A66C2', icon: 'linkedin', maxText: 3000 },
  // X's logo is black or white: follow the app's text color so it shows in Light and Dark mode.
  x: { label: 'X', get color() { return colors.text; }, icon: 'x-twitter', maxText: 280 },
};

export type PostContent = { text: string; title?: string; mediaUrl?: string; mediaType?: 'image' | 'video' | null };

// Mirrors the server's rules so problems show while typing.
export function problemsFor(platform: Platform, c: PostContent): string[] {
  const r = PLATFORM_INFO[platform];
  const out: string[] = [];
  if (c.text.length > r.maxText) out.push(`${r.label}: ${c.text.length}/${r.maxText} characters`);
  if (r.requiresMedia) {
    if (!c.mediaUrl) out.push(`${r.label}: add ${r.requiresMedia.length > 1 ? 'an image or video' : 'a video'} URL`);
    else if (!c.mediaType || !r.requiresMedia.includes(c.mediaType)) out.push(`${r.label}: media must be ${r.requiresMedia.join(' or ')}`);
  }
  if (r.requiresTitle && !c.title?.trim()) out.push(`${r.label}: add a video title`);
  if (!r.requiresMedia && !c.text.trim() && !c.mediaUrl) out.push(`${r.label}: write something`);
  return out;
}
