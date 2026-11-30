import { FirebaseApp, FirebaseOptions, getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  clearIndexedDbPersistence,
  doc,
  Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
} from 'firebase/firestore';

export interface FirebaseConfigValidationResult {
  isValid: boolean;
  environment: string;
  missingVars: string[];
  invalidVars: string[];
  mismatchError: string | null;
  errorMessage: string | null;
}

const REQUIRED_FIREBASE_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_FIRESTORE_DATABASE_ID',
] as const;

type RequiredFirebaseEnvKey = (typeof REQUIRED_FIREBASE_ENV_KEYS)[number];

const PLACEHOLDER_PATTERN =
  /^(your[_-]|my[_-]|replace[_-]|placeholder|changeme|<.+>|\.\.\.)/i;

function readTrimmedEnv(key: keyof ImportMetaEnv): string {
  const value = import.meta.env[key];
  return typeof value === 'string' ? value.trim() : '';
}

interface AppletFirebaseConfigJson {
  projectId?: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
}

const appletConfigModules = import.meta.glob<{ default?: AppletFirebaseConfigJson } & AppletFirebaseConfigJson>(
  '/firebase-applet-config.json',
  { eager: true }
);

function loadFallbackAppletConfig(): AppletFirebaseConfigJson | null {
  const mod = appletConfigModules['/firebase-applet-config.json'];
  if (!mod) return null;
  return mod.default ?? mod;
}

function validateFirebaseEnvironment(): {
  validation: FirebaseConfigValidationResult;
  options: FirebaseOptions | null;
  databaseId: string | undefined;
} {
  const mode = import.meta.env.MODE || 'development';
  const declaredEnv = readTrimmedEnv('VITE_APP_ENV');
  const missingVars: string[] = [];
  const invalidVars: string[] = [];

  const envValues: Record<RequiredFirebaseEnvKey, string> = {
    VITE_FIREBASE_API_KEY: readTrimmedEnv('VITE_FIREBASE_API_KEY'),
    VITE_FIREBASE_AUTH_DOMAIN: readTrimmedEnv('VITE_FIREBASE_AUTH_DOMAIN'),
    VITE_FIREBASE_PROJECT_ID: readTrimmedEnv('VITE_FIREBASE_PROJECT_ID'),
    VITE_FIREBASE_STORAGE_BUCKET: readTrimmedEnv('VITE_FIREBASE_STORAGE_BUCKET'),
    VITE_FIREBASE_MESSAGING_SENDER_ID: readTrimmedEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
    VITE_FIREBASE_APP_ID: readTrimmedEnv('VITE_FIREBASE_APP_ID'),
    VITE_FIREBASE_FIRESTORE_DATABASE_ID: readTrimmedEnv('VITE_FIREBASE_FIRESTORE_DATABASE_ID'),
  };

  const hasAnyEnvValue = Object.values(envValues).some(Boolean);
  const fallbackConfig = !hasAnyEnvValue ? loadFallbackAppletConfig() : null;

  const values: Record<RequiredFirebaseEnvKey, string> = fallbackConfig
    ? {
        VITE_FIREBASE_API_KEY: (fallbackConfig.apiKey || '').trim(),
        VITE_FIREBASE_AUTH_DOMAIN: (fallbackConfig.authDomain || '').trim(),
        VITE_FIREBASE_PROJECT_ID: (fallbackConfig.projectId || '').trim(),
        VITE_FIREBASE_STORAGE_BUCKET: (fallbackConfig.storageBucket || '').trim(),
        VITE_FIREBASE_MESSAGING_SENDER_ID: (fallbackConfig.messagingSenderId || '').trim(),
        VITE_FIREBASE_APP_ID: (fallbackConfig.appId || '').trim(),
        VITE_FIREBASE_FIRESTORE_DATABASE_ID: (
          fallbackConfig.firestoreDatabaseId || '(default)'
        ).trim(),
      }
    : envValues;

  for (const key of REQUIRED_FIREBASE_ENV_KEYS) {
    const val = values[key];
    if (!val) {
      missingVars.push(key);
    } else if (PLACEHOLDER_PATTERN.test(val) || val.includes('YOUR_FIREBASE_')) {
      invalidVars.push(key);
    }
  }

  let mismatchError: string | null = null;
  if (
    !fallbackConfig &&
    declaredEnv &&
    (mode === 'development' || mode === 'production') &&
    declaredEnv !== mode
  ) {
    mismatchError = `Environment mismatch: Vite mode is "${mode}" but VITE_APP_ENV is "${declaredEnv}".`;
  }

  const isValid =
    missingVars.length === 0 && invalidVars.length === 0 && mismatchError === null;

  if (!isValid) {
    const parts: string[] = [];
    if (mismatchError) {
      parts.push(mismatchError);
    }
    if (missingVars.length > 0) {
      parts.push(`Missing required Firebase env variable(s): ${missingVars.join(', ')}`);
    }
    if (invalidVars.length > 0) {
      parts.push(`Placeholder/invalid Firebase env variable(s): ${invalidVars.join(', ')}`);
    }
    const envFileHint = mode === 'production' ? '.env.production' : '.env.development';
    const errorMessage = `${parts.join('. ')}. Configure ${envFileHint} (or CI/CD environment variables) for the "${mode}" environment before running Spendly.`;

    return {
      validation: {
        isValid: false,
        environment: mode,
        missingVars,
        invalidVars,
        mismatchError,
        errorMessage,
      },
      options: null,
      databaseId: undefined,
    };
  }

  const measurementId = readTrimmedEnv('VITE_FIREBASE_MEASUREMENT_ID');
  const rawDbId = values.VITE_FIREBASE_FIRESTORE_DATABASE_ID;
  const databaseId = rawDbId === '(default)' ? undefined : rawDbId;

  const options: FirebaseOptions = {
    apiKey: values.VITE_FIREBASE_API_KEY,
    authDomain: values.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: values.VITE_FIREBASE_PROJECT_ID,
    storageBucket: values.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: values.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: values.VITE_FIREBASE_APP_ID,
    ...(measurementId ? { measurementId } : {}),
  };

  return {
    validation: {
      isValid: true,
      environment: mode,
      missingVars: [],
      invalidVars: [],
      mismatchError: null,
      errorMessage: null,
    },
    options,
    databaseId,
  };
}

