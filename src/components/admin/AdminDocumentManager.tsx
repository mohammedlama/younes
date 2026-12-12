'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { DocumentRecord, DocumentType } from '@/types/database';
import { uploadFileToR2 } from './uploadHelpers';

export function AdminDocumentManager() {
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [docType, setDocType] = useState<DocumentType>('cv');
  const [isDisplayed, setIsDisplayed] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/documents', { cache: 'no-store' });
      const data = await res.json();
      setDocs(data.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDocs();
  }, [loadDocs]);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      setToast({ type: 'error', text: 'Please select a document file to upload.' });
      return;
    }

    setSaving(true);
    setToast(null);
    setProgress(0);
    try {
      const { objectKey } = await uploadFileToR2(file, 'documents', setProgress);
      const res = await fetch('/api/admin/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name || file.name,
          document_type: docType,
          object_key: objectKey,
          is_displayed: isDisplayed,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to save document record');
      }
      setName('');
      setFile(null);
      setProgress(null);
      setToast({ type: 'success', text: 'Document uploaded to Cloudflare R2.' });
      await loadDocs();
    } catch (err) {
      setToast({ type: 'error', text: err instanceof Error ? err.message : 'Upload failed' });
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (id: number) => {
    const res = await fetch(`/api/admin/documents/${id}/download`);
    const data = await res.json();
    if (data.ok && data.downloadUrl) {
      window.open(data.downloadUrl, '_blank', 'noopener,noreferrer');
    } else {
      setToast({ type: 'error', text: data.error || 'Could not generate download link' });
    }
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/admin/documents?id=${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.ok) {
      setToast({ type: 'success', text: 'Document deleted from R2 and database.' });
      await loadDocs();
    } else {
      setToast({ type: 'error', text: data.error || 'Delete failed' });
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '6px' }}>
        Documents &amp; CV (Cloudflare R2)
      </h1>
      <p style={{ fontSize: '0.875rem', color: '#9ca3af', marginBottom: '20px' }}>
        Upload CV, certificates, diplomas, and other documents privately to Cloudflare R2.
      </p>

      {toast ? <div className={`admin-toast ${toast.type}`}>{toast.text}</div> : null}

      <form onSubmit={handleUpload} className="admin-card admin-form-grid">
        <div className="admin-field">
          <label>Document Name</label>
          <input
            type="text"
            className="admin-input"
            placeholder="e.g. Younes Mammeri CV 2026"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="admin-field">
          <label>Document Type</label>
          <select
            className="admin-select"
            value={docType}
            onChange={(e) => setDocType(e.target.value as DocumentType)}
          >
            <option value="cv">CV</option>
            <option value="certificate">Certificate</option>
            <option value="diploma">Diploma</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div className="admin-field">
          <label>File (PDF, DOC, PNG, JPG)</label>
          <input
            type="file"
            className="admin-input"
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            required
          />
          {progress !== null ? (
            <div className="admin-progress">
              <div className="admin-progress-bar" style={{ width: `${progress}%` }} />
            </div>
          ) : null}
        </div>
        <div className="admin-field" style={{ justifyContent: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="checkbox"
              checked={isDisplayed}
              onChange={(e) => setIsDisplayed(e.target.checked)}
            />
            <span>Visible / Active</span>
          </label>
        </div>
        <div className="admin-field full">
          <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
            {saving ? 'Uploading...' : 'Upload Document to R2'}
          </button>
        </div>
      </form>

      <div className="admin-card">
        {loading ? (
          <p style={{ color: '#9ca3af' }}>Loading documents...</p>
        ) : docs.length === 0 ? (
          <p style={{ color: '#9ca3af' }}>No documents uploaded yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Object Key</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {docs.map((doc) => (
                  <tr key={doc.id}>
                    <td>{doc.name}</td>
                    <td>
                      <span className="admin-pill gray">{doc.document_type}</span>
                    </td>
                    <td style={{ fontSize: '0.78rem', color: '#9ca3af' }}>{doc.object_key}</td>
                    <td>
                      <span className={`admin-pill ${doc.is_displayed ? 'green' : 'gray'}`}>
                        {doc.is_displayed ? 'Visible' : 'Hidden'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() => handleDownload(doc.id)}
                        >
                          Download
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger"
                          onClick={() => handleDelete(doc.id)}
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
    </div>
  );
}
