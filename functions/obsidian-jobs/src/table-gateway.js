import { assertTableOperation } from './policy.js';

export function createTableGateway(tables, databaseId) {
  return Object.freeze({
    list(tableId, options = {}) {
      assertTableOperation(tableId, 'read');
      return tables.listRows({ databaseId, tableId, ...options });
    },
    create(tableId, options) {
      assertTableOperation(tableId, 'create');
      return tables.createRow({ databaseId, tableId, ...options });
    },
    update(tableId, options) {
      assertTableOperation(tableId, 'update');
      return tables.updateRow({ databaseId, tableId, ...options });
    },
    delete(tableId, options) {
      assertTableOperation(tableId, 'delete');
      return tables.deleteRow({ databaseId, tableId, ...options });
    }
  });
}
