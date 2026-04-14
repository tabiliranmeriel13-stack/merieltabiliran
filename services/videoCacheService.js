// services/videoCacheService.js
// Downloads and caches lesson videos locally for offline playback

import * as FileSystem from 'expo-file-system/legacy';

const VIDEO_DIR = FileSystem.documentDirectory + 'cached_videos/';

/**
 * Ensure the cache directory exists
 */
async function ensureDir() {
  const info = await FileSystem.getInfoAsync(VIDEO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(VIDEO_DIR, { intermediates: true });
  }
}

/**
 * Generate a stable filename from a URL
 */
function fileNameFromUrl(url) {
  // Hash-like: replace non-alphanumeric with _ and trim length
  return url.replace(/[^a-zA-Z0-9]/g, '_').slice(-80) + '.mp4';
}

/**
 * Get the local file URI for a given remote URL, or null if not cached
 */
export async function getCachedVideoUri(remoteUrl) {
  if (!remoteUrl) return null;
  await ensureDir();
  const localUri = VIDEO_DIR + fileNameFromUrl(remoteUrl);
  const info = await FileSystem.getInfoAsync(localUri);
  return info.exists ? localUri : null;
}

/**
 * Download a video and cache it locally.
 * Returns the local URI when done.
 * @param {string} remoteUrl
 * @param {function} onProgress  optional callback({ loaded, total, fraction })
 */
export async function cacheVideo(remoteUrl, onProgress) {
  if (!remoteUrl) return null;
  await ensureDir();
  const localUri = VIDEO_DIR + fileNameFromUrl(remoteUrl);

  // Already cached
  const info = await FileSystem.getInfoAsync(localUri);
  if (info.exists) return localUri;

  const downloadResumable = FileSystem.createDownloadResumable(
    remoteUrl,
    localUri,
    {},
    onProgress
      ? ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
          onProgress({
            loaded: totalBytesWritten,
            total: totalBytesExpectedToWrite,
            fraction:
              totalBytesExpectedToWrite > 0
                ? totalBytesWritten / totalBytesExpectedToWrite
                : 0,
          });
        }
      : undefined
  );

  const result = await downloadResumable.downloadAsync();
  return result?.uri ?? null;
}

/**
 * Delete a cached video
 */
export async function deleteCachedVideo(remoteUrl) {
  if (!remoteUrl) return;
  const localUri = VIDEO_DIR + fileNameFromUrl(remoteUrl);
  const info = await FileSystem.getInfoAsync(localUri);
  if (info.exists) await FileSystem.deleteAsync(localUri);
}

/**
 * List all cached video files with their size in MB
 * Returns array of { uri, name, sizeMb }
 */
export async function listCachedVideos() {
  await ensureDir();
  try {
    const files = await FileSystem.readDirectoryAsync(VIDEO_DIR);
    const results = [];
    for (const file of files) {
      const uri = VIDEO_DIR + file;
      const info = await FileSystem.getInfoAsync(uri, { size: true });
      results.push({
        uri,
        name: file,
        sizeMb: info.size ? (info.size / (1024 * 1024)).toFixed(1) : '?',
      });
    }
    return results;
  } catch {
    return [];
  }
}

/**
 * Delete all cached videos
 */
export async function clearAllCachedVideos() {
  await ensureDir();
  const files = await FileSystem.readDirectoryAsync(VIDEO_DIR);
  for (const file of files) {
    await FileSystem.deleteAsync(VIDEO_DIR + file, { idempotent: true });
  }
}
