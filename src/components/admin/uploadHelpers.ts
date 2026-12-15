import type { UploadFolder } from '@/lib/cloudflare/r2';

export async function uploadFileToR2(
  file: File,
  folder: UploadFolder,
  onProgress?: (pct: number) => void
): Promise<{ objectKey: string; publicUrl: string }> {
  const presignRes = await fetch('/api/uploads/presign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      folder,
      filename: file.name,
      contentType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
    }),
  });

  const presignData = await presignRes.json();
  if (!presignRes.ok || !presignData.ok) {
    throw new Error(presignData.error || 'Failed to get R2 upload URL');
  }

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', presignData.uploadUrl);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    if (presignData.cacheControl) {
      xhr.setRequestHeader('Cache-Control', presignData.cacheControl);
    }
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`R2 upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error('Network error during R2 upload'));
    xhr.send(file);
  });

  return {
    objectKey: presignData.objectKey,
    publicUrl: presignData.publicUrl || '',
  };
}

export interface ResumableUploadStats {
  percent: number;
  uploadedBytes: number;
  totalBytes: number;
  speedBytesPerSec: number;
  etaSeconds: number;
  completedParts: number;
  totalParts: number;
  status: 'uploading' | 'processing' | 'completed' | 'paused' | 'failed';
}

export interface ResumableUploadController {
  pause: () => void;
  resume: () => void;
  abort: () => Promise<void>;
  promise: Promise<{ objectKey: string; publicUrl: string }>;
}

const CHUNK_SIZE = 5 * 1024 * 1024; // 5 MB (S3/R2 minimum multipart part size)
const CONCURRENCY = 3;

/**
 * Fast, parallel, resumable S3 Multipart uploader to Cloudflare R2 (`videos/` prefix).
 * Uses single PUT for files <= 8 MB and 3-way parallel 5 MB chunks for larger videos.
 */
export function startResumableVideoUpload(
  file: File,
  onStats: (stats: ResumableUploadStats) => void
): ResumableUploadController {
  let paused = false;
  let aborted = false;
  let resumeResolver: (() => void) | null = null;
  let activeXhrs = new Set<XMLHttpRequest>();
  let uploadId = '';
  let objectKey = '';

  const waitIfPaused = async () => {
    while (paused && !aborted) {
      await new Promise<void>((resolve) => {
        resumeResolver = resolve;
      });
    }
  };

  const run = async (): Promise<{ objectKey: string; publicUrl: string }> => {
    const startTime = Date.now();
    let lastSampleTime = startTime;
    let lastSampleBytes = 0;
    let emaSpeed = 0;

    const computeMovingSpeed = (uploadedBytes: number): { speed: number; eta: number } => {
      const now = Date.now();
      const dt = (now - lastSampleTime) / 1000;
      const dBytes = uploadedBytes - lastSampleBytes;
      if (dt >= 0.25 && dBytes >= 0) {
        const instantSpeed = dBytes / dt;
        emaSpeed = emaSpeed === 0 ? instantSpeed : emaSpeed * 0.72 + instantSpeed * 0.28;
        lastSampleTime = now;
        lastSampleBytes = uploadedBytes;
      }
      const speed = emaSpeed > 0 ? emaSpeed : uploadedBytes / Math.max(0.2, (now - lastSampleTime) / 1000);
      const remaining = Math.max(0, file.size - uploadedBytes);
      const eta = speed > 0 ? Math.max(0, Math.round(remaining / speed)) : 0;
      return { speed, eta };
    };

    // Fast path for small clips <= 8 MB
    if (file.size <= 8 * 1024 * 1024) {
      const res = await uploadFileToR2(file, 'videos', (pct) => {
        const uploaded = Math.round((pct / 100) * file.size);
        const { speed, eta } = computeMovingSpeed(uploaded);
        onStats({
          percent: pct,
          uploadedBytes: uploaded,
          totalBytes: file.size,
          speedBytesPerSec: speed,
          etaSeconds: eta,
          completedParts: pct === 100 ? 1 : 0,
          totalParts: 1,
          status: pct === 100 ? 'processing' : 'uploading',
        });
      });
      return res;
    }

    const initRes = await fetch('/api/uploads/multipart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'init',
        folder: 'videos',
        filename: file.name,
        contentType: file.type || 'video/mp4',
        sizeBytes: file.size,
      }),
    });
    const initData = await initRes.json();
    if (!initRes.ok || !initData.ok) {
      throw new Error(initData.error || 'Failed to initialize multipart upload');
    }

    uploadId = initData.uploadId;
    objectKey = initData.objectKey;

    const totalParts = Math.ceil(file.size / CHUNK_SIZE);
    const partLoadedBytes = new Array<number>(totalParts).fill(0);
    const completedParts: { PartNumber: number; ETag: string }[] = [];
    let nextPartIndex = 0;

    const emitProgress = (overrideStatus?: ResumableUploadStats['status']) => {
      const uploadedBytes = partLoadedBytes.reduce((sum, n) => sum + n, 0);
      const { speed, eta } = computeMovingSpeed(uploadedBytes);

      onStats({
        percent: overrideStatus === 'processing' || overrideStatus === 'completed'
          ? 100
          : Math.min(99, Math.round((uploadedBytes / file.size) * 100)),
        uploadedBytes,
        totalBytes: file.size,
        speedBytesPerSec: speed,
        etaSeconds: eta,
        completedParts: completedParts.length,
        totalParts,
        status: overrideStatus || (paused ? 'paused' : 'uploading'),
      });
    };

    const uploadSinglePart = async (partIndex: number) => {
      const partNumber = partIndex + 1;
      const start = partIndex * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const blob = file.slice(start, end);

      for (let attempt = 1; attempt <= 3; attempt++) {
        await waitIfPaused();
        if (aborted) throw new Error('Upload cancelled');

        const signRes = await fetch('/api/uploads/multipart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'sign-part',
            objectKey,
            uploadId,
            partNumber,
          }),
        });
        const signData = await signRes.json();
        if (!signRes.ok || !signData.ok) {
          throw new Error(signData.error || 'Failed to sign upload part');
        }

        try {
          const etag = await new Promise<string>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            activeXhrs.add(xhr);
            xhr.open('PUT', signData.uploadUrl);
            xhr.upload.onprogress = (e) => {
              if (e.lengthComputable) {
                partLoadedBytes[partIndex] = e.loaded;
                emitProgress();
              }
            };
            xhr.onload = () => {
              activeXhrs.delete(xhr);
              if (xhr.status >= 200 && xhr.status < 300) {
                const rawEtag = xhr.getResponseHeader('ETag') || xhr.getResponseHeader('etag') || `"part-${partNumber}"`;
                partLoadedBytes[partIndex] = blob.size;
                emitProgress();
                resolve(rawEtag);
              } else {
                reject(new Error(`Part ${partNumber} failed (${xhr.status})`));
              }
            };
            xhr.onerror = () => {
              activeXhrs.delete(xhr);
              reject(new Error(`Network error on part ${partNumber}`));
            };
            xhr.onabort = () => {
              activeXhrs.delete(xhr);
              reject(new Error('Part aborted'));
            };
            xhr.send(blob);
          });

          completedParts.push({ PartNumber: partNumber, ETag: etag });
          return;
        } catch (err) {
          if (aborted) throw err;
          if (paused) {
            partLoadedBytes[partIndex] = 0;
            emitProgress();
            attempt -= 1; // Don't count pause-abort as a failure retry
            await waitIfPaused();
            continue;
          }
          if (attempt === 3) throw err;
          await new Promise((r) => setTimeout(r, attempt * 600));
        }
      }
    };

    const worker = async () => {
      while (nextPartIndex < totalParts && !aborted) {
        await waitIfPaused();
        if (aborted) break;
        const idx = nextPartIndex++;
        if (idx >= totalParts) break;
        await uploadSinglePart(idx);
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, totalParts) }, worker));

    if (aborted) throw new Error('Upload cancelled');

    emitProgress('processing');

    const completeRes = await fetch('/api/uploads/multipart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'complete',
        objectKey,
        uploadId,
        parts: completedParts,
      }),
    });
    const completeData = await completeRes.json();
    if (!completeRes.ok || !completeData.ok) {
      throw new Error(completeData.error || 'Failed to finalize multipart upload');
    }

    onStats({
      percent: 100,
      uploadedBytes: file.size,
      totalBytes: file.size,
      speedBytesPerSec: file.size / Math.max(0.2, (Date.now() - startTime) / 1000),
      etaSeconds: 0,
      completedParts: totalParts,
      totalParts,
      status: 'completed',
    });

    return {
      objectKey: completeData.objectKey,
      publicUrl: completeData.publicUrl || '',
    };
  };

  return {
    pause: () => {
      paused = true;
      activeXhrs.forEach((x) => x.abort());
    },
    resume: () => {
      paused = false;
      resumeResolver?.();
      resumeResolver = null;
    },
    abort: async () => {
      aborted = true;
      paused = false;
      resumeResolver?.();
      activeXhrs.forEach((x) => x.abort());
      if (uploadId && objectKey) {
        await fetch('/api/uploads/multipart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'abort', objectKey, uploadId }),
        }).catch(() => {});
      }
    },
    promise: run(),
  };
}
