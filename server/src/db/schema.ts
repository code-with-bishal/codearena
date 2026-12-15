import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  doublePrecision,
  timestamp,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import type {
  AuthProvider,
  Difficulty,
  ExternalPlatform,
  HiddenTest,
  Language,
  MatchMode,
  MatchStatus,
  RequestedDifficulty,
  SampleTest,
  StarterCodeMap,
  SubmissionMode,
  UserRole,
  Verdict,
} from '../../../shared/types.js';

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 60 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    passwordHash: text('password_hash'),
    googleId: varchar('google_id', { length: 255 }),
    avatar: text('avatar').notNull().default(''),
    authProvider: varchar('auth_provider', { length: 20 }).$type<AuthProvider>().notNull().default('local'),
    codeforcesHandle: varchar('codeforces_handle', { length: 100 }).notNull().default(''),
    role: varchar('role', { length: 20 }).$type<UserRole>().notNull().default('user'),
    rating: integer('rating').notNull().default(1200),
    wins: integer('wins').notNull().default(0),
    losses: integer('losses').notNull().default(0),
    draws: integer('draws').notNull().default(0),
    lastActiveAt: timestamp('last_active_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('users_email_idx').on(table.email),
    uniqueIndex('users_google_id_idx').on(table.googleId),
    index('users_rating_idx').on(table.rating),
    index('users_last_active_idx').on(table.lastActiveAt),
  ]
);

export const problems = pgTable(
  'problems',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    title: varchar('title', { length: 200 }).notNull(),
    slug: varchar('slug', { length: 200 }).notNull(),
    statement: text('statement').notNull(),
    constraints: text('constraints').notNull().default(''),
    difficulty: varchar('difficulty', { length: 20 }).$type<Difficulty>().notNull(),
    tags: text('tags').array().notNull().default([]),
    timeLimitSec: integer('time_limit_sec').notNull().default(2),
    memoryLimitKb: integer('memory_limit_kb').notNull().default(256000),
    starterCode: jsonb('starter_code')
      .$type<StarterCodeMap>()
      .notNull()
      .default({ cpp: '', java: '', python: '', javascript: '' }),
    sampleTests: jsonb('sample_tests').$type<SampleTest[]>().notNull().default([]),
    hiddenTests: jsonb('hidden_tests').$type<HiddenTest[]>().notNull().default([]),
    isActive: boolean('is_active').notNull().default(true),
    sourceTrack: varchar('source_track', { length: 120 }).notNull().default('CodeArena Track'),
    acceptanceRate: doublePrecision('acceptance_rate').notNull().default(52.0),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('problems_title_idx').on(table.title),
    uniqueIndex('problems_slug_idx').on(table.slug),
    index('problems_difficulty_idx').on(table.difficulty),
  ]
);

export const userSolvedProblems = pgTable(
  'user_solved_problems',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    problemId: uuid('problem_id')
      .notNull()
      .references(() => problems.id, { onDelete: 'cascade' }),
    solvedAt: timestamp('solved_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.problemId] })]
);

export const externalProblems = pgTable(
  'external_problems',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    externalId: varchar('external_id', { length: 160 }).notNull(),
    platform: varchar('platform', { length: 40 }).$type<ExternalPlatform>().notNull(),
    code: varchar('code', { length: 80 }).notNull(),
    title: varchar('title', { length: 300 }).notNull(),
    difficulty: varchar('difficulty', { length: 20 }).$type<Difficulty>().notNull(),
    rating: integer('rating'),
    tags: text('tags').array().notNull().default([]),
    url: text('url').notNull(),
    solvedCount: integer('solved_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('external_problems_external_id_idx').on(table.externalId),
    index('external_problems_platform_diff_idx').on(table.platform, table.difficulty),
    index('external_problems_rating_idx').on(table.rating),
  ]
);

export const matches = pgTable(
  'matches',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    roomCode: varchar('room_code', { length: 6 }).notNull(),
    mode: varchar('mode', { length: 20 }).$type<MatchMode>().notNull().default('private'),
    requestedDifficulty: varchar('requested_difficulty', { length: 20 })
      .$type<RequestedDifficulty>()
      .notNull()
      .default('Any'),
    problemId: uuid('problem_id').references(() => problems.id, { onDelete: 'set null' }),
    externalProblemId: uuid('external_problem_id').references(() => externalProblems.id, {
      onDelete: 'set null',
    }),
    status: varchar('status', { length: 20 }).$type<MatchStatus>().notNull().default('waiting'),
    durationSec: integer('duration_sec').notNull().default(900),
    autoDuration: boolean('auto_duration').notNull().default(true),
    startTime: timestamp('start_time', { withTimezone: true }),
    endTime: timestamp('end_time', { withTimezone: true }),
    winnerId: uuid('winner_id').references(() => users.id, { onDelete: 'set null' }),
    isDraw: boolean('is_draw').notNull().default(false),
    endReason: varchar('end_reason', { length: 80 }).notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('matches_room_code_idx').on(table.roomCode),
    index('matches_status_idx').on(table.status),
  ]
);

export const matchPlayers = pgTable(
  'match_players',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    matchId: uuid('match_id')
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    slot: integer('slot').notNull().default(0),
    ready: boolean('ready').notNull().default(false),
    connected: boolean('connected').notNull().default(true),
    bestTestsPassed: integer('best_tests_passed').notNull().default(0),
    totalTests: integer('total_tests').notNull().default(0),
    lastVerdict: varchar('last_verdict', { length: 40 }).notNull().default('Idle'),
    codeforcesHandle: varchar('codeforces_handle', { length: 100 }).notNull().default(''),
    tabSwitches: integer('tab_switches').notNull().default(0),
    ratingBefore: integer('rating_before'),
    ratingAfter: integer('rating_after'),
    ratingDelta: integer('rating_delta'),
  },
  (table) => [
    uniqueIndex('match_players_match_user_idx').on(table.matchId, table.userId),
    index('match_players_user_idx').on(table.userId),
  ]
);

export const submissions = pgTable(
  'submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    matchId: uuid('match_id').references(() => matches.id, { onDelete: 'cascade' }),
    isPractice: boolean('is_practice').notNull().default(false),
    problemId: uuid('problem_id')
      .notNull()
      .references(() => problems.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    language: varchar('language', { length: 20 }).$type<Language>().notNull(),
    mode: varchar('mode', { length: 20 }).$type<SubmissionMode>().notNull(),
    verdict: varchar('verdict', { length: 40 }).$type<Verdict>().notNull().default('Pending'),
    testsPassed: integer('tests_passed').notNull().default(0),
    totalTests: integer('total_tests').notNull().default(0),
    runtimeMs: integer('runtime_ms').notNull().default(0),
    memoryKb: integer('memory_kb').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('submissions_user_idx').on(table.userId),
    index('submissions_match_idx').on(table.matchId),
    index('submissions_problem_idx').on(table.problemId),
  ]
);

export const visitors = pgTable(
  'visitors',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    visitorId: varchar('visitor_id', { length: 64 }).notNull(),
    firstSeenAt: timestamp('first_seen_at', { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    visitCount: integer('visit_count').notNull().default(1),
  },
  (table) => [
    uniqueIndex('visitors_visitor_id_idx').on(table.visitorId),
    index('visitors_last_seen_idx').on(table.lastSeenAt),
  ]
);

export const siteMetrics = pgTable(
  'site_metrics',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    key: varchar('key', { length: 64 }).notNull().default('global'),
    totalVisits: integer('total_visits').notNull().default(0),
  },
  (table) => [uniqueIndex('site_metrics_key_idx').on(table.key)]
);
