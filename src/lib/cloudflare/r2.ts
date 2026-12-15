import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';

export type UploadFolder = 'portraits' | 'thumbnails' | 'documents' | 'media' | 'videos';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);

const ALLOWED_DOCUMENT_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const ALLOWED_MEDIA_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-matroska',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_FILE_BYTES: Record<UploadFolder, number> = {
  portraits: 10 * 1024 * 1024, // 10 MB
  thumbnails: 10 * 1024 * 1024, // 10 MB
  documents: 25 * 1024 * 1024, // 25 MB
  media: 500 * 1024 * 1024, // 500 MB
  videos: 2048 * 1024 * 1024, // 2 GB
};

export function isR2Configured(): boolean {
  return Boolean(
    process.env.CLOUDFLARE_ACCOUNT_ID &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY &&
    process.env.R2_BUCKET_NAME
  );
}

function getR2Client(): S3Client {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error('Cloudflare R2 credentials are not configured');
  }

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

function getBucketName(): string {
  const bucket = process.env.R2_BUCKET_NAME;
  if (!bucket) {
    throw new Error('R2_BUCKET_NAME is not configured');
  }
  return bucket;
}

export function validateUploadRequest(
  folder: UploadFolder,
  contentType: string,
  sizeBytes: number
) {
  const maxBytes = MAX_FILE_BYTES[folder];
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > maxBytes) {
    throw new Error(
      `File size must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))} MB`
    );
  }

  const allowedSet =
    folder === 'documents'
      ? ALLOWED_DOCUMENT_TYPES
      : folder === 'media' || folder === 'videos'
        ? ALLOWED_MEDIA_TYPES
        : ALLOWED_IMAGE_TYPES;

  if (!allowedSet.has(contentType)) {
    throw new Error(`Unsupported file type "${contentType}" for ${folder}`);
  }
}

export function generateSafeObjectKey(folder: UploadFolder, filename: string): string {
  const cleanName = filename
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]/g, '-')
    .replace(/-+/g, '-');
  const dotIndex = cleanName.lastIndexOf('.');
  const rawExt = dotIndex > 0 ? cleanName.slice(dotIndex + 1).replace(/[^a-z0-9]/g, '').slice(0, 10) : '';
  const ext = rawExt || 'bin';
  const rawBase = dotIndex > 0 ? cleanName.slice(0, dotIndex) : cleanName;
  const base = rawBase.replace(/^-+|-+$/g, '').slice(0, 40) || 'file';
  const id = crypto.randomUUID();
  return `${folder}/${Date.now()}-${id.slice(0, 8)}-${base}.${ext}`;
}

export function isValidObjectKey(key: string): boolean {
  return /^(portraits|thumbnails|documents|media|videos)\/[a-zA-Z0-9._-]+$/.test(key);
}

export function getPublicR2Url(objectKey: string): string {
  const baseUrl = process.env.R2_PUBLIC_BASE_URL?.replace(/\/$/, '');
  if (!baseUrl || !objectKey) return '';
  return `${baseUrl}/${objectKey}`;
}

export async function createR2PresignedUploadUrl(params: {
  folder: UploadFolder;
  filename: string;
  contentType: string;
  sizeBytes: number;
}) {
  validateUploadRequest(params.folder, params.contentType, params.sizeBytes);
  const key = generateSafeObjectKey(params.folder, params.filename);
  const client = getR2Client();
  const bucket = getBucketName();

  const isImmutablePublicAsset = params.folder !== 'documents';
  const cacheControl = isImmutablePublicAsset
    ? 'public, max-age=31536000, immutable'
    : 'private, no-store';

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: params.contentType,
    ContentLength: params.sizeBytes,
    CacheControl: cacheControl,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 600 });

  return {
    uploadUrl,
    objectKey: key,
    cacheControl,
    publicUrl: params.folder === 'documents' ? '' : getPublicR2Url(key),
  };
}