const { validation, options, databaseId } = validateFirebaseEnvironment();

export const firebaseConfigValidation: FirebaseConfigValidationResult = validation;
export const firebaseConfigError: string | null = validation.errorMessage;

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let googleProviderInstance: GoogleAuthProvider | null = null;

function createFirestoreInstance(firebaseApp: FirebaseApp, dbId?: string): Firestore {
  // If an app instance already existed (e.g. module reload), reuse its Firestore instance
  if (getApps().length > 1) {
    return dbId ? getFirestore(firebaseApp, dbId) : getFirestore(firebaseApp);
  }

  try {
    return initializeFirestore(
      firebaseApp,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: { timeoutSeconds: 20 },
      },
      dbId
    );
  } catch {
    try {
      return initializeFirestore(
        firebaseApp,
        {
          localCache: persistentLocalCache(),
          experimentalForceLongPolling: true,
          experimentalLongPollingOptions: { timeoutSeconds: 20 },
        },
        dbId
      );
    } catch {
      try {
        return initializeFirestore(
          firebaseApp,
          {
            localCache: memoryLocalCache(),
            experimentalForceLongPolling: true,
            experimentalLongPollingOptions: { timeoutSeconds: 20 },
          },
          dbId
        );
      } catch {
        return dbId ? getFirestore(firebaseApp, dbId) : getFirestore(firebaseApp);
      }
    }
  }
}

