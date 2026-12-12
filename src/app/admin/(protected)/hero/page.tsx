'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { uploadFileToR2 } from '@/components/admin/uploadHelpers';

export default function AdminHeroPage() {
  const [form, setForm] = useState({
    owner_name: 'YOUNES.',
    hero_label: '',
    hero_title: '',
    hero_subtitle: '',
    biography: '',
    expertise_one_title: '',
    expertise_one_description: '',
    expertise_two_title: '',
    expertise_two_description: '',
    portrait_url: '',
    cv_object_key: '',
    hero_primary_cta_href: '#studio',
    narrative_title: '',
    narrative_description: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/hero', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (data.settings) {
          const s = data.settings;
          setForm({
            owner_name: s.owner_name ?? 'YOUNES.',
            hero_label: s.hero_label ?? '',
            hero_title: s.hero_title ?? '',
            hero_subtitle: s.hero_subtitle ?? '',
            biography: s.biography ?? '',
            expertise_one_title: s.expertise_one_title ?? '',
            expertise_one_description: s.expertise_one_description ?? '',
            expertise_two_title: s.expertise_two_title ?? '',
            expertise_two_description: s.expertise_two_description ?? '',
            portrait_url: s.portrait_url ?? '',
            cv_object_key: s.cv_object_key ?? '',
            hero_primary_cta_href: s.hero_primary_cta_href ?? '#studio',
            narrative_title: s.narrative_title ?? '',
            narrative_description: s.narrative_description ?? '',
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handlePortraitUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const { publicUrl, objectKey } = await uploadFileToR2(file, 'portraits');
      setForm((prev) => ({ ...prev, portrait_url: publicUrl || objectKey }));
      setToast({ type: 'success', text: 'Portrait uploaded to server. Click Save to apply.' });
    } catch (err) {
      setToast({ type: 'error', text: err instanceof Error ? err.message : 'Upload failed' });
    }
  };

  const handleCvUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const { objectKey } = await uploadFileToR2(file, 'documents');
      setForm((prev) => ({ ...prev, cv_object_key: objectKey }));
      setToast({ type: 'success', text: 'CV uploaded to server. Click Save to apply.' });
    } catch (err) {
      setToast({ type: 'error', text: err instanceof Error ? err.message : 'Upload failed' });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const res = await fetch('/api/admin/hero', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to update hero settings');
      setToast({ type: 'success', text: 'Hero & narrative settings published.' });
    } catch (err) {
      setToast({ type: 'error', text: err instanceof Error ? err.message : 'Save failed' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p style={{ color: '#9ca3af' }}>Loading hero settings...</p>;

  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '20px' }}>
        Hero &amp; Narrative Management
      </h1>
      {toast ? <div className={`admin-toast ${toast.type}`}>{toast.text}</div> : null}

      <form onSubmit={handleSubmit} className="admin-card admin-form-grid">
        <div className="admin-field">
          <label>Brand / Owner Name</label>
          <input
            className="admin-input"
            value={form.owner_name}
            onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
            required
          />
        </div>
        <div className="admin-field">
          <label>Professional Label</label>
          <input
            className="admin-input"
            value={form.hero_label}
            onChange={(e) => setForm({ ...form, hero_label: e.target.value })}
            required
          />
        </div>
        <div className="admin-field">
          <label>Main Heading (use newline for line break)</label>
          <textarea
            className="admin-textarea"
            rows={2}
            value={form.hero_title}
            onChange={(e) => setForm({ ...form, hero_title: e.target.value })}
            required
          />
        </div>
        <div className="admin-field">
          <label>Optional Subtitle</label>
          <input
            className="admin-input"
            value={form.hero_subtitle}
            onChange={(e) => setForm({ ...form, hero_subtitle: e.target.value })}
          />
        </div>
        <div className="admin-field full">
          <label>Hero Biography</label>
          <textarea
            className="admin-textarea"
            rows={3}
            value={form.biography}
            onChange={(e) => setForm({ ...form, biography: e.target.value })}
            required
          />
        </div>
        <div className="admin-field">
          <label>Expertise 1 Title</label>
          <input
            className="admin-input"
            value={form.expertise_one_title}
            onChange={(e) => setForm({ ...form, expertise_one_title: e.target.value })}
            required
          />
        </div>
        <div className="admin-field">
          <label>Expertise 2 Title</label>
          <input
            className="admin-input"
            value={form.expertise_two_title}
            onChange={(e) => setForm({ ...form, expertise_two_title: e.target.value })}
            required
          />
        </div>
        <div className="admin-field">
          <label>Expertise 1 Description</label>
          <textarea
            className="admin-textarea"
            rows={2}
            value={form.expertise_one_description}
            onChange={(e) => setForm({ ...form, expertise_one_description: e.target.value })}
            required
          />
        </div>
        <div className="admin-field">
          <label>Expertise 2 Description</label>
          <textarea
            className="admin-textarea"
            rows={2}
            value={form.expertise_two_description}
            onChange={(e) => setForm({ ...form, expertise_two_description: e.target.value })}
            required
          />
        </div>
        <div className="admin-field">
          <label>Portrait Image URL (or upload to server)</label>
          <input
            className="admin-input"
            value={form.portrait_url}
            onChange={(e) => setForm({ ...form, portrait_url: e.target.value })}
          />
          <input
            type="file"
            accept="image/*"
            style={{ marginTop: '6px' }}
            onChange={(e) => void handlePortraitUpload(e.target.files?.[0])}
          />
        </div>
        <div className="admin-field">
          <label>CV File Key (or upload PDF to server)</label>
          <input
            className="admin-input"
            value={form.cv_object_key}
            onChange={(e) => setForm({ ...form, cv_object_key: e.target.value })}
          />
          <input
            type="file"
            accept=".pdf,.doc,.docx"
            style={{ marginTop: '6px' }}
            onChange={(e) => void handleCvUpload(e.target.files?.[0])}
          />
        </div>
        <div className="admin-field">
          <label>Primary Button Destination</label>
          <input
            className="admin-input"
            value={form.hero_primary_cta_href}
            onChange={(e) => setForm({ ...form, hero_primary_cta_href: e.target.value })}
          />
        </div>
        <div className="admin-field">
          <label>Narrative Heading</label>
          <textarea
            className="admin-textarea"
            rows={2}
            value={form.narrative_title}
            onChange={(e) => setForm({ ...form, narrative_title: e.target.value })}
          />
        </div>
        <div className="admin-field full">
          <label>Narrative Description</label>
          <textarea
            className="admin-textarea"
            rows={3}
            value={form.narrative_description}
            onChange={(e) => setForm({ ...form, narrative_description: e.target.value })}
          />
        </div>
        <div className="admin-field full">
          <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Hero & Narrative'}
          </button>
        </div>
      </form>
    </div>
  );
}
