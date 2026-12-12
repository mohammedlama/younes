'use client';

import Link from 'next/link';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import type { SocialLink } from '@/types/database';

interface FooterProps {
  ownerName?: string;
  footerYear?: string;
  socialLinks?: SocialLink[];
}

export function Footer({
  ownerName,
  footerYear = '2026',
  socialLinks = [],
}: FooterProps) {
  const { dict } = useLanguage();

  const linkedin =
    socialLinks.find((s) => s.platform.toLowerCase().includes('linkedin'))?.url ||
    'https://www.linkedin.com/in/younes-mammeri-8a32aa353/?skipRedirect=true';
  const instagram =
    socialLinks.find((s) => s.platform.toLowerCase().includes('instagram'))?.url ||
    'https://www.instagram.com/nex_edits12/';

  return (
    <footer>
      <div className="footer-content">
        <div className="logo-text small">
          {ownerName || dict.common.brand} &copy; {footerYear}
        </div>
        <div className="footer-links">
          <Link href="/privacy">{dict.footer.privacy}</Link>
          <Link href="/terms">{dict.footer.terms}</Link>
        </div>
        <div className="footer-socials">
          <a
            href={linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={dict.home.linkedin}
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
              <rect x="2" y="9" width="4" height="12" />
              <circle cx="4" cy="4" r="2" />
            </svg>
          </a>
          <a
            href={instagram}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={dict.home.instagram}
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
