import axios from 'axios';
import { getDb, schema } from '../db/index.js';
import { CURATED_EXTERNAL_PROBLEMS } from '../seeds/curatedExternalCatalog.js';
import type { Difficulty, ExternalPlatform } from '../../../shared/types.js';

const CF_TAG_MAP: Record<string, string> = {
  dp: 'DP',
  graphs: 'Graphs',
  'dfs and similar': 'Graphs',
  'shortest paths': 'Graphs',
  dsu: 'Graphs',
  trees: 'Trees',
  'binary search': 'Binary Search',
  greedy: 'Greedy',
  strings: 'Strings',
  'two pointers': 'Two Pointers',
  math: 'Math',
  'number theory': 'Math',
  combinatorics: 'Math',
  'data structures': 'Data Structures',
  bitmasks: 'Bit Manipulation',
  sortings: 'Arrays',
  implementation: 'Arrays',
  'brute force': 'Arrays',
};

export interface ExternalProblemSeedItem {
  externalId: string;
  platform: ExternalPlatform;
  code: string;
  title: string;
  difficulty: Difficulty;
  rating: number | null;
  tags: string[];
  url: string;
  solvedCount: number;
}

function normalizeCfTags(rawTags: string[] = []): string[] {
  const mapped = new Set<string>();
  for (const tag of rawTags) {
    const key = String(tag).toLowerCase();
    if (CF_TAG_MAP[key]) {
      mapped.add(CF_TAG_MAP[key]);
    } else if (tag) {
      mapped.add(
        String(tag)
          .split(' ')
          .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
          .join(' ')
      );
    }
  }
  const result = Array.from(mapped);
  return result.length > 0 ? result.slice(0, 4) : ['Algorithms'];
}

function mapCfDifficulty(rating: number): Difficulty {
  if (!Number.isFinite(rating) || rating <= 1100) return 'Easy';
  if (rating <= 1700) return 'Medium';
  return 'Hard';
}

export async function fetchCodeforcesProblems({
  limit = 20000,
  timeoutMs = 20000,
}: {
  limit?: number;
  timeoutMs?: number;
} = {}): Promise<ExternalProblemSeedItem[]> {
  const { data } = await axios.get<{
    status?: string;
    result?: {
      problems?: Array<{
        contestId?: number;
        index?: string;
        name?: string;
        rating?: number;
        tags?: string[];
      }>;
      problemStatistics?: Array<{
        contestId?: number;
        index?: string;
        solvedCount?: number;
      }>;
    };
  }>('https://codeforces.com/api/problemset.problems', {
    timeout: timeoutMs,
  });

  if (data?.status !== 'OK' || !Array.isArray(data?.result?.problems)) {
    throw new Error('Unexpected response from Codeforces public API');
  }

  const statsMap = new Map<string, number>();
  for (const stat of data.result.problemStatistics || []) {
    statsMap.set(`${stat.contestId}:${stat.index}`, stat.solvedCount || 0);
  }

  const docs: ExternalProblemSeedItem[] = [];
  for (const p of data.result.problems) {
    if (!p.contestId || !p.index || !p.name) continue;
    if (typeof p.rating !== 'number' || !Number.isFinite(p.rating)) continue;
    const code = `${p.contestId}${p.index}`;
    docs.push({
      externalId: `cf:${code}`,
      platform: 'Codeforces',
      code,
      title: p.name,
      difficulty: mapCfDifficulty(p.rating),
      rating: p.rating,
      tags: normalizeCfTags(p.tags),
      url: `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`,
      solvedCount: statsMap.get(`${p.contestId}:${p.index}`) || 0,
    });
    if (docs.length >= limit) break;
  }

  return docs;
}

export async function upsertExternalProblems(docs: ExternalProblemSeedItem[]): Promise<number> {
  if (!docs || docs.length === 0) return 0;
  const db = getDb();
  const BATCH_SIZE = 200;
  let processed = 0;

  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const slice = docs.slice(i, i + BATCH_SIZE);
    for (const item of slice) {
      await db
        .insert(schema.externalProblems)
        .values({
          externalId: item.externalId,
          platform: item.platform,
          code: item.code,
          title: item.title,
          difficulty: item.difficulty,
          rating: item.rating,
          tags: item.tags,
          url: item.url,
          solvedCount: item.solvedCount,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: schema.externalProblems.externalId,
          set: {
            platform: item.platform,
            code: item.code,
            title: item.title,
            difficulty: item.difficulty,
            rating: item.rating,
            tags: item.tags,
            url: item.url,
            solvedCount: item.solvedCount,
            updatedAt: new Date(),
          },
        });
    }
    processed += slice.length;
  }
  return processed;
}

export async function syncExternalCatalog({
  limit = 20000,
  includeCodeforces = true,
  silent = false,
}: {
  limit?: number;
  includeCodeforces?: boolean;
  silent?: boolean;
} = {}): Promise<{
  curatedCount: number;
  codeforcesCount: number;
  codeforcesError: string | null;
}> {
  const summary: {
    curatedCount: number;
    codeforcesCount: number;
    codeforcesError: string | null;
  } = {
    curatedCount: 0,
    codeforcesCount: 0,
    codeforcesError: null,
  };

  summary.curatedCount = await upsertExternalProblems(
    CURATED_EXTERNAL_PROBLEMS as ExternalProblemSeedItem[]
  );

  if (includeCodeforces) {
    try {
      const cfProblems = await fetchCodeforcesProblems({ limit });
      summary.codeforcesCount = await upsertExternalProblems(cfProblems);
    } catch (err) {
      summary.codeforcesError = err instanceof Error ? err.message : String(err);
      if (!silent) {
        console.warn('Codeforces catalog sync skipped:', summary.codeforcesError);
      }
    }
  }

  return summary;
}
