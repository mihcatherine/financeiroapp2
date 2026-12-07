import { ID, Permission, Query, Role } from "appwrite";
import { tables, DB_ID } from "./lib_appwrite";

function permissionsForUser(userId: string) {
  return [
    Permission.read(Role.user(userId)),
    Permission.update(Role.user(userId)),
    Permission.delete(Role.user(userId)),
  ];
}

export async function listRowsByUser<T = any>(tableId: string, userId: string): Promise<T[]> {
  const rows: T[] = [];
  let cursor: string | undefined;
  while (true) {
    const queries = [Query.equal("userId", userId), Query.limit(100), ...(cursor ? [Query.cursorAfter(cursor)] : [])];
    const response = await tables.listRows({ databaseId: DB_ID, tableId, queries });
    rows.push(...(response.rows as T[]));
    if (response.rows.length < 100) break;
    const last = response.rows[response.rows.length - 1] as any;
    if (!last?.$id) break;
    cursor = last.$id;
  }
  return rows;
}

export const listUserRows = listRowsByUser;

export async function createUserRow<T extends Record<string, unknown>>(tableId: string, userId: string, data: T) {
  const hasCustomCreatedAt = new Set([
    "cards", "accounts", "transactions", "categories", "investments",
    "goals", "recurringExpenses", "salary", "settings",
  ]).has(tableId);
  return tables.createRow({
    databaseId: DB_ID,
    tableId,
    rowId: ID.unique(),
    data: { ...(hasCustomCreatedAt ? { createdAt: new Date().toISOString() } : {}), ...data, userId },
    permissions: permissionsForUser(userId),
  });
}

export async function updateRow<T extends Record<string, unknown>>(tableId: string, rowId: string, data: T) {
  if (!rowId) throw new Error("Registro sem identificador $id. Atualização cancelada para evitar duplicidade.");
  return tables.updateRow({ databaseId: DB_ID, tableId, rowId, data });
}

export async function deleteRow(tableId: string, rowId: string) {
  if (!rowId) throw new Error("Registro sem identificador $id. Exclusão cancelada.");
  return tables.deleteRow({ databaseId: DB_ID, tableId, rowId });
}
