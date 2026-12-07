import { ID } from "appwrite";
import { account } from "./lib_appwrite";

export async function register(name: string, email: string, password: string) {
  await account.create({ userId: ID.unique(), email, password, name });
  await account.createEmailPasswordSession({ email, password });
}

export async function login(email: string, password: string) {
  await account.createEmailPasswordSession({ email, password });
}

export async function logout() {
  await account.deleteSession({ sessionId: "current" });
}

export async function currentUser() {
  try { return await account.get(); } catch { return null; }
}

export async function requestPasswordReset(email: string, url: string) {
  await account.createRecovery({ email, url });
}

export async function completePasswordReset(userId: string, secret: string, password: string) {
  await account.updateRecovery({ userId, secret, password });
}