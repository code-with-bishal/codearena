export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type RequestedDifficulty = Difficulty | 'Any';
export type Language = 'cpp' | 'java' | 'python' | 'javascript';
export type SubmissionMode = 'run' | 'submit';
export type Verdict =
  | 'Pending'
  | 'Accepted'
  | 'Wrong Answer'
  | 'Time Limit Exceeded'
  | 'Runtime Error'
  | 'Compilation Error';

export type MatchStatus = 'waiting' | 'active' | 'completed' | 'cancelled';
export type MatchMode = 'private' | 'ranked';
export type UserRole = 'user' | 'admin';
export type AuthProvider = 'local' | 'google';
export type ExternalPlatform = 'Codeforces' | 'LeetCode' | 'HackerRank' | 'GeeksforGeeks';

export interface StarterCodeMap {
  cpp: string;
  java: string;
  python: string;
  javascript: string;
}

export interface SampleTest {
  input: string;
  expectedOutput: string;
  explanation?: string;
}

export interface HiddenTest {
  input: string;
  expectedOutput: string;
}

export interface UserPublic {
  id: string;
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  authProvider: AuthProvider;
  codeforcesHandle: string;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  solvedProblems: string[];
  createdAt?: string | Date;
}

export interface ProblemPublic {
  id: string;
  _id: string;
  title: string;
  slug: string;
  statement: string;
  constraints: string;
  difficulty: Difficulty;
  tags: string[];
  timeLimitSec: number;
  memoryLimitKb: number;
  starterCode: StarterCodeMap;
  sampleTests: SampleTest[];
  isActive: boolean;
  sourceTrack: string;
  acceptanceRate: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface ExternalProblemPublic {
  id: string;
  _id: string;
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

export interface MatchPlayerSummary {
  id: string;
  _id: string;
  name: string;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  codeforcesHandle: string;
}

export interface MatchPlayerPayload {
  userId: MatchPlayerSummary | string;
  ready: boolean;
  connected: boolean;
  bestTestsPassed: number;
  totalTests: number;
  lastVerdict: string;
  codeforcesHandle: string;
  tabSwitches: number;
  ratingBefore?: number | null;
  ratingAfter?: number | null;
  ratingDelta?: number | null;
}

export interface MatchPayload {
  id: string;
  _id: string;
  roomCode: string;
  mode: MatchMode;
  requestedDifficulty: RequestedDifficulty;
  players: MatchPlayerPayload[];
  problemId: ProblemPublic | string | null;
  externalProblemId: ExternalProblemPublic | string | null;
  status: MatchStatus;
  durationSec: number;
  autoDuration: boolean;
  startTime: string | Date | null;
  endTime: string | Date | null;
  winnerId: string | null;
  isDraw: boolean;
  endReason: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface PlayerSubmissionSnapshot {
  code: string;
  language: Language;
  verdict: Verdict;
  testsPassed: number;
  totalTests: number;
  runtimeMs: number;
}

export interface MatchStatePayload {
  match: MatchPayload;
  submissionsByPlayer: Record<string, PlayerSubmissionSnapshot | null> | null;
  serverNow: number;
}

export interface SubmissionUpdateEvent {
  userId: string;
  status?: 'running' | 'submitted';
  verdict: Verdict;
  testsPassed?: number;
  totalTests?: number;
  runtimeMs?: number;
  mode?: SubmissionMode;
  timestamp?: number;
}

export interface MatchStartEvent {
  roomCode: string;
  match: MatchPayload;
  problem: ProblemPublic | null;
  externalProblem: ExternalProblemPublic | null;
  startTime: string;
  endTime: string;
  serverNow: number;
}

export interface MatchEndEvent {
  roomCode: string;
  match: MatchPayload;
  submissionsByPlayer: Record<string, PlayerSubmissionSnapshot | null> | null;
  serverNow: number;
}

export interface Judge0TestResult {
  input: string;
  expectedOutput: string;
  stdout: string;
  stderr: string;
  verdict: Verdict;
  runtimeMs: number;
  memoryKb: number;
}

export interface Judge0ExecutionSummary {
  overallVerdict: Verdict;
  testsPassed: number;
  totalTests: number;
  runtimeMs: number;
  memoryKb: number;
  results: Judge0TestResult[];
}

export interface ServerToClientEvents {
  'matchmaking:found': (payload: { roomCode: string; matchId: string }) => void;
  'matchmaking:queued': (payload: { rating: number; joinedAt: number }) => void;
  'matchmaking:cancelled': (payload: { removed: boolean }) => void;
  'room:state': (payload: MatchStatePayload) => void;
  'match:start': (payload: MatchStartEvent) => void;
  'submission:update': (payload: SubmissionUpdateEvent) => void;
  'match:end': (payload: MatchEndEvent) => void;
  'opponent:status': (payload: { userId: string; status: string; timestamp: number }) => void;
  'rematch:invited': (payload: {
    previousRoomCode: string;
    newRoomCode: string;
    fromUser: { _id: string; name: string; rating: number };
  }) => void;
  'rematch:declined': (payload: { previousRoomCode: string; byName: string }) => void;
  'room:error': (payload: { message: string }) => void;
}

export interface ClientToServerEvents {
  'matchmaking:join': (
    payload?: Record<string, never>,
    cb?: (res: { ok?: boolean; joinedAt?: number; error?: string }) => void
  ) => void;
  'matchmaking:cancel': (
    payload?: Record<string, never>,
    cb?: (res: { ok?: boolean; removed?: boolean }) => void
  ) => void;
  'room:join': (
    payload: { roomCode: string },
    cb?: (res: ({ ok?: boolean; error?: string } & Partial<MatchStatePayload>)) => void
  ) => void;
  'player:ready': (
    payload: { roomCode: string; ready?: boolean },
    cb?: (res: { ok?: boolean; error?: string }) => void
  ) => void;
  'submission:running': (payload: { roomCode: string }) => void;
  'anticheat:tab_switch': (payload: { roomCode: string }) => void;
  'match:forfeit': (
    payload: { roomCode: string },
    cb?: (res: { ok?: boolean; error?: string }) => void
  ) => void;
  'rematch:invite': (
    payload: { previousRoomCode: string; newRoomCode: string },
    cb?: (res: { ok?: boolean; invited?: boolean; error?: string }) => void
  ) => void;
  'rematch:decline': (payload: { previousRoomCode: string; toUserId: string }) => void;
}
