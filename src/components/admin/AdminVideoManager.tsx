'use client';

import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import type { Video, VideoCategory, VideoProvider, VideoStatus } from '@/types/database';
import {
  startResumableVideoUpload,
  uploadFileToR2,
  type ResumableUploadController,
  type ResumableUploadStats,
} from './uploadHelpers';

interface R2VideoItem {
  key: string;
  size: number;
  lastModified: string;
  publicUrl: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function AdminVideoManager() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [categories, setCategories] = useState<VideoCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [provider, setProvider] = useState<VideoProvider>('mp4');
  const [videoUrl, setVideoUrl] = useState('');
  const [thumbnailObjectKey, setThumbnailObjectKey] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [technologyText, setTechnologyText] = useState('');
  const [status, setStatus] = useState<VideoStatus>('ready');
  const [isDisplayed, setIsDisplayed] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [uploadStats, setUploadStats] = useState<ResumableUploadStats | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [saving, setSaving] = useState(false);

  const [r2ModalOpen, setR2ModalOpen] = useState(false);
  const [r2Items, setR2Items] = useState<R2VideoItem[]>([]);
  const [loadingR2, setLoadingR2] = useState(false);

  const uploaderRef = useRef<ResumableUploadController | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [vRes, cRes] = await Promise.all([
        fetch('/api/admin/videos', { cache: 'no-store' }),
        fetch('/api/admin/categories', { cache: 'no-store' }),
      ]);
      const vData = await vRes.json();
      const cData = await cRes.json();
      setVideos(vData.items || []);
      setCategories(cData.items || []);
    } catch {
      setToast({ type: 'error', text: 'Failed to load videos or categories.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const attachSelectedVideo = (file: File | null) => {
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setVideoFile(file);
    if (file) {
      setLocalPreviewUrl(URL.createObjectURL(file));
      if (!name.trim()) {
        setName(file.name);
      }
    } else {
      setLocalPreviewUrl('');
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setCategoryId(categories[0]?.id ?? '');
    setProvider('mp4');
    setVideoUrl('');
    setThumbnailObjectKey('');
    setThumbnailUrl('');
    setTechnologyText('Premiere Pro, After Effects');
    setStatus('ready');
    setIsDisplayed(true);
    setSortOrder(videos.length + 1);
    attachSelectedVideo(null);
    setThumbFile(null);
    setUploadStats(null);
    setIsPaused(false);
    setModalOpen(true);
  };

  const openEdit = (v: Video) => {
    setEditingId(v.id);
    setName(v.name);
    setDescription(v.description || '');
    setCategoryId(v.category_id);
    setProvider(v.provider);
    setVideoUrl(v.video_url || '');
    setThumbnailObjectKey(v.thumbnail_object_key || '');
    setThumbnailUrl(v.thumbnail_url || '');
    setTechnologyText((v.technology || []).join(', '));
    setStatus(v.status);
    setIsDisplayed(v.is_displayed);
    setSortOrder(v.sort_order);
    attachSelectedVideo(null);
    setThumbFile(null);
    setUploadStats(null);
    setIsPaused(false);
    setModalOpen(true);
  };

  const openR2Browser = async () => {
    setR2ModalOpen(true);
    setLoadingR2(true);
    try {
      const res = await fetch('/api/admin/r2-videos', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to list R2 bucket');
      setR2Items(data.items || []);
    } catch (err) {
      setToast({ type: 'error', text: err instanceof Error ? err.message : 'Failed to list R2' });
    } finally {
      setLoadingR2(false);
    }
  };

  const importFromR2 = (item: R2VideoItem) => {
    setR2ModalOpen(false);
    setEditingId(null);
    setName(item.key.split('/').pop() || item.key);
    setDescription('');
    setCategoryId(categories[0]?.id ?? '');
    setProvider('mp4');
    setVideoUrl(item.publicUrl || `/api/videos/stream/${item.key}`);
    setThumbnailObjectKey('');
    setThumbnailUrl('');
    setTechnologyText('Premiere Pro, After Effects');
    setStatus('ready');
    setIsDisplayed(true);
    setSortOrder(videos.length + 1);
    attachSelectedVideo(null);
    setThumbFile(null);
    setUploadStats(null);
    setIsPaused(false);
    setModalOpen(true);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped && dropped.type.startsWith('video/')) {
      attachSelectedVideo(dropped);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!categoryId) {
      setToast({ type: 'error', text: 'Please select a category.' });
      return;
    }

    if (provider === 'mp4' && !videoFile && !videoUrl.trim()) {
      setToast({
        type: 'error',
        text: 'Please select a video file to upload or enter a video URL.',
      });
      return;
    }

    setSaving(true);
    setToast(null);
    setIsPaused(false);
    try {
      let finalVideoUrl = videoUrl;
      let finalStatus: VideoStatus = status;
      let finalThumbKey = thumbnailObjectKey;
      let finalThumbUrl = thumbnailUrl;

      if (thumbFile) {
        const uploadedThumb = await uploadFileToR2(thumbFile, 'thumbnails');
        finalThumbKey = uploadedThumb.objectKey;
        if (uploadedThumb.publicUrl) {
          finalThumbUrl = uploadedThumb.publicUrl;
        }
      }

      if (provider === 'mp4' && videoFile) {
        const controller = startResumableVideoUpload(videoFile, setUploadStats);
        uploaderRef.current = controller;
        const uploadedR2 = await controller.promise;
        uploaderRef.current = null;
        finalVideoUrl = uploadedR2.publicUrl || `/api/videos/stream/${uploadedR2.objectKey}`;
        finalStatus = 'ready';
      }

      const payload = {
        ...(editingId ? { id: editingId } : {}),
        category_id: Number(categoryId),
        name,
        description,
        provider,
        video_url: finalVideoUrl,
        stream_uid: '',
        thumbnail_object_key: finalThumbKey,
        thumbnail_url: finalThumbUrl,
        aspect_ratio: '9:16',
        technology: technologyText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        status: finalStatus,
        is_displayed: isDisplayed,
        sort_order: Number(sortOrder),
      };

      const res = await fetch('/api/admin/videos', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to save video');
      }

      setModalOpen(false);
      setUploadStats(null);
      setToast({ type: 'success', text: 'Video saved to R2 & Supabase.' });
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Save failed';
      if (msg !== 'Upload cancelled') {
        setToast({ type: 'error', text: msg });
      }
    } finally {
      uploaderRef.current = null;
      setSaving(false);
    }
  };

  const handlePauseResume = () => {
    if (!uploaderRef.current) return;
    if (isPaused) {
      uploaderRef.current.resume();
      setIsPaused(false);
    } else {
      uploaderRef.current.pause();
      setIsPaused(true);
    }
  };

  const handleCancelUpload = async () => {
    if (uploaderRef.current) {
      await uploaderRef.current.abort();
      uploaderRef.current = null;
    }
    setUploadStats(null);
    setIsPaused(false);
    setSaving(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this video from Supabase and R2?')) return;
    const res = await fetch(`/api/admin/videos?id=${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.ok) {
      setToast({ type: 'success', text: 'Video deleted.' });
      await loadData();
    } else {
      setToast({ type: 'error', text: data.error || 'Delete failed' });
    }
  };

  const filtered = videos.filter((v) => {
    const matchesSearch =
      !search.trim() ||
      v.name.toLowerCase().includes(search.toLowerCase()) ||
      (v.description || '').toLowerCase().includes(search.toLowerCase());
    const matchesCat = filterCategory === 'all' || String(v.category_id) === filterCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          marginBottom: '20px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Video Management (Cloudflare R2)</h1>
          <p style={{ fontSize: '0.875rem', color: '#9ca3af', marginTop: '4px' }}>
            Fast parallel resumable uploads directly to your R2 <code>videos/</code> bucket, linked to Supabase.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={openR2Browser}>
            Browse R2 videos/
          </button>
          <button type="button" className="admin-btn admin-btn-primary" onClick={openCreate}>
            + Upload Video
          </button>
        </div>
      </div>

      {toast ? <div className={`admin-toast ${toast.type}`}>{toast.text}</div> : null}

      <div className="admin-card">
        <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <input
            type="search"
            className="admin-input"
            style={{ maxWidth: '280px' }}
            placeholder="Search videos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="admin-select"
            style={{ maxWidth: '240px' }}
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p style={{ color: '#9ca3af' }}>Loading videos...</p>
        ) : filtered.length === 0 ? (
          <p style={{ color: '#9ca3af' }}>No videos match your filter.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Visibility</th>
                  <th>Order</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => (
                  <tr key={v.id}>
                    <td style={{ fontWeight: 600 }}>{v.name}</td>
                    <td>{v.category?.name || `#${v.category_id}`}</td>
                    <td>
                      <span className="admin-pill gray">{v.provider === 'mp4' ? 'R2 / MP4' : v.provider}</span>
                    </td>
                    <td>
                      <span
                        className={`admin-pill ${v.status === 'ready'
                          ? 'green'
                          : v.status === 'failed'
                            ? 'red'
                            : 'amber'
                          }`}
                      >
                        {v.status}
                      </span>
                    </td>
                    <td>
                      <span className={`admin-pill ${v.is_displayed ? 'green' : 'gray'}`}>
                        {v.is_displayed ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td>{v.sort_order}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() => openEdit(v)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger"
                          onClick={() => handleDelete(v.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen ? (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '16px' }}>
              {editingId ? 'Edit Video' : 'Upload Video to R2'}
            </h2>
            <form onSubmit={handleSave} className="admin-form-grid">
              <div className="admin-field">
                <label>Title</label>
                <input
                  type="text"
                  className="admin-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="admin-field">
                <label>Category (from Supabase)</label>
                <select
                  className="admin-select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  required
                >
                  <option value="">Select category...</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="admin-field">
                <label>Source Type</label>
                <select
                  className="admin-select"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as VideoProvider)}
                >
                  <option value="mp4">Cloudflare R2 Direct (Fast Resumable)</option>
                  <option value="youtube">YouTube</option>
                  <option value="vimeo">Vimeo</option>
                </select>
              </div>

              <div className="admin-field">
                <label>Display Order</label>
                <input
                  type="number"
                  className="admin-input"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                />
              </div>

              {provider === 'mp4' ? (
                <div className="admin-field full">
                  <label>
                    Resumable Multipart Video Uploader (R2 <code>videos/</code> bucket)
                  </label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    style={{
                      border: `2px dashed ${isDragging ? '#f5f3ef' : 'rgba(255,255,255,0.2)'}`,
                      borderRadius: '12px',
                      padding: '18px',
                      textAlign: 'center',
                      background: isDragging ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.25)',
                    }}
                  >
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
                      onChange={(e) => attachSelectedVideo(e.target.files?.[0] || null)}
                      style={{ marginBottom: '8px' }}
                    />
                    <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                      {videoFile
                        ? `Selected: ${videoFile.name} (${formatBytes(videoFile.size)})`
                        : 'Drag & drop an MP4/WebM/MOV file here, or click to browse (up to 2 GB)'}
                    </div>
                  </div>

                  {localPreviewUrl ? (
                    <video
                      src={localPreviewUrl}
                      controls
                      muted
                      style={{
                        width: '100%',
                        maxHeight: '220px',
                        borderRadius: '10px',
                        marginTop: '10px',
                        background: '#000',
                      }}
                    />
                  ) : null}

                  {uploadStats ? (
                    <div style={{ marginTop: '10px' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.78rem',
                          color: '#d1d5db',
                        }}
                      >
                        <span>
                          {uploadStats.percent}% ({formatBytes(uploadStats.uploadedBytes)} /{' '}
                          {formatBytes(uploadStats.totalBytes)})
                        </span>
                        <span>
                          {formatBytes(uploadStats.speedBytesPerSec)}/s &middot; ETA{' '}
                          {uploadStats.etaSeconds}s &middot; Parts {uploadStats.completedParts}/
                          {uploadStats.totalParts}
                        </span>
                      </div>
                      <div className="admin-progress">
                        <div
                          className="admin-progress-bar"
                          style={{ width: `${uploadStats.percent}%` }}
                        />
                      </div>
                      {saving ? (
                        <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                          <button
                            type="button"
                            className="admin-btn admin-btn-secondary"
                            onClick={handlePauseResume}
                          >
                            {isPaused ? 'Resume Upload' : 'Pause Upload'}
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn-danger"
                            onClick={handleCancelUpload}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="admin-field full">
                <label>Video URL (auto-filled from R2 after upload, or paste URL)</label>
                <input
                  type="text"
                  className="admin-input"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/..."
                />
              </div>

              <div className="admin-field">
                <label>Upload Thumbnail to R2 (optional)</label>
                <input
                  type="file"
                  className="admin-input"
                  accept="image/*"
                  onChange={(e) => setThumbFile(e.target.files?.[0] || null)}
                />
              </div>

              <div className="admin-field">
                <label>Thumbnail URL (optional)</label>
                <input
                  type="text"
                  className="admin-input"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                />
              </div>

              <div className="admin-field full">
                <label>Description</label>
                <textarea
                  className="admin-textarea"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="admin-field">
                <label>Technologies (comma-separated)</label>
                <input
                  type="text"
                  className="admin-input"
                  value={technologyText}
                  onChange={(e) => setTechnologyText(e.target.value)}
                />
              </div>

              <div className="admin-field" style={{ justifyContent: 'center' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={isDisplayed}
                    onChange={(e) => setIsDisplayed(e.target.checked)}
                  />
                  <span>Publish on Public Work Page</span>
                </label>
              </div>

              <div
                className="admin-field full"
                style={{
                  display: 'flex',
                  flexDirection: 'row',
                  justifyContent: 'flex-end',
                  gap: '10px',
                }}
              >
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => {
                    void handleCancelUpload();
                    setModalOpen(false);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                  {saving ? 'Uploading & Saving...' : 'Save Video'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {r2ModalOpen ? (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px',
              }}
            >
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                R2 Bucket: <code>videos/</code>
              </h2>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setR2ModalOpen(false)}
              >
                Close
              </button>
            </div>
            {loadingR2 ? (
              <p style={{ color: '#9ca3af' }}>Loading objects from Cloudflare R2...</p>
            ) : r2Items.length === 0 ? (
              <p style={{ color: '#9ca3af' }}>
                No video files in <code>videos/</code> yet. Use <strong>+ Upload Video</strong> to upload directly.
              </p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Object Key</th>
                      <th>Size</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r2Items.map((item) => (
                      <tr key={item.key}>
                        <td style={{ fontSize: '0.82rem' }}>{item.key}</td>
                        <td>{formatBytes(item.size)}</td>
                        <td>
                          <button
                            type="button"
                            className="admin-btn admin-btn-primary"
                            onClick={() => importFromR2(item)}
                          >
                            Link to Category
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
