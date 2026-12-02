import React, { useState } from 'react';
import { ArrowRight, Calendar } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import { SEOHead } from '../components/common/SEOHead';
import { NewsPost } from '../types/database';
import { resolveArtistImage } from '../data/artist-media';

interface NewsPageProps {
  onSelectPost: (post: NewsPost) => void;
}

export const NewsPage: React.FC<NewsPageProps> = ({ onSelectPost }) => {
  const { newsPosts } = useDatabase();
  const [selectedTag, setSelectedTag] = useState<string>('All');

  const publishedPosts = newsPosts.filter((p) => p.status === 'published');
  const allTags = ['All', ...Array.from(new Set(publishedPosts.flatMap((p) => p.tags || [])))];

  const filtered =
    selectedTag === 'All'
      ? publishedPosts
      : publishedPosts.filter((p) => (p.tags || []).includes(selectedTag));

  return (
    <div className="space-y-10 pb-16">
      <SEOHead
        title="News & Dispatches — DANA Official"
        description="Official music announcements, Swiss and German tour updates, and Diary Club news from DANA on officialdanamusic.online."
        canonicalPath="/news"
      />

      <section className="space-y-2 border-b border-[var(--border-subtle)] pb-8 max-w-2xl">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
          Official Dispatches
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
          News &amp; Tour Notes
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Verified release notes, Swiss &amp; European live announcements, and vinyl pressing updates
          directly from DANA and Mouthwatering Records.
        </p>
      </section>

      <div className="flex flex-wrap gap-2">
        {allTags.map((tag) => (
          <button
            key={tag}
            onClick={() => setSelectedTag(tag)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              selectedTag === tag
                ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                : 'bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((post, idx) => (
          <article
            key={post.id}
            onClick={() => onSelectPost(post)}
            className="group fx-spotlight-card cursor-pointer rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-col justify-between"
          >
            <div>
              <div className="aspect-video overflow-hidden bg-[var(--bg-elevated)]">
                <img
                  src={resolveArtistImage(post.heroImageUrl, idx)}
                  alt={post.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="fx-photo-grade w-full h-full object-cover"
                />
              </div>
              <div className="p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)]">
                  <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>{new Date(post.publishAt).toLocaleDateString()}</span>
                  <span>·</span>
                  <span className="text-[var(--accent)] font-semibold">{post.tags?.[0] || 'News'}</span>
                </div>
                <h2 className="font-display text-xl font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors leading-snug">
                  {post.title}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-3 leading-relaxed">
                  {post.body}
                </p>
              </div>
            </div>
            <div className="px-5 pb-5 pt-2 flex items-center justify-between text-xs font-semibold text-[var(--accent)]">
              <span>Read Dispatch</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </article>
        ))}
      </section>
    </div>
  );
};
