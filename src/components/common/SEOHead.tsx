import React, { useEffect } from 'react';

interface SEOHeadProps {
  title: string;
  description?: string;
  canonicalPath?: string;
  ogImage?: string;
  noindex?: boolean;
  schemaJson?: Record<string, unknown>;
}

const DEFAULT_OG_IMAGE = 'https://officialdanamusic.online/og-cover.jpg';

function toAbsoluteUrl(rawUrl?: string): string {
  if (!rawUrl) return DEFAULT_OG_IMAGE;
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) return rawUrl;
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://officialdanamusic.online';
  return rawUrl.startsWith('/') ? `${origin}${rawUrl}` : `${origin}/${rawUrl}`;
}

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description = 'Official website of Swiss pop & soul singer-songwriter DANA (Dana Burkhard). Stream Teary-Eyed, Future Daughters, and new 2026 single Somewhere, explore Swiss & German tour dates, and join the Diary Club.',
  canonicalPath = '/',
  ogImage,
  noindex = false,
  schemaJson,
}) => {
  const fullTitle = title.includes('DANA')
    ? title
    : `${title} | DANA Official (officialdanamusic.online)`;

  useEffect(() => {
    document.title = fullTitle;

    const updateMeta = (name: string, content: string, property = false) => {
      const attr = property ? 'property' : 'name';
      let el = document.querySelector(`meta[${attr}="${name}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    const resolvedCanonical = `https://officialdanamusic.online${canonicalPath}`;
    const resolvedImage = toAbsoluteUrl(ogImage);

    updateMeta('description', description);
    updateMeta('robots', noindex ? 'noindex, nofollow' : 'index, follow');

    updateMeta('og:site_name', 'DANA Official', true);
    updateMeta('og:type', 'website', true);
    updateMeta('og:title', fullTitle, true);
    updateMeta('og:description', description, true);
    updateMeta('og:url', resolvedCanonical, true);
    updateMeta('og:image', resolvedImage, true);

    updateMeta('twitter:card', 'summary_large_image');
    updateMeta('twitter:title', fullTitle);
    updateMeta('twitter:description', description);
    updateMeta('twitter:image', resolvedImage);

    let linkCanonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!linkCanonical) {
      linkCanonical = document.createElement('link');
      linkCanonical.rel = 'canonical';
      document.head.appendChild(linkCanonical);
    }
    linkCanonical.href = resolvedCanonical;

    const existingScript = document.getElementById('json-ld-schema');
    if (existingScript) existingScript.remove();

    if (schemaJson) {
      const script = document.createElement('script');
      script.id = 'json-ld-schema';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        ...schemaJson,
      });
      document.head.appendChild(script);
    }
  }, [fullTitle, description, canonicalPath, ogImage, noindex, schemaJson]);

  return null;
};
