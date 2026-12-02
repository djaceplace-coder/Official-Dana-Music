import React, { useEffect } from 'react';

interface SEOHeadProps {
  title: string;
  description?: string;
  canonicalPath?: string;
  ogImage?: string;
  schemaJson?: Record<string, unknown>;
}

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description = 'Official website of Swiss pop & soul singer-songwriter DANA (Dana Burkhard). Stream Teary-Eyed, Future Daughters, and new 2026 single Somewhere, explore Swiss & German tour dates, and join the Diary Club.',
  canonicalPath = '/',
  ogImage,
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

    updateMeta('description', description);
    updateMeta('og:title', fullTitle, true);
    updateMeta('og:description', description, true);
    updateMeta('og:type', 'website', true);
    updateMeta('og:url', `https://officialdanamusic.online${canonicalPath}`, true);
    if (ogImage) {
      updateMeta('og:image', ogImage, true);
    }

    let linkCanonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!linkCanonical) {
      linkCanonical = document.createElement('link');
      linkCanonical.rel = 'canonical';
      document.head.appendChild(linkCanonical);
    }
    linkCanonical.href = `https://officialdanamusic.online${canonicalPath}`;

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
  }, [fullTitle, description, canonicalPath, ogImage, schemaJson]);

  return null;
};
