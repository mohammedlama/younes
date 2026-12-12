'use client';

import { useEffect, useState, type FormEvent } from 'react';

export default function AdminSettingsPage() {
  const [form, setForm] = useState({
    site_title: '',
    footer_year: '2026',
    privacy_policy: '',
    terms_of_service: '',
    contact_email: '',
    phone: '',
    work_teaser_title: '',
    work_teaser_subtitle: '',
    contact_title: '',
    contact_pill: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/settings', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        setForm((prev) => ({
          ...prev,
          ...(data.siteSettings || {}),
          contact_email: data.portfolioSettings?.contact_email || '',
          phone: data.portfolioSettings?.phone || '',
          work_teaser_title: data.portfolioSettings?.work_teaser_title || '',
          work_teaser_subtitle: data.portfolioSettings?.work_teaser_subtitle || '',
          contact_title: data.portfolioSettings?.contact_title || '',
          contact_pill: data.portfolioSettings?.contact_pill || '',
        }));
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to save settings');
      setToast({ type: 'success', text: 'Site settings saved.' });
    } catch (err) {
      setToast({ type: 'error', text: err instanceof Error ? err.message : 'Save failed' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p style={{ color: '#9ca3af' }}>Loading settings...</p>;

  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '20px' }}>
        Global Site Settings
      </h1>
      {toast ? <div className={`admin-toast ${toast.type}`}>{toast.text}</div> : null}

      <form onSubmit={handleSubmit} className="admin-card admin-form-grid">
        <div className="admin-field">
          <label>Website Title</label>
          <input
            className="admin-input"
            value={form.site_title}
            onChange={(e) => setForm({ ...form, site_title: e.target.value })}
            required
          />
        </div>
        <div className="admin-field">
          <label>Footer Year</label>
          <input
            className="admin-input"
            value={form.footer_year}
            onChange={(e) => setForm({ ...form, footer_year: e.target.value })}
            required
          />
        </div>
        <div className="admin-field">
          <label>Contact Email</label>
          <input
            type="email"
            className="admin-input"
            value={form.contact_email}
            onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
          />
        </div>
        <div className="admin-field">
          <label>Phone</label>
          <input
            className="admin-input"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div className="admin-field full">
          <label>Privacy Policy</label>
          <textarea
            className="admin-textarea"
            rows={5}
            value={form.privacy_policy}
            onChange={(e) => setForm({ ...form, privacy_policy: e.target.value })}
          />
        </div>
        <div className="admin-field full">
          <label>Terms of Service</label>
          <textarea
            className="admin-textarea"
            rows={5}
            value={form.terms_of_service}
            onChange={(e) => setForm({ ...form, terms_of_service: e.target.value })}
          />
        </div>
        <div className="admin-field full">
          <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
