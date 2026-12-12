'use client';

import { AdminCollectionManager } from '@/components/admin/AdminCollectionManager';

export default function AdminSkillsPage() {
  return (
    <AdminCollectionManager
      resource="skills"
      title="Skills Management"
      description="Manage editing and motion graphics skills displayed on the About page."
      searchKey="name"
      fields={[
        { name: 'name', label: 'Skill Name', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'text', required: true, defaultValue: 'Software' },
        { name: 'proficiency', label: 'Proficiency (0-100, optional)', type: 'number', defaultValue: 90 },
        { name: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 1 },
        { name: 'is_displayed', label: 'Visibility', type: 'boolean', defaultValue: true },
      ]}
      columns={[
        { key: 'name', label: 'Skill' },
        { key: 'category', label: 'Category' },
        { key: 'proficiency', label: 'Proficiency' },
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
