import { isCurrentUserDeveloper } from './auth';

export type StorageScope = 'prod' | 'dev';

export interface StoreTarget {
  scope: StorageScope;
  collectionName: string;
  localKey: string;
  localEvent: string;
}

export interface StoreScopeOptions {
  isDev?: boolean;
}

/**
 * Canonical base names of all persisted campaign collections.
 * When adding a new persisted feature, register its base name here so
 * `resetDevSandbox()` automatically clears its `dev_<name>` mirror too.
 */
export const MANAGED_COLLECTIONS = [
  'characters',
  'quests',
  'meta',
  'events',
  'reputation_events',
] as const;

export type ManagedCollectionName = (typeof MANAGED_COLLECTIONS)[number];

let devSandboxEnabled = true;

export function isDevSandboxEnabled(): boolean {
  return devSandboxEnabled;
}

export function setDevSandboxEnabled(enabled: boolean): void {
  devSandboxEnabled = enabled;
}

export function resolveStorageScope(options?: StoreScopeOptions): StorageScope {
  if (options?.isDev !== undefined) {
    return options.isDev ? 'dev' : 'prod';
  }
  return isCurrentUserDeveloper() && devSandboxEnabled ? 'dev' : 'prod';
}

export function resolveStoreTarget(
  baseName: string,
  options?: StoreScopeOptions,
): StoreTarget {
  const scope = resolveStorageScope(options);
  const prefix = scope === 'dev' ? 'dev_' : '';
  const eventBase = baseName.replace(/_/g, '-');
  return {
    scope,
    collectionName: `${prefix}${baseName}`,
    localKey: `ow_local_${prefix}${baseName}_v1`,
    localEvent: `ow-local-${scope === 'dev' ? 'dev-' : ''}${eventBase}-change`,
  };
}
