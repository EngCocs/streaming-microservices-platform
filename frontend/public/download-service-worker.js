// Database configuration
const DB_NAME = 'QuetxalTVOffline';
const DB_VERSION = 1;

// ─── IndexedDB Connection Helper ─────────────────────────────────────────────
function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('downloads')) {
        db.createObjectStore('downloads', { keyPath: 'contentId' });
      }
      if (!db.objectStoreNames.contains('chunks')) {
        db.createObjectStore('chunks', { keyPath: ['contentId', 'chunkIndex'] });
      }
    };
  });
}

// ─── Crypto Helpers (Web Crypto API) ──────────────────────────────────────────
async function decryptChunk(key, encryptedData, iv) {
  return crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv },
    key,
    encryptedData
  );
}

async function importKey(jwk) {
  return crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'AES-GCM' },
    true,
    ['encrypt', 'decrypt']
  );
}

// ─── IndexedDB Operations ─────────────────────────────────────────────────────
async function getDownloadMetadata(contentId) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('downloads', 'readonly');
    const store = tx.objectStore('downloads');
    const req = store.get(contentId);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function getChunk(contentId, chunkIndex) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('chunks', 'readonly');
    const store = tx.objectStore('chunks');
    const req = store.get([contentId, chunkIndex]);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

// ─── Service Worker Lifecycle ────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// ─── Fetch Interception ──────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  if (url.pathname.includes('/offline-video/')) {
    const parts = url.pathname.split('/');
    const contentId = parts[parts.indexOf('offline-video') + 1];

    if (contentId) {
      event.respondWith(handleOfflineVideoRequest(event.request, contentId));
    }
  }
});

const CHUNK_SIZE = 1024 * 1024; // 1MB chunks

async function handleOfflineVideoRequest(request, contentId) {
  try {
    const metadata = await getDownloadMetadata(contentId);
    if (!metadata) {
      return new Response('Offline video not found', { status: 404 });
    }

    const key = await importKey(metadata.jwkKey);
    const rangeHeader = request.headers.get('Range');
    const totalSize = metadata.totalSize;

    let start = 0;
    let end = totalSize - 1;

    // Parse Range header if present (e.g. bytes=1000-20000)
    if (rangeHeader) {
      const parts = rangeHeader.replace(/bytes=/, '').split('-');
      start = parseInt(parts[0], 10);
      if (parts[1]) {
        end = parseInt(parts[1], 10);
      }
    }

    // Ensure range is within bounds
    start = Math.max(0, Math.min(start, totalSize - 1));
    end = Math.max(start, Math.min(end, totalSize - 1));

    const contentLength = end - start + 1;
    const startChunk = Math.floor(start / CHUNK_SIZE);
    const endChunk = Math.floor(end / CHUNK_SIZE);

    // Create ReadableStream to yield decrypted chunks on demand
    let cancelled = false;
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for (let index = startChunk; index <= endChunk; index++) {
            if (cancelled) break;

            const chunk = await getChunk(contentId, index);
            if (!chunk) {
              throw new Error(`Chunk ${index} not found in IndexedDB`);
            }

            // Decrypt the chunk
            const decryptedBuffer = await decryptChunk(key, chunk.encryptedData, chunk.iv);
            if (cancelled) break;

            // Determine slice start and end offset within this decrypted chunk
            let sliceStart = 0;
            let sliceEnd = decryptedBuffer.byteLength;

            if (index === startChunk) {
              sliceStart = start % CHUNK_SIZE;
            }
            if (index === endChunk) {
              const rangeOffset = end % CHUNK_SIZE;
              sliceEnd = Math.min(rangeOffset + 1, decryptedBuffer.byteLength);
            }

            const sliced = decryptedBuffer.slice(sliceStart, sliceEnd);
            
            try {
              controller.enqueue(new Uint8Array(sliced));
            } catch (enqueueError) {
              // If the stream was closed/cancelled during decryption, exit loop gracefully
              break;
            }
          }
          if (!cancelled) {
            try {
              controller.close();
            } catch (e) {}
          }
        } catch (err) {
          if (!cancelled) {
            console.error('Error streaming decrypted video chunks', err);
            try {
              controller.error(err);
            } catch (e) {}
          }
        }
      },
      cancel(reason) {
        cancelled = true;
      }
    });

    // Return 206 Partial Content if requested with Range, otherwise 200 OK
    const status = rangeHeader ? 206 : 200;
    const headers = new Headers({
      'Content-Type': 'video/mp4',
      'Content-Length': String(contentLength),
      'Accept-Ranges': 'bytes',
    });

    if (rangeHeader) {
      headers.set('Content-Range', `bytes ${start}-${end}/${totalSize}`);
    }

    return new Response(stream, {
      status,
      statusText: rangeHeader ? 'Partial Content' : 'OK',
      headers,
    });
  } catch (error) {
    console.error('Service Worker failed to handle offline video request', error);
    return new Response('Error loading decrypted video stream', { status: 500 });
  }
}
