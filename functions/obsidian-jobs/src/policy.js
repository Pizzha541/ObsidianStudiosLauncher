export const TABLE_OPERATIONS = Object.freeze({
  news: Object.freeze(['read', 'update']),
  presence: Object.freeze(['read', 'update']),
  access_codes: Object.freeze(['read', 'update']),
  entitlements: Object.freeze(['read', 'update']),
  rate_limits: Object.freeze(['read', 'delete']),
  audit_events: Object.freeze(['create'])
});

export function assertTableOperation(tableId, operation) {
  if (!TABLE_OPERATIONS[tableId]?.includes(operation)) {
    throw new Error(`Operación de tarea no autorizada: ${tableId}.${operation}`);
  }
}
