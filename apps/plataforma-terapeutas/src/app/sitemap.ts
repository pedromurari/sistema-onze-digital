import type { MetadataRoute } from 'next';
import { ARTIGOS } from '@/features/ajuda/artigos';
import { SITE_URL } from '@/config/site';

function dataBr(br: string) {
  const [d, m, a] = br.split('/');
  return new Date(`${a}-${m}-${d}T12:00:00-03:00`);
}

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/ajuda`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/assinar`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/termos`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE_URL}/privacidade`, changeFrequency: 'yearly', priority: 0.2 },
    ...ARTIGOS.map((a) => ({
      url: `${SITE_URL}/ajuda/${a.slug}`,
      lastModified: dataBr(a.atualizado),
      changeFrequency: 'monthly' as const,
      priority: 0.7
    }))
  ];
}
