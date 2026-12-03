import { assertTableOperation } from './policy.js';

export function createTableGateway(tables, databaseId) {
  return Object.freeze({
    get(tableId, options) {
      assertTableOperation(tableId, 'read');
      return tables.getRow({ databaseId, tableId, ...options });
    },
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
    },
    deleteDraftFile(tableId, options, isDraft) {
      assertTableOperation(tableId, 'delete_draft_only');
      if (tableId !== 'project_files' || isDraft !== true) {
        throw new Error('Solo se pueden borrar archivos pertenecientes a una versión en borrador.');
      }
      return tables.deleteRow({ databaseId, tableId, ...options });
    }
  });
}
