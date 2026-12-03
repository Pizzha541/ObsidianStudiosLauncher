import { ID, Query } from 'node-appwrite';

function safeLimit(value) {
  return Math.max(1, Math.min(100, Number(value) || 50));
}
export function createRepository(gateway) {
  const queriesFor = ({ equal = {}, notEqual = {}, search = {}, limit = 50, offset = 0, orderDesc = '', orderAsc = '' } = {}) => {
    const queries = [];
    for (const [key, value] of Object.entries(equal)) queries.push(Query.equal(key, value));
    for (const [key, value] of Object.entries(notEqual)) queries.push(Query.notEqual(key, value));
    for (const [key, value] of Object.entries(search)) queries.push(Query.search(key, value));
    if (orderDesc) queries.push(Query.orderDesc(orderDesc));
    if (orderAsc) queries.push(Query.orderAsc(orderAsc));
    queries.push(Query.limit(safeLimit(limit)));
    if (offset) queries.push(Query.offset(Math.max(0, Number(offset) || 0)));
    return queries;
  };

  return Object.freeze({
    async list(tableId, filters = {}) {
      const result = await gateway.list(tableId, { queries: queriesFor(filters) });
      return result.rows || [];
    },
    async findOne(tableId, filters = {}) {
      const rows = await this.list(tableId, { ...filters, limit: 1 });
      return rows[0] || null;
    },
    async listAll(tableId, filters = {}, maximum = 10000) {
      const rows = [];
      while (rows.length < maximum) {
        const page = await this.list(tableId, { ...filters, limit: 100, offset: rows.length });
        rows.push(...page);
        if (page.length < 100) break;
      }
      if (rows.length >= maximum) throw Object.assign(new Error(`La operación supera el límite seguro de ${maximum} filas en ${tableId}.`), { status: 409 });
      return rows;
    },
    get(tableId, rowId) {
      return gateway.get(tableId, { rowId });
    },
    create(tableId, data, rowId = ID.unique()) {
      return gateway.create(tableId, { rowId, data, permissions: [] });
    },
    update(tableId, rowId, data) {
      return gateway.update(tableId, { rowId, data });
    },
    delete(tableId, rowId) {
      return gateway.delete(tableId, { rowId });
    },
    deleteDraftFile(tableId, rowId, isDraft) {
      return gateway.deleteDraftFile(tableId, { rowId }, isDraft);
    }
  });
}

