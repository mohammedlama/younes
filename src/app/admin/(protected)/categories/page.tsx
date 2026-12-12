'use client';

import { AdminCollectionManager } from '@/components/admin/AdminCollectionManager';

export default function AdminCategoriesPage() {
  return (
    <AdminCollectionManager
      resource="categories"
      title="Category Management"
      description="Create, rename, reorder, and hide database-driven video categories."
      searchKey="name"
      fields={[
        { name: 'name', label: 'Category Name', type: 'text', required: true },
        { name: 'slug', label: 'URL Slug (lowercase-hyphens)', type: 'text', required: true },
        { name: 'description', label: 'Subtitle / Description', type: 'text', fullWidth: true },
        { name: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 1 },
        { name: 'is_displayed', label: 'Visibility', type: 'boolean', defaultValue: true },
      ]}
      columns={[
        { key: 'name', label: 'Name' },
        { key: 'slug', label: 'Slug' },
        { key: 'description', label: 'Subtitle' },
        { key: 'sort_order', label: 'Order' },
        {
          key: 'is_displayed',
          label: 'Status',
          render: (item) => (
            <span className={`admin-pill ${item.is_displayed ? 'green' : 'gray'}`}>
              {item.is_displayed ? 'Visible' : 'Hidden'}
            </span>
          ),
        },
      ]}
    />
  );
}
