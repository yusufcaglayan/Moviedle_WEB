/** TASARIM ÖRNEĞİ: metadata ve karşılaştırmalar temsili, bütün puanlar sentetik.
 * Gerçek katalog, repository, günlük manifest ve localStorage ile bağlantısı yoktur.
 * İki alternatif de yalnızca bu sabit örnekleri kullanır.
 */
export type SampleStatus = 'match' | 'partial' | 'miss';
export interface SampleFeature {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly status: SampleStatus;
  readonly direction?: 'up' | 'down';
}
export interface SampleGuess {
  readonly id: string;
  readonly number: string;
  readonly title: string;
  readonly subtitle: string;
  readonly features: readonly SampleFeature[];
}

export const sampleGuesses: readonly SampleGuess[] = [
  {
    id: 'sample-inception', number: '03', title: 'Inception', subtitle: 'Bir fikir, her şeyi değiştirebilir.',
    features: [
      { key: 'year', label: 'Yıl', value: '2010', status: 'miss', direction: 'up' },
      { key: 'imdb', label: 'IMDb', value: '8.2/10', status: 'miss', direction: 'up' },
      { key: 'letterboxd', label: 'Letterboxd', value: '4.1/5', status: 'miss', direction: 'up' },
      { key: 'runtime', label: 'Süre', value: '148 dk', status: 'miss', direction: 'up' },
      { key: 'genres', label: 'Tür', value: 'Bilim kurgu · Gerilim', status: 'partial' },
      { key: 'directors', label: 'Yönetmen', value: 'Christopher Nolan', status: 'match' },
      { key: 'countries', label: 'Ülke', value: 'ABD · Birleşik Krallık', status: 'match' },
      { key: 'studios', label: 'Stüdyo', value: 'Warner Bros. · Legendary', status: 'match' },
    ],
  },
  {
    id: 'sample-prestige', number: '02', title: 'The Prestige', subtitle: 'Gördüğün her şeye inanma.',
    features: [
      { key: 'year', label: 'Yıl', value: '2006', status: 'miss', direction: 'up' },
      { key: 'imdb', label: 'IMDb', value: '8.5/10', status: 'miss', direction: 'up' },
      { key: 'letterboxd', label: 'Letterboxd', value: '4.3/5', status: 'miss', direction: 'down' },
      { key: 'runtime', label: 'Süre', value: '130 dk', status: 'miss', direction: 'up' },
      { key: 'genres', label: 'Tür', value: 'Dram · Gizem', status: 'partial' },
      { key: 'directors', label: 'Yönetmen', value: 'Christopher Nolan', status: 'match' },
      { key: 'countries', label: 'Ülke', value: 'ABD · Birleşik Krallık', status: 'match' },
      { key: 'studios', label: 'Stüdyo', value: 'Touchstone · Warner Bros.', status: 'match' },
    ],
  },
  {
    id: 'sample-nice-guys', number: '01', title: 'The Nice Guys', subtitle: 'Her tahmin yeni bir ipucu.',
    features: [
      { key: 'year', label: 'Yıl', value: '2016', status: 'miss', direction: 'down' },
      { key: 'imdb', label: 'IMDb', value: '7.4/10', status: 'miss', direction: 'up' },
      { key: 'letterboxd', label: 'Letterboxd', value: '3.8/5', status: 'miss', direction: 'up' },
      { key: 'runtime', label: 'Süre', value: '116 dk', status: 'miss', direction: 'up' },
      { key: 'genres', label: 'Tür', value: 'Komedi · Suç', status: 'miss' },
      { key: 'directors', label: 'Yönetmen', value: 'Shane Black', status: 'miss' },
      { key: 'countries', label: 'Ülke', value: 'ABD', status: 'match' },
      { key: 'studios', label: 'Stüdyo', value: 'Silver Pictures · Waypoint', status: 'miss' },
    ],
  },
];
