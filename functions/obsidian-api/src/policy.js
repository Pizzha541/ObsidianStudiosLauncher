export const TABLE_OPERATIONS = Object.freeze({
  profiles: Object.freeze(['read', 'create', 'update']),
  identity_links: Object.freeze(['read', 'create', 'update', 'delete']),
  admin_roles: Object.freeze(['read', 'create', 'update']),
  projects: Object.freeze(['read', 'create', 'update', 'delete']),
  project_versions: Object.freeze(['read', 'create', 'update', 'delete']),
  project_files: Object.freeze(['read', 'create', 'update', 'delete', 'delete_draft_only']),
  access_codes: Object.freeze(['read', 'create', 'update', 'delete']),
  entitlements: Object.freeze(['read', 'create', 'update', 'delete']),
  news: Object.freeze(['read', 'create', 'update', 'delete']),
  friend_requests: Object.freeze(['read', 'create', 'update']),
  friendships: Object.freeze(['read', 'create', 'delete']),
  blocks: Object.freeze(['read', 'create', 'delete']),
  conversations: Object.freeze(['read', 'create', 'update']),
  conversation_members: Object.freeze(['read', 'create', 'update', 'delete']),
  messages: Object.freeze(['read', 'create', 'update']),
  presence: Object.freeze(['read', 'create', 'update']),
  reports: Object.freeze(['read', 'create', 'update']),
  rate_limits: Object.freeze(['read', 'create', 'update']),
  audit_events: Object.freeze(['read', 'create']),
  publication_jobs: Object.freeze(['read', 'create', 'update'])
});

export const USER_OPERATIONS = Object.freeze(['read', 'create', 'update', 'create_session', 'create_jwt']);

export function assertTableOperation(tableId, operation) {
  if (!TABLE_OPERATIONS[tableId]?.includes(operation)) {
    throw new Error(`Operación de tabla no autorizada: ${tableId}.${operation}`);
  }
}

export function assertUserOperation(operation) {
  if (!USER_OPERATIONS.includes(operation)) {
    throw new Error(`Operación de usuario no autorizada: ${operation}`);
  }
}
