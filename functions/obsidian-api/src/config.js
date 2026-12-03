export const SERVICE_VERSION = '0.1.0';

export const RESOURCES = Object.freeze({
  databaseId: process.env.OBSIDIAN_DATABASE_ID || '6b074352001f3578e103',
  assetBucketId: process.env.OBSIDIAN_ASSET_BUCKET_ID || '6b07439400357fd50910',
  tables: Object.freeze({
    profiles: 'profiles',
    identityLinks: 'identity_links',
    adminRoles: 'admin_roles',
    projects: 'projects',
    projectVersions: 'project_versions',
    projectFiles: 'project_files',
    accessCodes: 'access_codes',
    entitlements: 'entitlements',
    news: 'news',
    friendRequests: 'friend_requests',
    friendships: 'friendships',
    blocks: 'blocks',
    conversations: 'conversations',
    conversationMembers: 'conversation_members',
    messages: 'messages',
    presence: 'presence',
    reports: 'reports',
    rateLimits: 'rate_limits',
    auditEvents: 'audit_events',
    publicationJobs: 'publication_jobs'
  })
});

export const ADMIN_DISCORD = Object.freeze({
  applicationId: process.env.OBSIDIAN_DISCORD_APPLICATION_ID || '1503987372289949836',
  guildId: process.env.OBSIDIAN_ADMIN_GUILD_ID || '1308300647497601104',
  roleId: process.env.OBSIDIAN_ADMIN_ROLE_ID || '1408681068248174622'
});

export function isBackendEnabled() {
  return process.env.OBSIDIAN_BACKEND_ENABLED === 'true';
}

export function getAllowedOrigins() {
  return new Set(String(process.env.OBSIDIAN_ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean));
}

export function getMaxBodyBytes() {
  const value = Number.parseInt(process.env.OBSIDIAN_MAX_BODY_BYTES || '1048576', 10);
  return Number.isSafeInteger(value) && value > 0 ? value : 1048576;
}
