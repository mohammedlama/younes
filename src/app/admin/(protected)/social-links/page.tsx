'use client';

import { AdminCollectionManager } from '@/components/admin/AdminCollectionManager';

export default function AdminSocialLinksPage() {
  return (
    <AdminCollectionManager
      resource="social-links"
      title="Social Links Management"
      description="Manage social media links in the contact strip and footer."
      searchKey="platform"
      fields={[
        { name: 'platform', label: 'Platform Name (e.g. LINKEDIN)', type: 'text', required: true },
        { name: 'url', label: 'URL', type: 'url', required: true, fullWidth: true },
        { name: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 1 },
        { name: 'is_displayed', label: 'Visibility', type: 'boolean', defaultValue: true },
      ]}
      columns={[
        { key: 'platform', label: 'Platform' },
        { key: 'url', label: 'URL' },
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
