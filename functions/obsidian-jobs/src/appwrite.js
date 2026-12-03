import { Client, TablesDB } from 'node-appwrite';
import { getHeader } from './security.js';

export function createServerClient(req) {
  const endpoint = process.env.APPWRITE_FUNCTION_API_ENDPOINT;
  const projectId = process.env.APPWRITE_FUNCTION_PROJECT_ID;
  const ephemeralKey = getHeader(req?.headers, 'x-appwrite-key');

  if (!endpoint || !projectId || !ephemeralKey) {
    throw new Error('Appwrite no proporcionó el contexto seguro de ejecución.');
  }

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(ephemeralKey);

  return Object.freeze({
    client,
    tables: new TablesDB(client)
  });
}
