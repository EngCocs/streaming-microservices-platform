// Database configuration
const DB_NAME = 'QuetxalTVOffline'
const DB_VERSION = 1

export interface DownloadMetadata {
  contentId: string
  title: string
  posterUrl: string
  totalSize: number
  chunkCount: number
  jwkKey: JsonWebKey
  createdAt: number
}

// ─── IndexedDB Connection Helper ─────────────────────────────────────────────
export function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)

    request.onupgradeneeded = () => {
      const db = request.result
      
      // Store 1: Metadata about downloads
      if (!db.objectStoreNames.contains('downloads')) {
        db.createObjectStore('downloads', { keyPath: 'contentId' })
      }

      // Store 2: Encrypted chunks
      if (!db.objectStoreNames.contains('chunks')) {
        // Compound key [contentId, chunkIndex]
        db.createObjectStore('chunks', { keyPath: ['contentId', 'chunkIndex'] })
      }
    }
  })
}

// ─── Crypto Helpers (Web Crypto API) ──────────────────────────────────────────

/** Generates a symmetric 256-bit AES-GCM key */
export async function generateEncryptionKey(): Promise<CryptoKey> {
  const subtle = getRequiredSubtleCrypto()
  return subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true, // extractable
    ['encrypt', 'decrypt']
  )
}

/** Encrypts a chunk of data with AES-GCM */
export async function encryptChunk(key: CryptoKey, arrayBuffer: ArrayBuffer): Promise<{ encryptedData: ArrayBuffer; iv: Uint8Array }> {
  const subtle = getRequiredSubtleCrypto()
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const encryptedData = await subtle.encrypt(
    { name: 'AES-GCM', iv: iv as any },
    key,
    arrayBuffer
  )
  return { encryptedData, iv }
}

/** Decrypts a chunk of data with AES-GCM */
export async function decryptChunk(key: CryptoKey, encryptedData: ArrayBuffer, iv: Uint8Array): Promise<ArrayBuffer> {
  const subtle = getRequiredSubtleCrypto()
  return subtle.decrypt(
    { name: 'AES-GCM', iv: iv as any },
    key,
    encryptedData
  )
}

/** Import CryptoKey from JSON Web Key format */
export async function importKey(jwk: JsonWebKey): Promise<CryptoKey> {
  const subtle = getRequiredSubtleCrypto()
  return subtle.importKey(
    'jwk',
    jwk,
    { name: 'AES-GCM' },
    true,
    ['encrypt', 'decrypt']
  )
}

export function canUseEncryptedOfflineDownloads(): boolean {
  return Boolean(
    globalThis.isSecureContext &&
    globalThis.crypto &&
    globalThis.crypto.subtle &&
    globalThis.crypto.getRandomValues,
  )
}

export function encryptedOfflineUnavailableMessage(): string {
  return 'La descarga offline cifrada requiere HTTPS o localhost. En este despliegue HTTP la descarga offline esta deshabilitada.'
}

function getRequiredSubtleCrypto(): SubtleCrypto {
  if (!canUseEncryptedOfflineDownloads()) {
    throw new Error(encryptedOfflineUnavailableMessage())
  }
  return globalThis.crypto.subtle
}

// ─── IndexedDB Operations ─────────────────────────────────────────────────────

export async function saveDownloadMetadata(metadata: DownloadMetadata): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('downloads', 'readwrite')
    const store = tx.objectStore('downloads')
    const req = store.put(metadata)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

export async function getDownloadMetadata(contentId: string): Promise<DownloadMetadata | null> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('downloads', 'readonly')
    const store = tx.objectStore('downloads')
    const req = store.get(contentId)
    req.onsuccess = () => resolve(req.result || null)
    req.onerror = () => reject(req.error)
  })
}

export async function saveChunk(
  contentId: string,
  chunkIndex: number,
  encryptedData: ArrayBuffer,
  iv: Uint8Array
): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('chunks', 'readwrite')
    const store = tx.objectStore('chunks')
    const req = store.put({
      contentId,
      chunkIndex,
      encryptedData,
      iv,
    })
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

export async function getChunk(
  contentId: string,
  chunkIndex: number
): Promise<{ encryptedData: ArrayBuffer; iv: Uint8Array } | null> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('chunks', 'readonly')
    const store = tx.objectStore('chunks')
    const req = store.get([contentId, chunkIndex])
    req.onsuccess = () => resolve(req.result || null)
    req.onerror = () => reject(req.error)
  })
}

export async function getAllDownloads(): Promise<DownloadMetadata[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('downloads', 'readonly')
    const store = tx.objectStore('downloads')
    const req = store.getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
  })
}

export async function deleteDownload(contentId: string): Promise<void> {
  const db = await openDb()
  
  // Delete metadata
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('downloads', 'readwrite')
    const store = tx.objectStore('downloads')
    const req = store.delete(contentId)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })

  // Delete all chunks for this contentId
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('chunks', 'readwrite')
    const store = tx.objectStore('chunks')
    
    // We open a cursor to find and delete chunks matching contentId
    const keyRange = IDBKeyRange.bound([contentId, 0], [contentId, Infinity])
    const req = store.openCursor(keyRange)

    req.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result
      if (cursor) {
        cursor.delete()
        cursor.continue()
      } else {
        resolve()
      }
    }
    req.onerror = () => reject(req.error)
  })
}
