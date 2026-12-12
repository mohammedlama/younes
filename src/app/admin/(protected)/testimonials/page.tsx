'use client';

import { AdminCollectionManager } from '@/components/admin/AdminCollectionManager';

export default function AdminTestimonialsPage() {
  return (
    <AdminCollectionManager
      resource="testimonials"
      title="Testimonial Management"
      description="Edit the quote, author name, designation, avatar, and visibility."
      searchKey="author_name"
      fields={[
        { name: 'quote', label: 'Quote', type: 'textarea', required: true, fullWidth: true },
        { name: 'author_name', label: 'Author Name', type: 'text', required: true },
        { name: 'author_title', label: 'Author Designation', type: 'text', required: true },
        {
          name: 'avatar_url',
          label: 'Avatar URL',
          type: 'text',
          defaultValue: '/assets/younes_professional.png',
          fullWidth: true,
        },
        { name: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 1 },
        { name: 'is_displayed', label: 'Visibility', type: 'boolean', defaultValue: true },
      ]}
      columns={[
        { key: 'author_name', label: 'Author' },
        { key: 'author_title', label: 'Role' },
        { key: 'quote', label: 'Quote' },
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
