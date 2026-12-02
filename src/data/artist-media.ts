import danaHeroEditorial from '../assets/images/dana_hero_editorial_1796170821020.jpg';
import danaTearyEyedVinyl from '../assets/images/dana_teary_eyed_vinyl_1796170820815.jpg';
import danaLiveStageSwiss from '../assets/images/dana_live_stage_swiss_1796170820048.jpg';
import danaBedroomDemo from '../assets/images/dana_bedroom_demo_session_1796170821434.jpg';
import danaFutureDaughtersPress from '../assets/images/dana_future_daughters_press_1796170821490.jpg';

/**
 * Official DANA (Dana Burkhard) curated visual assets bundled via Vite.
 * Warm 35mm film aesthetic reflecting her Biel/Bienne roots, Mouthwatering Records vinyl
 * releases, intimate Swiss club stages, and diary-entry bedroom sessions.
 */
export const ARTIST_MEDIA = {
  /** Sunlit Biel/Bienne studio window editorial portrait (16:9) */
  heroEditorial: danaHeroEditorial,
  /** Marbled burnt-orange & crimson Teary-Eyed 12-inch vinyl flatlay (1:1) */
  tearyEyedVinyl: danaTearyEyedVinyl,
  /** Intimate packed Swiss club live acoustic performance (4:3) */
  liveStageSwiss: danaLiveStageSwiss,
  /** Unscripted sunlit bedroom floor songwriting & voice-note demo session (4:3) */
  bedroomDemo: danaBedroomDemo,
  /** Vertical arched-window Zurich studio press portrait (3:4) */
  futureDaughtersPress: danaFutureDaughtersPress,
} as const;

export const OFFICIAL_PHOTO_GALLERY = [
  {
    id: 'photo-hero-biel',
    url: ARTIST_MEDIA.heroEditorial,
    title: 'Biel/Bienne Window Light — Official Key Portrait',
    caption:
      '35mm editorial session in DANA’s hometown of Biel/Bienne ahead of the 2026–2027 single era.',
    credit: 'Mouthwatering Records Press Archive',
    city: 'Biel/Bienne, BE',
    year: '2026',
    ratio: '16:9 Editorial',
    featured: true,
  },
  {
    id: 'photo-teary-eyed-vinyl',
    url: ARTIST_MEDIA.tearyEyedVinyl,
    title: 'Teary-Eyed Marbled Vinyl Edition',
    caption:
      'Limited burnt-orange & crimson marbled 180g vinyl pressing alongside handwritten lyric notebooks.',
    credit: 'DANA Visual Direction',
    city: 'Bern / Zurich',
    year: '2024',
    ratio: '1:1 Vinyl Sleeve',
    featured: true,
  },
  {
    id: 'photo-live-swiss-club',
    url: ARTIST_MEDIA.liveStageSwiss,
    title: 'Live on the Swiss Club Circuit',
    caption:
      'Over 200 concerts across Switzerland and Germany—captured under warm amber stage lights with acoustic guitar.',
    credit: 'Official Tour Documentary',
    city: 'Zurich / Biel',
    year: '2025',
    ratio: '4:3 Live Stage',
    featured: false,
  },
  {
    id: 'photo-bedroom-demo',
    url: ARTIST_MEDIA.bedroomDemo,
    title: 'Diary-Entry Bedroom Demo Session',
    caption:
      'Unscripted piano & guitar songwriting moments echoing the raw @danamusic.ch TikTok community.',
    credit: 'Official Artist Archive',
    city: 'Biel/Bienne, CH',
    year: '2026',
    ratio: '4:3 Candid',
    featured: false,
  },
  {
    id: 'photo-future-daughters-press',
    url: ARTIST_MEDIA.futureDaughtersPress,
    title: 'Future Daughters & Songwriter Press Portrait',
    caption:
      'Cleared vertical press photograph for European festival billing, radio features, and EPK kits.',
    credit: 'Official Press Vault',
    city: 'Zurich, ZH',
    year: '2025',
    ratio: '3:4 Press Portrait',
    featured: false,
  },
] as const;

const FALLBACK_CYCLE = [
  ARTIST_MEDIA.heroEditorial,
  ARTIST_MEDIA.tearyEyedVinyl,
  ARTIST_MEDIA.liveStageSwiss,
  ARTIST_MEDIA.bedroomDemo,
  ARTIST_MEDIA.futureDaughtersPress,
];

/**
 * Resolves an image URL safely. Automatically replaces any empty, legacy, or external
 * placeholder paths with DANA's bundled editorial assets so zero broken images appear.
 */
export function resolveArtistImage(url?: string | null, fallbackIndex = 0): string {
  if (
    !url ||
    url.includes('unsplash.com') ||
    url.includes('picsum.photos') ||
    url.includes('placeholder.com') ||
    url.includes('/assets/aistudio/') ||
    url.includes('anthony_beastmode') ||
    url.includes('abm_header')
  ) {
    return FALLBACK_CYCLE[Math.abs(fallbackIndex) % FALLBACK_CYCLE.length];
  }
  return url;
}
