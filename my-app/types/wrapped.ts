export type PersonaMode = "boy" | "girl";

export interface RepoHighlight {
  name: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  commitsEstimate: number;
  url: string;
  trackNumber: string;
  vibeTag: string;
}

export interface LanguageStat {
  name: string;
  percentage: number;
  color: string;
}

export interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface ContributedRepoStat {
  fullName: string;
  name: string;
  commits2026: number;
  language: string;
  stars: number;
  url: string;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  displayName: string;
  avatarUrl: string;
  profileUrl: string;
  commits2026: number;
  isSelf: boolean;
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface WrappedProfile {
  username: string;
  displayName: string;
  avatarUrl: string;
  profileUrl: string;
  bio: string;
  hasCustomBio: boolean;
  personalStoryLine: string;
  readmeExcerpt: string | null;
  location: string;
  company: string | null;
  links: SocialLink[];
  memberSinceYear: number;
  followers: number;
  following: number;
  publicRepos: number;
  totalStars: number;
  pullRequestsCount: number;
  pullRequests2026Count: number;
  mergedPullRequestsCount: number;
  estimatedCommits: number;
  activeDaysCount: number;
  longestStreakDays: number;
  bestDaySummary: string;
  bestWeekSummary: string;
  weekdayPct: number;
  weekendPct: number;
  contributions2025: number | null;
  yoyGrowthPercent: number | null;
  externalPrsCount: number;
  ownPrsCount: number;
  externalReposContributedCount: number;
  peakHour: string;
  peakDay: string;
  mostContributedRepo: ContributedRepoStat | null;
  topContributedRepos: ContributedRepoStat[];
  followingLeaderboard: LeaderboardEntry[];
  archetypeTitle: string;
  archetypeSubtitle: string;
  archetypeQuote: string;
  topLanguages: LanguageStat[];
  topRepos: RepoHighlight[];
  monthlyActivity: number[]; // 12 months normalized 0..100
  monthlyCounts: number[];   // real monthly contribution totals
  contributionDays: ContributionDay[];
  detectedPersona: PersonaMode;
  isDemo: boolean;
}

export interface MediaSlot {
  id: string;
  label: string;
  chapter: string;
  imageUrl: string | null;
  audioUrl: string | null;
  audioTitle: string;
  audioArtist: string;
  caption: string;
}

export type PersonaMediaConfig = Record<PersonaMode, MediaSlot[]>;