if (validation.isValid && options) {
  const alreadyInitialized = getApps().length > 0;
  appInstance = alreadyInitialized ? getApp() : initializeApp(options);
  dbInstance = alreadyInitialized
    ? databaseId
      ? getFirestore(appInstance, databaseId)
      : getFirestore(appInstance)
    : createFirestoreInstance(appInstance, databaseId);
  authInstance = getAuth(appInstance);
  googleProviderInstance = new GoogleAuthProvider();
  googleProviderInstance.setCustomParameters({ prompt: 'select_account' });
} else if (validation.errorMessage) {
  console.error(`[Spendly Firebase Configuration Error]: ${validation.errorMessage}`);
}

export const app = appInstance as FirebaseApp;
export const db = dbInstance as Firestore;
export const auth = authInstance as Auth;
export const googleProvider = googleProviderInstance as GoogleAuthProvider;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export type AppErrorCategory = 'offline' | 'quota' | 'permission' | 'generic';

export class SafeFirestoreError extends Error {
  readonly category: AppErrorCategory;

  constructor(message: string, category: AppErrorCategory) {
    super(message);
    this.name = 'SafeFirestoreError';
    this.category = category;
  }
}

export function isOfflineFirestoreError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: string }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error);
  return (
    code === 'unavailable' ||
    msg.includes('the client is offline') ||
    msg.includes('Failed to get document because the client is offline') ||
    msg.includes('Failed to get document from cache') ||
    msg.includes('Could not reach Cloud Firestore backend') ||
    msg.includes('network-request-failed')
  );
}

export function isTransientFirestoreTargetError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: string }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error);
  return code === 'already-exists' && msg.includes('Target ID already exists');
}

function classifyFirestoreError(error: unknown): {
  category: AppErrorCategory;
  userMessage: string;
  code: string;
} {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: string }).code)
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error);

  if (code === 'resource-exhausted' || rawMessage.includes('Quota exceeded')) {
    return {
      category: 'quota',
      userMessage: 'Service usage limit reached. Please try again later.',
      code: code || 'resource-exhausted',
    };
  }

  if (isOfflineFirestoreError(error)) {
    return {
      category: 'offline',
      userMessage: 'Unable to reach cloud sync right now. Please check your internet connection.',
      code: code || 'unavailable',
    };
  }

  if (code === 'permission-denied' || code === 'unauthenticated') {
    return {
      category: 'permission',
      userMessage: 'You do not have permission to complete this action. Please sign in again.',
      code,
    };
  }

  return {
    category: 'generic',
    userMessage: 'Unable to sync your data right now. Please try again.',
    code: code || 'unknown',
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const { category, userMessage, code } = classifyFirestoreError(error);

  if (import.meta.env.DEV) {
    console.error('Firestore Error (dev):', {
      operationType,
      path,
      code,
      message: error instanceof Error ? error.message : String(error),
    });
  } else {
    console.error(`Spendly sync error (${operationType}: ${code})`);
  }

  throw new SafeFirestoreError(userMessage, category);
}

/**
 * Safely terminates the active Firestore instance and clears local IndexedDB cache.
 * Must ONLY be called after all active onSnapshot listeners have been detached
 * and immediately before a clean page reload so the next session initializes a fresh db instance.
 */
export async function clearLocalFirestoreCache(): Promise<void> {
  if (!dbInstance) {
    return;
  }

  try {
    await terminate(dbInstance);
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn('Firestore terminate skipped:', err);
    }
  }

  try {
    await clearIndexedDbPersistence(dbInstance);
  } catch (err) {
    // Expected if another open browser tab holds a persistence lock or IndexedDB is unavailable
    if (import.meta.env.DEV) {
      console.warn('Firestore IndexedDB cleanup skipped:', err);
    }
  }
}

async function testConnection() {
  if (!dbInstance || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return;
  }
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
  } catch (error) {
    if (
      import.meta.env.DEV &&
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.warn('Spendly is currently operating in offline mode.');
    }
  }
}

if (validation.isValid && dbInstance) {
  void testConnection();
}
