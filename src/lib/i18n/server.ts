import { cookies } from 'next/headers';
import { normalizeLocale, type Locale } from './index';

export async function getRequestLocale(): Promise<Locale> {
  try {
    const cookieStore = await cookies();
    return normalizeLocale(cookieStore.get('locale')?.value);
  } catch {
    return 'en';
  }
}