export async function initR2MultipartUpload(params: {
  folder: 'videos' | 'media';
  filename: string;
  contentType: string;
  sizeBytes: number;
}) {
  validateUploadRequest(params.folder, params.contentType, params.sizeBytes);
  const objectKey = generateSafeObjectKey(params.folder, params.filename);
  const client = getR2Client();
  const bucket = getBucketName();

  const res = await client.send(
    new CreateMultipartUploadCommand({
      Bucket: bucket,
      Key: objectKey,
      ContentType: params.contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  );

  if (!res.UploadId) {
    throw new Error('Failed to initialize multipart upload');
  }

  return {
    uploadId: res.UploadId,
    objectKey,
    publicUrl: getPublicR2Url(objectKey),
  };
}

export async function signR2MultipartPart(params: {
  objectKey: string;
  uploadId: string;
  partNumber: number;
}) {
  if (!isValidObjectKey(params.objectKey)) {
    throw new Error('Invalid R2 object key');
  }

  const client = getR2Client();
  const bucket = getBucketName();

  const command = new UploadPartCommand({
    Bucket: bucket,
    Key: params.objectKey,
    UploadId: params.uploadId,
    PartNumber: params.partNumber,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 900 });
  return { uploadUrl };
}

export async function completeR2MultipartUpload(params: {
  objectKey: string;
  uploadId: string;
  parts: { PartNumber: number; ETag: string }[];
}) {
  if (!isValidObjectKey(params.objectKey)) {
    throw new Error('Invalid R2 object key');
  }

  const client = getR2Client();
  const bucket = getBucketName();

  await client.send(
    new CompleteMultipartUploadCommand({
      Bucket: bucket,
      Key: params.objectKey,
      UploadId: params.uploadId,
      MultipartUpload: {
        Parts: params.parts
          .slice()
          .sort((a, b) => a.PartNumber - b.PartNumber),
      },
    })
  );

  return {
    objectKey: params.objectKey,
    publicUrl: getPublicR2Url(params.objectKey),
  };
}

export async function abortR2MultipartUpload(params: {
  objectKey: string;
  uploadId: string;
}) {
  if (!isValidObjectKey(params.objectKey)) return;

  const client = getR2Client();
  const bucket = getBucketName();

  await client.send(
    new AbortMultipartUploadCommand({
      Bucket: bucket,
      Key: params.objectKey,
      UploadId: params.uploadId,
    })
  );
}

export async function listR2Objects(prefix = 'videos/') {
  const client = getR2Client();
  const bucket = getBucketName();

  const res = await client.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix,
      MaxKeys: 200,
    })
  );

  return (res.Contents || [])
    .filter((obj) => obj.Key && !obj.Key.endsWith('/') && (obj.Size ?? 0) > 0)
    .map((obj) => ({
      key: obj.Key!,
      size: obj.Size ?? 0,
      lastModified: obj.LastModified?.toISOString() || '',
      publicUrl: getPublicR2Url(obj.Key!),
    }));
}

export async function createR2PresignedStreamUrl(
  objectKey: string,
  expiresInSeconds = 43200,
  quantizeMinutes = 0
): Promise<string> {
  if (!isValidObjectKey(objectKey) && !/^(videos|media)\/[a-zA-Z0-9 ._()\-]+$/.test(objectKey)) {
    throw new Error('Invalid R2 object key');
  }

  const client = getR2Client();
  const bucket = getBucketName();

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ResponseContentDisposition: 'inline',
  });

  const signingDate =
    quantizeMinutes > 0
      ? new Date(Math.floor(Date.now() / (quantizeMinutes * 60_000)) * quantizeMinutes * 60_000)
      : new Date();

  return getSignedUrl(client, command, {
    expiresIn: expiresInSeconds,
    signingDate,
  });
}

export async function createR2PresignedDownloadUrl(
  objectKey: string,
  expiresInSeconds = 120,
  downloadFilename?: string
): Promise<string> {
  if (!isValidObjectKey(objectKey)) {
    throw new Error('Invalid R2 object key');
  }

  const client = getR2Client();
  const bucket = getBucketName();

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ...(downloadFilename
      ? { ResponseContentDisposition: `attachment; filename="${downloadFilename.replace(/"/g, '')}"` }
      : {}),
  });

  return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
}

export async function deleteR2Object(objectKey: string): Promise<void> {
  if (!objectKey || !isValidObjectKey(objectKey)) {
    return;
  }

  const client = getR2Client();
  const bucket = getBucketName();

  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: objectKey,
    })
  );
}
