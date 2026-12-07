import { Client, Account, TablesDB } from "appwrite";

const endpoint = import.meta.env.VITE_APPWRITE_ENDPOINT || "https://nyc.cloud.appwrite.io/v1";
const projectId = import.meta.env.VITE_APPWRITE_PROJECT_ID || "6b01e299000b19ac36ce";

export const client = new Client()
  .setEndpoint(endpoint)
  .setProject(projectId);

export const account = new Account(client);
export const tables = new TablesDB(client);

export const DB_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID || "6b11955c003c464992ec";

export const TABLES = {
  settings: import.meta.env.VITE_APPWRITE_TABLE_SETTINGS || "settings",
  userSettings: import.meta.env.VITE_APPWRITE_TABLE_USER_SETTINGS || "user_settings",
  salary: import.meta.env.VITE_APPWRITE_TABLE_SALARY || "salary",
  accounts: import.meta.env.VITE_APPWRITE_TABLE_ACCOUNTS || "accounts",
  cards: import.meta.env.VITE_APPWRITE_TABLE_CARDS || "cards",
  categories: import.meta.env.VITE_APPWRITE_TABLE_CATEGORIES || "categories",
  transactions: import.meta.env.VITE_APPWRITE_TABLE_TRANSACTIONS || "transactions",
  installments: import.meta.env.VITE_APPWRITE_TABLE_INSTALLMENTS || "installments",
  recurring: import.meta.env.VITE_APPWRITE_TABLE_RECURRING || "recurringExpenses",
  investments: import.meta.env.VITE_APPWRITE_TABLE_INVESTMENTS || "investments",
  investmentTx: import.meta.env.VITE_APPWRITE_TABLE_INVESTMENT_TX || "investment_transactions",
  goals: import.meta.env.VITE_APPWRITE_TABLE_GOALS || "goals",
} as const;

export function assertAppwriteConfig() {
  const required = {
    VITE_APPWRITE_ENDPOINT: endpoint,
    VITE_APPWRITE_PROJECT_ID: projectId,
    VITE_APPWRITE_DATABASE_ID: DB_ID,
  };
  const missing = Object.entries(required).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) throw new Error(`Configuração ausente: ${missing.join(", ")}`);
}
