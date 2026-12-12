'use client';

import { useEffect, useState } from 'react';
import { AdminCollectionManager } from '@/components/admin/AdminCollectionManager';
import type { Video } from '@/types/database';

export default function AdminFeaturedProjectsPage() {
  const [videoOptions, setVideoOptions] = useState<{ value: number; label: string }[]>([]);

  useEffect(() => {
    fetch('/api/admin/videos', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        const items = (data.items || []) as Video[];
        setVideoOptions(items.map((v) => ({ value: v.id, label: `${v.name} (#${v.id})` })));
      });
  }, []);

  return (
    <AdminCollectionManager
      resource="featured-projects"
      title="Featured Homepage Projects"
      description="Select up to two existing videos from the videos table to feature on the homepage."
      fields={[
        {
          name: 'video_id',
          label: 'Select Video',
          type: 'select',
          required: true,
          options: videoOptions,
          fullWidth: true,
        },
        { name: 'custom_title', label: 'Display Title Override', type: 'text', fullWidth: true },
        { name: 'custom_category', label: 'Category Label (e.g. VIDEO EDITING)', type: 'text' },
        { name: 'custom_thumbnail_url', label: 'Thumbnail URL Override', type: 'text' },
        { name: 'custom_description', label: 'Description Override', type: 'textarea', fullWidth: true },
        { name: 'sort_order', label: 'Display Order', type: 'number', defaultValue: 1 },
        { name: 'is_displayed', label: 'Homepage Visibility', type: 'boolean', defaultValue: true },
      ]}
      columns={[
        {
          key: 'video',
          label: 'Linked Video',
          render: (item) => {
            const v = item.video as { name?: string } | undefined;
            return v?.name || `Video #${item.video_id}`;
          },
        },
        { key: 'custom_title', label: 'Title Override' },
        { key: 'custom_category', label: 'Category Label' },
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
