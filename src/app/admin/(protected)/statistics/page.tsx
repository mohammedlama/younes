'use client';

import { AdminCollectionManager } from '@/components/admin/AdminCollectionManager';

export default function AdminStatisticsPage() {
  return (
    <AdminCollectionManager
      resource="statistics"
      title="Statistics Management"
      description="Manage the four homepage statistics band items."
      searchKey="label"
      fields={[
        { name: 'prefix', label: 'Prefix (optional)', type: 'text' },
        { name: 'value', label: 'Numeric Value (e.g. 50K, 98)', type: 'text', required: true },
        { name: 'suffix', label: 'Suffix (e.g. +, %)', type: 'text' },
        {
          name: 'icon_name',
          label: 'Icon',
          type: 'select',
          required: true,
          defaultValue: 'award',
          options: [
            { value: 'award', label: 'Award' },
            { value: 'users', label: 'Users / Satisfaction' },
            { value: 'film', label: 'Film / Commercials' },
            { value: 'globe', label: 'Globe / Views' },
          ],
        },
        { name: 'label', label: 'Description Label', type: 'textarea', required: true, fullWidth: true },
        { name: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 1 },
        { name: 'is_displayed', label: 'Visibility', type: 'boolean', defaultValue: true },
      ]}
      columns={[
        {
          key: 'value',
          label: 'Metric',
          render: (item) => `${item.prefix || ''}${item.value}${item.suffix || ''}`,
        },
        { key: 'label', label: 'Label' },
        { key: 'icon_name', label: 'Icon' },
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
