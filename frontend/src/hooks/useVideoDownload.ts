import { useState, useEffect, useCallback } from 'react'
import { authorizeDownload } from '../api/catalog'
import {
  saveDownloadMetadata,
  saveChunk,
  generateEncryptionKey,
  encryptChunk,
  deleteDownload,
  getAllDownloads,
  getDownloadMetadata,
  canUseEncryptedOfflineDownloads,
  encryptedOfflineUnavailableMessage,
  type DownloadMetadata,
} from '../utils/cryptoDb'

const CHUNK_SIZE = 1024 * 1024 // 1MB chunks

export function useVideoDownload() {
  const [downloadProgress, setDownloadProgress] = useState<number>(0)
  const [isDownloading, setIsDownloading] = useState<boolean>(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const [downloadedVideos, setDownloadedVideos] = useState<DownloadMetadata[]>([])

  // Refresh list of offline downloads
  const refreshDownloads = useCallback(async () => {
    try {
      const list = await getAllDownloads()
      setDownloadedVideos(list)
    } catch (err) {
      console.error('Failed to load offline downloads list', err)
    }
  }, [])

  useEffect(() => {
    refreshDownloads()
  }, [refreshDownloads])

  const checkIfDownloaded = useCallback(async (contentId: string): Promise<boolean> => {
    const meta = await getDownloadMetadata(contentId)
    return meta !== null
  }, [])

  const deleteDownloadedVideo = useCallback(async (contentId: string) => {
    try {
      await deleteDownload(contentId)
      await refreshDownloads()
    } catch (err) {
      console.error(`Failed to delete offline video ${contentId}`, err)
    }
  }, [refreshDownloads])

  const downloadVideo = useCallback(async (contentId: string, title: string, posterUrl: string) => {
    setIsDownloading(true)
    setDownloadProgress(0)
    setDownloadError(null)

    try {
      if (!canUseEncryptedOfflineDownloads()) {
        throw new Error(encryptedOfflineUnavailableMessage())
      }

      // 1. Get download URL from API
      const { downloadUrl } = await authorizeDownload(contentId)
      if (!downloadUrl) {
        throw new Error('No se pudo obtener la URL de descarga del catálogo.')
      }

      // 2. Fetch the video stream
      const response = await fetch(downloadUrl)
      if (!response.ok) {
        throw new Error(`Error de red al descargar el video: ${response.status}`)
      }

      const totalSize = Number(response.headers.get('content-length') || 0)
      if (!totalSize) {
        throw new Error('No se pudo determinar el tamaño del video (Content-Length faltante).')
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('La respuesta de red no contiene un flujo de lectura.')
      }

      // 3. Generate symmetric AES-GCM encryption key
      const key = await generateEncryptionKey()

      let downloadedBytes = 0
      let chunkIndex = 0
      let buffer = new Uint8Array(CHUNK_SIZE)
      let bufferOffset = 0

      // 4. Read the video stream chunk-by-chunk
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        if (value) {
          downloadedBytes += value.length
          setDownloadProgress(Math.round((downloadedBytes / totalSize) * 100))

          let inputOffset = 0
          while (inputOffset < value.length) {
            const bytesToCopy = Math.min(value.length - inputOffset, CHUNK_SIZE - bufferOffset)
            buffer.set(value.subarray(inputOffset, inputOffset + bytesToCopy), bufferOffset)
            bufferOffset += bytesToCopy
            inputOffset += bytesToCopy

            // When buffer is full (1MB), encrypt it and save
            if (bufferOffset === CHUNK_SIZE) {
              const { encryptedData, iv } = await encryptChunk(key, buffer.buffer)
              await saveChunk(contentId, chunkIndex, encryptedData, iv)
              chunkIndex++
              
              // Reset buffer
              buffer = new Uint8Array(CHUNK_SIZE)
              bufferOffset = 0
            }
          }
        }
      }

      // Encrypt and save any leftover bytes in the buffer
      if (bufferOffset > 0) {
        const slicedBuffer = buffer.slice(0, bufferOffset)
        const { encryptedData, iv } = await encryptChunk(key, slicedBuffer.buffer)
        await saveChunk(contentId, chunkIndex, encryptedData, iv)
        chunkIndex++
      }

      // 5. Export key to JWK and save metadata in IndexedDB
      const jwkKey = await globalThis.crypto.subtle.exportKey('jwk', key)
      await saveDownloadMetadata({
        contentId,
        title,
        posterUrl,
        totalSize,
        chunkCount: chunkIndex,
        jwkKey,
        createdAt: Date.now(),
      })

      await refreshDownloads()
      setDownloadProgress(100)
    } catch (err) {
      console.error('Error in offline download flow:', err)
      setDownloadError(err instanceof Error ? err.message : 'Error desconocido al descargar.')
    } finally {
      setIsDownloading(false)
    }
  }, [refreshDownloads])

  return {
    downloadVideo,
    downloadProgress,
    isDownloading,
    downloadError,
    downloadedVideos,
    deleteDownloadedVideo,
    checkIfDownloaded,
    refreshDownloads,
  }
}
