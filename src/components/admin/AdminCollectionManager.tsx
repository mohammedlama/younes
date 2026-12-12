'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';

export interface FieldConfig {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'boolean' | 'select' | 'url';
  required?: boolean;
  options?: { value: string | number; label: string }[];
  defaultValue?: string | number | boolean;
  fullWidth?: boolean;
}

export interface ColumnConfig {
  key: string;
  label: string;
  render?: (item: Record<string, unknown>) => React.ReactNode;
}

interface AdminCollectionManagerProps {
  resource: string;
  title: string;
  description: string;
  fields: FieldConfig[];
  columns: ColumnConfig[];
  searchKey?: string;
}

export function AdminCollectionManager({
  resource,
  title,
  description,
  fields,
  columns,
  searchKey,
}: AdminCollectionManagerProps) {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formState, setFormState] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Record<string, unknown> | null>(null);

  const buildDefaults = useCallback(() => {
    const init: Record<string, unknown> = {};
    fields.forEach((f) => {
      init[f.name] =
        f.defaultValue !== undefined
          ? f.defaultValue
          : f.type === 'boolean'
            ? true
            : f.type === 'number'
              ? 0
              : '';
    });
    return init;
  }, [fields]);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/${resource}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to load items');
      }
      setItems(data.items || []);
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load items',
      });
    } finally {
      setLoading(false);
    }
  }, [resource]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const openCreate = () => {
    setEditingId(null);
    setFormState(buildDefaults());
    setModalOpen(true);
  };

  const openEdit = (item: Record<string, unknown>) => {
    setEditingId(Number(item.id));
    const next: Record<string, unknown> = {};
    fields.forEach((f) => {
      next[f.name] = item[f.name] ?? f.defaultValue ?? '';
    });
    setFormState(next);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const method = editingId ? 'PATCH' : 'POST';
      const body = editingId ? { id: editingId, ...formState } : formState;
      const res = await fetch(`/api/admin/${resource}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Save failed');
      }
      setModalOpen(false);
      setToast({
        type: 'success',
        text: editingId ? 'Updated successfully.' : 'Created successfully.',
      });
      await loadItems();
    } catch (err) {
      setToast({ type: 'error', text: err instanceof Error ? err.message : 'Save failed' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/admin/${resource}?id=${deleteTarget.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Delete failed');
      }
      setDeleteTarget(null);
      setToast({ type: 'success', text: 'Deleted successfully.' });
      await loadItems();
    } catch (err) {
      setToast({ type: 'error', text: err instanceof Error ? err.message : 'Delete failed' });
      setDeleteTarget(null);
    }
  };

  const filtered = searchKey && search.trim()
    ? items.filter((item) =>
        String(item[searchKey] || '')
          .toLowerCase()
          .includes(search.toLowerCase())
      )
    : items;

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
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{title}</h1>
          <p style={{ fontSize: '0.875rem', color: '#9ca3af', marginTop: '4px' }}>{description}</p>
        </div>
        <button type="button" className="admin-btn admin-btn-primary" onClick={openCreate}>
          + Add New
        </button>
      </div>

      {toast ? <div className={`admin-toast ${toast.type}`}>{toast.text}</div> : null}

      <div className="admin-card">
        {searchKey ? (
          <div style={{ marginBottom: '16px', maxWidth: '320px' }}>
            <input
              type="search"
              className="admin-input"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        ) : null}

        {loading ? (
          <p style={{ color: '#9ca3af' }}>Loading...</p>
        ) : filtered.length === 0 ? (
          <p style={{ color: '#9ca3af' }}>No records found.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col.key}>{col.label}</th>
                  ))}
                  <th style={{ width: '160px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={String(item.id)}>
                    {columns.map((col) => (
                      <td key={col.key}>
                        {col.render ? col.render(item) : String(item[col.key] ?? '')}
                      </td>
                    ))}
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() => openEdit(item)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger"
                          onClick={() => setDeleteTarget(item)}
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
              {editingId ? 'Edit Item' : 'Create Item'}
            </h2>
            <form onSubmit={handleSubmit} className="admin-form-grid">
              {fields.map((field) => (
                <div
                  key={field.name}
                  className={`admin-field ${field.fullWidth ? 'full' : ''}`}
                >
                  <label htmlFor={`field-${field.name}`}>{field.label}</label>
                  {field.type === 'textarea' ? (
                    <textarea
                      id={`field-${field.name}`}
                      className="admin-textarea"
                      rows={4}
                      required={field.required}
                      value={String(formState[field.name] ?? '')}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                    />
                  ) : field.type === 'select' ? (
                    <select
                      id={`field-${field.name}`}
                      className="admin-select"
                      required={field.required}
                      value={String(formState[field.name] ?? '')}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                    >
                      <option value="">Select...</option>
                      {(field.options || []).map((opt) => (
                        <option key={String(opt.value)} value={String(opt.value)}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : field.type === 'boolean' ? (
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        id={`field-${field.name}`}
                        type="checkbox"
                        checked={Boolean(formState[field.name])}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, [field.name]: e.target.checked }))
                        }
                      />
                      <span>Enabled / Visible</span>
                    </label>
                  ) : (
                    <input
                      id={`field-${field.name}`}
                      type={field.type}
                      className="admin-input"
                      required={field.required}
                      value={String(formState[field.name] ?? '')}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          [field.name]:
                            field.type === 'number'
                              ? e.target.value === ''
                                ? null
                                : Number(e.target.value)
                              : e.target.value,
                        }))
                      }
                    />
                  )}
                </div>
              ))}

              <div
                className="admin-field full"
                style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}
              >
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal" style={{ maxWidth: '420px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '10px' }}>
              Confirm Deletion
            </h2>
            <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: '20px' }}>
              Are you sure you want to delete this item? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-danger"
                onClick={confirmDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
