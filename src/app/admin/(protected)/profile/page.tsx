'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { uploadFileToR2 } from '@/components/admin/uploadHelpers';
import { useLanguage } from '@/components/i18n/LanguageProvider';

export default function AdminProfilePage() {
  const { dict } = useLanguage();
  const t = dict.admin.profile;

  const [fullName, setFullName] = useState('');
  const [professionalTitle, setProfessionalTitle] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/profile', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (data.profile) {
          setFullName(data.profile.full_name || '');
          setProfessionalTitle(data.profile.professional_title || '');
          setBio(data.profile.bio || '');
          setLocation(data.profile.location || '');
          setAvatarUrl(data.profile.avatar_url || '');
        }
        setContactEmail(data.contact_email || '');
        setPhone(data.phone || '');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const { publicUrl, objectKey } = await uploadFileToR2(file, 'portraits');
      setAvatarUrl(publicUrl || objectKey);
      setToast({ type: 'success', text: t.imageUploaded });
    } catch (err) {
      setToast({ type: 'error', text: err instanceof Error ? err.message : 'Upload failed' });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          professional_title: professionalTitle,
          bio,
          location,
          avatar_url: avatarUrl,
          contact_email: contactEmail,
          phone,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to save profile');
      setToast({ type: 'success', text: t.saved });
    } catch (err) {
      setToast({ type: 'error', text: err instanceof Error ? err.message : 'Save failed' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p style={{ color: '#9ca3af' }}>{t.loading}</p>;

  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '20px' }}>{t.title}</h1>
      {toast ? <div className={`admin-toast ${toast.type}`}>{toast.text}</div> : null}

      <form onSubmit={handleSubmit} className="admin-card admin-form-grid">
        <div className="admin-field">
          <label>{t.fullName}</label>
          <input
            type="text"
            className="admin-input"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </div>
        <div className="admin-field">
          <label>{t.professionalTitle}</label>
          <input
            type="text"
            className="admin-input"
            value={professionalTitle}
            onChange={(e) => setProfessionalTitle(e.target.value)}
          />
        </div>
        <div className="admin-field">
          <label>{t.location}</label>
          <input
            type="text"
            className="admin-input"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>
        <div className="admin-field">
          <label>{t.contactEmail}</label>
          <input
            type="email"
            className="admin-input"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            dir="ltr"
          />
        </div>
        <div className="admin-field">
          <label>{t.phone}</label>
          <input
            type="text"
            className="admin-input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            dir="ltr"
          />
        </div>
        <div className="admin-field">
          <label>{t.avatar}</label>
          <input
            type="text"
            className="admin-input"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            dir="ltr"
          />
          <input
            type="file"
            accept="image/*"
            style={{ marginTop: '6px' }}
            onChange={(e) => void handleAvatarUpload(e.target.files?.[0])}
          />
        </div>
        <div className="admin-field full">
          <label>{t.bio}</label>
          <textarea
            className="admin-textarea"
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </div>
        <div className="admin-field full">
          <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
            {saving ? dict.common.saving : t.saveBtn}
          </button>
        </div>
      </form>
    </div>
  );
}
