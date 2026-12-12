'use client';

import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  Film,
  FolderOpen,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
  Image as ImageIcon,
  Pencil,
} from 'lucide-react';
import type { Video, VideoCategory } from '@/types/database';
import {
  startResumableVideoUpload,
  uploadFileToR2,
  type ResumableUploadController,
  type ResumableUploadStats,
} from './uploadHelpers';

interface ServerVideoItem {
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
  const [existingVideoUrl, setExistingVideoUrl] = useState('');
  const [thumbnailObjectKey, setThumbnailObjectKey] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [technologyText, setTechnologyText] = useState('');
  const [isDisplayed, setIsDisplayed] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [uploadStats, setUploadStats] = useState<ResumableUploadStats | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [saving, setSaving] = useState(false);

  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [serverItems, setServerItems] = useState<ServerVideoItem[]>([]);
  const [loadingServer, setLoadingServer] = useState(false);

  const uploaderRef = useRef<ResumableUploadController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
      setToast({ type: 'error', text: 'Could not load your videos. Please refresh the page.' });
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
        setName(file.name.replace(/\.[^.]+$/, ''));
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
    setExistingVideoUrl('');
    setThumbnailObjectKey('');
    setThumbnailUrl('');
    setTechnologyText('Premiere Pro, After Effects');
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
    setExistingVideoUrl(v.video_url || '');
    setThumbnailObjectKey(v.thumbnail_object_key || '');
    setThumbnailUrl(v.thumbnail_url || '');
    setTechnologyText((v.technology || []).join(', '));
    setIsDisplayed(v.is_displayed);
    setSortOrder(v.sort_order);
    attachSelectedVideo(null);
    setThumbFile(null);
    setUploadStats(null);
    setIsPaused(false);
    setModalOpen(true);
  };

  const openServerLibrary = async () => {
    setServerModalOpen(true);
    setLoadingServer(true);
    try {
      const res = await fetch('/api/admin/r2-videos', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not open server library');
      setServerItems(data.items || []);
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not open server library',
      });
    } finally {
      setLoadingServer(false);
    }
  };

  const importFromServer = (item: ServerVideoItem) => {
    setServerModalOpen(false);
    setEditingId(null);
    const filename = item.key.split('/').pop() || item.key;
    setName(filename.replace(/\.[^.]+$/, ''));
    setDescription('');
    setCategoryId(categories[0]?.id ?? '');
    setExistingVideoUrl(item.publicUrl || `/api/videos/stream/${item.key}`);
    setThumbnailObjectKey('');
    setThumbnailUrl('');
    setTechnologyText('Premiere Pro, After Effects');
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
      setToast({ type: 'error', text: 'Please choose a category for this video.' });
      return;
    }

    if (!videoFile && !existingVideoUrl.trim()) {
      setToast({
        type: 'error',
        text: 'Please choose a video file to upload to the server.',
      });
      return;
    }

    setSaving(true);
    setToast(null);
    setIsPaused(false);
    try {
      let finalVideoUrl = existingVideoUrl;
      let finalThumbKey = thumbnailObjectKey;
      let finalThumbUrl = thumbnailUrl;

      if (thumbFile) {
        const uploadedThumb = await uploadFileToR2(thumbFile, 'thumbnails');
        finalThumbKey = uploadedThumb.objectKey;
        if (uploadedThumb.publicUrl) {
          finalThumbUrl = uploadedThumb.publicUrl;
        }
      }

      if (videoFile) {
        const controller = startResumableVideoUpload(videoFile, setUploadStats);
        uploaderRef.current = controller;
        const uploaded = await controller.promise;
        uploaderRef.current = null;
        finalVideoUrl = uploaded.publicUrl || `/api/videos/stream/${uploaded.objectKey}`;
      }

      const payload = {
        ...(editingId ? { id: editingId } : {}),
        category_id: Number(categoryId),
        name,
        description,
        provider: 'mp4',
        video_url: finalVideoUrl,
        stream_uid: '',
        thumbnail_object_key: finalThumbKey,
        thumbnail_url: finalThumbUrl,
        aspect_ratio: '9:16',
        technology: technologyText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        status: 'ready',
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
        throw new Error(data.error || 'Could not save video');
      }

      setModalOpen(false);
      setUploadStats(null);
      setToast({
        type: 'success',
        text: editingId ? 'Video updated.' : 'Video uploaded to server and saved.',
      });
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
    if (!confirm('Remove this video from your portfolio and server?')) return;
    const res = await fetch(`/api/admin/videos?id=${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.ok) {
      setToast({ type: 'success', text: 'Video removed.' });
      await loadData();
    } else {
      setToast({ type: 'error', text: data.error || 'Could not remove video' });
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

  const publishedCount = videos.filter((v) => v.is_displayed).length;

  return (
    <div className="vm-page">
      <div className="vm-header">
        <div>
          <div className="vm-eyebrow">MEDIA STUDIO</div>
          <h1 className="vm-title">Your Videos</h1>
          <p className="vm-subtitle">
            Upload vertical reels directly to your server, organize them by category, and publish to your portfolio.
          </p>
        </div>
        <div className="vm-header-actions">
          <button type="button" className="admin-btn admin-btn-secondary" onClick={openServerLibrary}>
            <FolderOpen size={16} />
            <span>Server Library</span>
          </button>
          <button type="button" className="admin-btn admin-btn-primary" onClick={openCreate}>
            <Plus size={16} />
            <span>Upload Video</span>
          </button>
        </div>
      </div>

      <div className="vm-summary-strip">
        <div className="vm-summary-pill">
          <span className="vm-summary-num">{videos.length}</span>
          <span className="vm-summary-label">Total Videos</span>
        </div>
        <div className="vm-summary-pill">
          <span className="vm-summary-num">{publishedCount}</span>
          <span className="vm-summary-label">Live on Site</span>
        </div>
        <div className="vm-summary-pill">
          <span className="vm-summary-num">{categories.length}</span>
          <span className="vm-summary-label">Categories</span>
        </div>
      </div>

      {toast ? <div className={`admin-toast ${toast.type}`}>{toast.text}</div> : null}

      <div className="admin-card vm-toolbar-card">
        <div className="vm-toolbar">
          <div className="vm-search-box">
            <Search size={16} className="vm-search-icon" />
            <input
              type="search"
              className="admin-input vm-search-input"
              placeholder="Search by video title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="vm-filter-pills" role="tablist" aria-label="Filter by category">
            <button
              type="button"
              className={`vm-filter-pill ${filterCategory === 'all' ? 'active' : ''}`}
              onClick={() => setFilterCategory('all')}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`vm-filter-pill ${filterCategory === String(cat.id) ? 'active' : ''}`}
                onClick={() => setFilterCategory(String(cat.id))}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="vm-empty">Loading your videos...</div>
        ) : filtered.length === 0 ? (
          <div className="vm-empty">
            <Film size={32} />
            <p>No videos found here yet.</p>
            <button type="button" className="admin-btn admin-btn-primary" onClick={openCreate}>
              Upload Your First Video
            </button>
          </div>
        ) : (
          <div className="vm-grid">
            {filtered.map((v) => (
              <article key={v.id} className="vm-card">
                <div className="vm-card-media">
                  {v.thumbnail_url ? (
                    <img src={v.thumbnail_url} alt={v.name} className="vm-card-thumb" />
                  ) : v.video_url ? (
                    <video
                      src={v.video_url}
                      muted
                      playsInline
                      preload="metadata"
                      className="vm-card-thumb"
                    />
                  ) : (
                    <div className="vm-card-placeholder">
                      <Film size={28} />
                    </div>
                  )}
                  <span className={`vm-status-badge ${v.is_displayed ? 'live' : 'draft'}`}>
                    {v.is_displayed ? 'Live' : 'Hidden'}
                  </span>
                </div>

                <div className="vm-card-body">
                  <div className="vm-card-meta">
                    <span>{v.category?.name || 'Uncategorized'}</span>
                    <span>#{v.sort_order}</span>
                  </div>
                  <h3 className="vm-card-title" title={v.name}>
                    {v.name}
                  </h3>
                  {v.description ? (
                    <p className="vm-card-desc">{v.description}</p>
                  ) : null}

                  <div className="vm-card-actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary vm-action-btn"
                      onClick={() => openEdit(v)}
                    >
                      <Pencil size={14} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger vm-action-btn"
                      onClick={() => handleDelete(v.id)}
                    >
                      <Trash2 size={14} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {modalOpen ? (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal vm-modal">
            <div className="vm-modal-head">
              <div>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                  {editingId ? 'Edit Video Details' : 'Upload New Video'}
                </h2>
                <p style={{ fontSize: '0.82rem', color: '#9ca3af', marginTop: '2px' }}>
                  Stored securely on your media server
                </p>
              </div>
              <button
                type="button"
                className="vm-icon-close"
                onClick={() => {
                  void handleCancelUpload();
                  setModalOpen(false);
                }}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="admin-form-grid">
              <div className="admin-field full">
                <label>
                  {editingId ? 'Replace Video File (optional)' : 'Choose Video File'}
                </label>
                <div
                  className={`vm-dropzone ${isDragging ? 'dragging' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
                    onChange={(e) => attachSelectedVideo(e.target.files?.[0] || null)}
                    style={{ display: 'none' }}
                  />
                  <UploadCloud size={28} className="vm-drop-icon" />
                  <div className="vm-drop-title">
                    {videoFile
                      ? videoFile.name
                      : existingVideoUrl
                        ? 'Current video is saved on server — drop a new file to replace it'
                        : 'Drop your video here, or click to browse'}
                  </div>
                  <div className="vm-drop-hint">
                    {videoFile
                      ? `${formatBytes(videoFile.size)} — ready for fast server upload`
                      : 'MP4, MOV, or WebM up to 2 GB'}
                  </div>
                </div>

                {localPreviewUrl ? (
                  <video
                    src={localPreviewUrl}
                    controls
                    muted
                    className="vm-preview-video"
                  />
                ) : null}

                {uploadStats ? (
                  <div className="vm-upload-panel">
                    <div className="vm-upload-stats">
                      <span>
                        Uploading: <strong>{uploadStats.percent}%</strong> (
                        {formatBytes(uploadStats.uploadedBytes)} /{' '}
                        {formatBytes(uploadStats.totalBytes)})
                      </span>
                      <span>
                        {formatBytes(uploadStats.speedBytesPerSec)}/s &middot;{' '}
                        {uploadStats.etaSeconds}s left
                      </span>
                    </div>
                    <div className="admin-progress">
                      <div
                        className="admin-progress-bar"
                        style={{ width: `${uploadStats.percent}%` }}
                      />
                    </div>
                    {saving ? (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={handlePauseResume}
                        >
                          {isPaused ? <Play size={14} /> : <Pause size={14} />}
                          <span>{isPaused ? 'Resume' : 'Pause'}</span>
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger"
                          onClick={handleCancelUpload}
                        >
                          Cancel Upload
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="admin-field">
                <label>Video Title</label>
                <input
                  type="text"
                  className="admin-input"
                  placeholder="e.g. Brand Commercial Reel"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="admin-field">
                <label>Category</label>
                <select
                  className="admin-select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  required
                >
                  <option value="">Choose a category...</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="admin-field">
                <label>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <ImageIcon size={14} /> Cover Image (optional)
                  </span>
                </label>
                <input
                  type="file"
                  className="admin-input"
                  accept="image/*"
                  onChange={(e) => setThumbFile(e.target.files?.[0] || null)}
                />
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

              <div className="admin-field full">
                <label>Short Description (optional)</label>
                <textarea
                  className="admin-textarea"
                  rows={2}
                  placeholder="Briefly describe this edit..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="admin-field">
                <label>Software Used</label>
                <input
                  type="text"
                  className="admin-input"
                  placeholder="Premiere Pro, After Effects"
                  value={technologyText}
                  onChange={(e) => setTechnologyText(e.target.value)}
                />
              </div>

              <div className="admin-field" style={{ justifyContent: 'center' }}>
                <label className="vm-checkbox-label">
                  <input
                    type="checkbox"
                    checked={isDisplayed}
                    onChange={(e) => setIsDisplayed(e.target.checked)}
                  />
                  <span>Show on public Work page</span>
                </label>
              </div>

              <div className="admin-field full vm-modal-footer">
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
                  {saving
                    ? 'Uploading to Server...'
                    : editingId
                      ? 'Save Changes'
                      : 'Upload & Save Video'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {serverModalOpen ? (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="vm-modal-head">
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 800 }}>Server Video Library</h2>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                  Pick any video already stored on your server to add it to a category
                </p>
              </div>
              <button
                type="button"
                className="vm-icon-close"
                onClick={() => setServerModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            {loadingServer ? (
              <p style={{ color: '#9ca3af', padding: '16px 0' }}>Loading server files...</p>
            ) : serverItems.length === 0 ? (
              <p style={{ color: '#9ca3af', padding: '16px 0' }}>
                No videos are on the server yet. Click <strong>Upload Video</strong> to add your first one.
              </p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>File Name</th>
                      <th>Size</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {serverItems.map((item) => (
                      <tr key={item.key}>
                        <td style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                          {item.key.split('/').pop() || item.key}
                        </td>
                        <td>{formatBytes(item.size)}</td>
                        <td>
                          <button
                            type="button"
                            className="admin-btn admin-btn-primary"
                            onClick={() => importFromServer(item)}
                          >
                            Use This Video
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
