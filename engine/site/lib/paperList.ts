import type { PaperListOptions } from '@/types/page';
import type { Publication, PublicationType } from '@/types/publication';
import { fold } from './letters.ts';

/** What visitors chose above the list. Empty texts mean everything. */
export interface PaperChoice {
  query: string;
  year: string;
  authorship: string;
  type: string;
  keyword: string;
}

export const everything: PaperChoice = { query: '', year: '', authorship: '', type: '', keyword: '' };

/** Names in the address, such as ?q=quantum&year=2025, by the filter that a list can offer. */
const IN_ADDRESS = {
  search: ['query', 'q'],
  year: ['year', 'year'],
  authorship: ['authorship', 'authorship'],
  type: ['type', 'type'],
  keywords: ['keyword', 'keyword'],
} as const;

/** What the address says about a list. Leaves out filters that the list does not have, because nobody could remove them. */
export function readChoice(search: string, filters: PaperFilter[]): PaperChoice {
  const values = new URLSearchParams(search);
  const choice = { ...everything, ...Object.fromEntries(filters.map((filter) => [IN_ADDRESS[filter][0], values.get(IN_ADDRESS[filter][1]) ?? ''])) };
  if (choice.authorship !== 'first' && choice.authorship !== 'other') choice.authorship = '';
  return choice;
}

export function addressWith(address: string, choice: PaperChoice): string {
  const url = new URL(address);
  for (const [field, name] of Object.values(IN_ADDRESS)) {
    if (choice[field]) url.searchParams.set(name, choice[field]);
    else url.searchParams.delete(name);
  }
  return url.href;
}

export type PaperFilter = NonNullable<PaperListOptions['filters']>[number];

const TYPE_ORDER: PublicationType[] = [
  'journal', 'conference', 'workshop', 'preprint', 'book', 'book-chapter', 'thesis', 'technical-report', 'patent', 'software', 'dataset', 'other',
];

export const venueOf = ({ journal, conference, institution, publisher, venueShort }: Publication, short = false): string =>
  (short && venueShort) || journal || conference || institution || publisher || '';

/** Venue and year. "KDD '23" and "2023 Conference on Learning" say the year already. */
export function venueAndYear(paper: Publication, short = false): string {
  const venue = venueOf(paper, short);
  const year = String(paper.year ?? '');
  return year && new RegExp(`\\b${year}\\b|['’]${year.slice(2)}$`).test(venue) ? venue : `${venue} ${year}`.trim();
}

const includesWords = (folded: string, query: string) => fold(query).split(/\s+/).every((word) => folded.includes(word));

/** Whether every word of the search is somewhere in the text. */
export const hasWords = (text: string, query: string): boolean => includesWords(fold(text), query);

/** Long abstracts take a while, and the search runs again with every letter that somebody types. */
const searchTexts = new WeakMap<Publication, string>();

/** What the list shows about a paper, and its abstract */
function searchTextOf(paper: Publication): string {
  const known = searchTexts.get(paper);
  if (known !== undefined) return known;

  const { title, authors, collaboration, journal, conference, institution, publisher, series, venueShort, keywords, badges, year, description, abstract } = paper;
  const text = fold([
    title, ...authors.map(({ name }) => name), collaboration, journal, conference, institution, publisher, series, venueShort, ...(keywords ?? []), ...(badges ?? []).map(({ label }) => label), year, description, abstract,
  ].join(' \n '));
  searchTexts.set(paper, text);
  return text;
}

/** The site owner's position in the byline. Unmatched names and editor lists stay in All only. */
export function authorshipOf(paper: Publication) {
  if (paper.areEditors) return;
  const index = paper.authors.findIndex((author) => author.isHighlighted);
  if (index < 0) return;
  return index === 0 ? 'first' : 'other';
}

export function filterPapers(papers: Publication[], { query, year, authorship, type, keyword }: PaperChoice): Publication[] {
  return papers.filter((paper) =>
    (!year || String(paper.year) === year) &&
    (!authorship || authorshipOf(paper) === authorship) &&
    (!type || paper.type === type) &&
    (!keyword || paper.keywords?.some((own) => fold(own) === fold(keyword))) &&
    (!query || includesWords(searchTextOf(paper), query)));
}

/** Takes the papers with the newest first, as loadPapers() gives them. */
export function orderPapers(papers: Publication[], order: PaperListOptions['order']): Publication[] {
  if (order === 'oldest') return papers.toReversed();
  if (order === 'file') return papers.toSorted((a, b) => a.position - b.position);
  return papers;
}

export interface PaperGroup {
  /** A year, a type, "undated", or "" for a list without groups */
  name: string;
  papers: Publication[];
}

/** Years come in the order of the papers. So do types if the .bib file sets the order, and otherwise journals are first. */
export function groupPapers(papers: Publication[], { group_by: by, order }: PaperListOptions): PaperGroup[] {
  if (by !== 'year' && by !== 'type') return [{ name: '', papers }];

  const groups = new Map<string, PaperGroup>();
  for (const paper of papers) {
    const name = by === 'type' ? paper.type : String(paper.year ?? 'undated');
    if (!groups.has(name)) groups.set(name, { name, papers: [] });
    groups.get(name)!.papers.push(paper);
  }
  const list = [...groups.values()];
  if (by === 'type' && order !== 'file') list.sort((a, b) => TYPE_ORDER.indexOf(a.name as PublicationType) - TYPE_ORDER.indexOf(b.name as PublicationType));
  return list;
}

/** Different values, the most frequent first. */
export function countValues(values: string[]): string[] {
  const count = new Map<string, number>();
  for (const value of values) count.set(value, (count.get(value) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1]).map(([value]) => value);
}
