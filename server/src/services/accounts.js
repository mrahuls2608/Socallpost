import { providerForAccount } from '../providers/index.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { logger } from '../lib/logger.js';

const REFRESH_WINDOW_MS = 5 * 60_000;
const IG_REFRESH_WINDOW_MS = 7 * 86400_000;

// Loads an account with its tokens, refreshing them first if they are about to expire.
export async function getFreshTokens(accountId) {
  const account = await SocialAccount.findById(accountId).select('+accessTokenEnc +refreshTokenEnc');
  if (!account) throw new Error('Linked account no longer exists');
  const provider = providerForAccount(account);
  let tokens = account.getTokens();
  const exp = account.tokenExpiresAt?.getTime();
  const window = provider.refreshUsesAccessToken ? IG_REFRESH_WINDOW_MS : REFRESH_WINDOW_MS;
  const canRefresh = provider.refresh && (provider.refreshUsesAccessToken ? tokens.accessToken : tokens.refreshToken);

  if (exp && exp - Date.now() < window && canRefresh) {
    try {
      const next = await provider.refresh(tokens);
      account.setTokens({ ...next, refreshToken: next.refreshToken || tokens.refreshToken });
      account.status = 'active';
      account.lastError = undefined;
      await account.save();
      tokens = account.getTokens();
    } catch (err) {
      logger.warn({ err: err.message, platform: account.platform }, 'token refresh failed');
      if (exp < Date.now()) {
        account.status = 'expired';
        account.lastError = 'Access expired. Reconnect this account.';
        await account.save();
        throw new Error(account.lastError);
      }
    }
  } else if (exp && exp < Date.now()) {
    account.status = 'expired';
    account.lastError = 'Access expired. Reconnect this account.';
    await account.save();
    throw new Error(account.lastError);
  }
  return { account, provider, tokens };
}

// Re-reads profile and follower counts from the platform.
export async function syncAccount(accountId) {
  const { account, provider, tokens } = await getFreshTokens(accountId);
  try {
    const profile = await provider.fetchProfile({ ...tokens, handle: account.username });
    Object.assign(account, {
      username: profile.username,
      displayName: profile.displayName,
      avatarUrl: profile.avatarUrl,
      profileUrl: profile.profileUrl,
      stats: profile.stats,
      status: 'active',
      lastError: undefined,
      lastSyncedAt: new Date(),
    });
  } catch (err) {
    account.status = err.authExpired ? 'expired' : 'error';
    account.lastError = err.message;
  }
  await account.save();
  return account;
}
