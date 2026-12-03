import { Account, Client, Storage, TablesDB, Users } from 'node-appwrite';
import { getHeader, requireAuthenticatedHeaders } from './security.js';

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
    tables: new TablesDB(client),
    storage: new Storage(client),
    users: new Users(client)
  });
}

export async function verifyAuthenticatedCaller(req) {
  const { userId, userJwt } = requireAuthenticatedHeaders(req);
  const endpoint = process.env.APPWRITE_FUNCTION_API_ENDPOINT;
  const projectId = process.env.APPWRITE_FUNCTION_PROJECT_ID;
  if (!endpoint || !projectId) {
    throw new Error('Falta el contexto administrado de Appwrite.');
  }

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setJWT(userJwt);
  const account = await new Account(client).get();
  if (account.$id !== userId) {
    const error = new Error('La identidad de la sesión no coincide.');
    error.status = 401;
    throw error;
  }
  return Object.freeze({ userId, account });
}
