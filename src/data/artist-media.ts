import danaHeroEditorial from '../assets/images/dana_hero_editorial_1796218744815.jpg';
import danaTearyEyedVinyl from '../assets/images/dana_teary_eyed_vinyl_1796218744350.jpg';
import danaLiveStageSwiss from '../assets/images/dana_live_stage_swiss_1796218745104.jpg';
import danaBedroomDemo from '../assets/images/dana_bedroom_demo_1796218746372.jpg';
import danaFutureDaughtersPress from '../assets/images/dana_future_daughters_1796218745702.jpg';

/**
 * Official DANA (Dana Burkhard) curated visual assets.
 * Combines cleared photography & sleeve artwork with editorial 35mm film imagery
 * reflecting her Biel/Bienne roots, Mouthwatering Records vinyl pressings, and Swiss club stages.
 */
export const ARTIST_MEDIA = {
  /** Official homepage wide key portrait © Andrin Fretz (yellow puff-sleeve top against blue sky) */
  officialHeroFretz: '/assets/aistudio/DANA__Andrin_Fretz_HintergrundbildStart_43e394b5.jpg',
  /** Tight vertical editorial hero portrait crop of DANA © Andrin Fretz */
  heroPortrait: '/assets/dana-hero-portrait.jpg',
  /** Official "Undefined" / Future Daughters framed collector sleeve artwork */
  undefinedSleeveArt: '/assets/aistudio/OIP__2__74b98aab.webp',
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
    id: 'photo-hero-andrin-fretz',
    url: ARTIST_MEDIA.officialHeroFretz,
    title: 'Official Key Visual — Like A Girl Era',
    caption:
      'Official DANA portrait leading into the Spring 2027 album «Like A Girl» and Mühle Hunziken Plattentaufe.',
    credit: '© Andrin Fretz',
    city: 'Switzerland',
    year: '2026',
    ratio: '3:2 Wide Key Visual',
    featured: true,
  },
  {
    id: 'photo-undefined-sleeve',
    url: ARTIST_MEDIA.undefinedSleeveArt,
    title: 'Undefined / Future Daughters Sleeve Edition',
    caption:
      'Original physical sleeve presentation for "Undefined" from DANA’s SRF 3 Best Talent debut album era.',
    credit: 'Mouthwatering Records / officialdanamusic.online',
    city: 'Bern / Biel',
    year: '2022',
    ratio: '16:10 Collector Sleeve',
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
      'Over 200 concerts across Switzerland and Europe—captured under warm amber stage lights with acoustic guitar.',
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
      'Unscripted piano & guitar songwriting moments from DANA’s late-night bedroom demo sessions.',
    credit: 'Official Artist Archive',
    city: 'Biel/Bienne, CH',
    year: '2026',
    ratio: '4:3 Candid',
    featured: false,
  },
  {
    id: 'photo-future-daughters-press',
    url: ARTIST_MEDIA.futureDaughtersPress,
    title: 'Studio Window Press Portrait',
    caption:
      'Cleared vertical press photograph for European festival billing, radio features, and EPK kits.',
    credit: 'Official Press Vault',
    city: 'Zurich, ZH',
    year: '2025',
    ratio: '3:4 Press Portrait',
    featured: false,
  },
  {
    id: 'photo-hero-biel',
    url: ARTIST_MEDIA.heroEditorial,
    title: 'Biel/Bienne Acoustic Window Light',
    caption:
      '35mm editorial session in DANA’s hometown of Biel/Bienne ahead of the 2026 single run.',
    credit: 'Mouthwatering Records Press Archive',
    city: 'Biel/Bienne, BE',
    year: '2026',
    ratio: '16:9 Editorial',
    featured: false,
  },
] as const;

const FALLBACK_CYCLE = [
  ARTIST_MEDIA.officialHeroFretz,
  ARTIST_MEDIA.tearyEyedVinyl,
  ARTIST_MEDIA.undefinedSleeveArt,
  ARTIST_MEDIA.liveStageSwiss,
  ARTIST_MEDIA.bedroomDemo,
  ARTIST_MEDIA.futureDaughtersPress,
];

const LEGACY_BLOCKED_MARKERS = [
  'unsplash.com',
  'picsum.photos',
  'placeholder.com',
  'anthony_beastmode',
  'ANTHONY_BEASTMODE',
  'abm_header',
  'f82c6d2d',
  'f36b01c1',
  '2a97166b',
  '57cf2ab2',
  '0af1d513',
];

/**
 * Resolves an image URL safely. Replaces empty, external stock, or legacy placeholder paths
 * with DANA's verified assets while preserving authentic /assets/aistudio/ DANA uploads.
 */
export function resolveArtistImage(url?: string | null, fallbackIndex = 0): string {
  if (!url || LEGACY_BLOCKED_MARKERS.some((marker) => url.includes(marker))) {
    return FALLBACK_CYCLE[Math.abs(fallbackIndex) % FALLBACK_CYCLE.length];
  }
  return url;
}
