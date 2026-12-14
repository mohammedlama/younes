import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Control Room | YOUNES.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
