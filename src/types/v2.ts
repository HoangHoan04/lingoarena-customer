/** Kiểu dữ liệu API 2.0. Nguồn: lingoarena-api/docs/api-2.0.md, phần A. */

export type Lang = "vi" | "en" | "zh-Hans";
export type Page<T> = { data: T[]; total: number };

export type AppConfig = {
  flags: Record<"learning_path" | "fsrs" | "league" | "course_zh" | "billing" | "ads", boolean>;
  registrationOpen: boolean;
  maintenance: { enabled: boolean; message?: string };
  banner: { enabled: boolean; text?: string; href?: string };
  learning: { minDayXp: number; maxFreezes: number; maxReviewPerDay: number };
  voice: { assessment: "azure" | "transcript" | "none"; recordingRetentionDays: number | null };
  ai: { available: boolean };
  billing: { bankConfigured: boolean };
  push: { publicKey: string | null };
};

export type DataSource = { source: string; license: string; url?: string; usedFor: string[]; count: number };

/* ---------- Khóa học ---------- */
export type Course = {
  id: string;
  slug: string;
  title: string;
  description?: string;
  fromLang: "vi";
  toLang: "en" | "zh-Hans";
  levelFramework: "CEFR" | "HSK";
  levels: string[];
  unitCount: number;
  isAvailable: boolean;
};
export type LearnGoal = "DAILY" | "WORK" | "EXAM" | "TRAVEL";
export type MyCourse = {
  course: Course;
  isActive: boolean;
  goal?: LearnGoal;
  examCode?: string;
  placementLevel?: string;
  currentLessonId?: string;
  currentUnit?: { id: string; order: number; title: string; sectionLevel: string };
  unitCount: number;
  completedUnits: number;
  todayXp: number;
  lastStudiedAt?: string;
};
export type LessonType =
  | "NEW"
  | "PRACTICE"
  | "LISTENING"
  | "STORY"
  | "SPEAKING"
  | "WRITING_HANZI"
  | "TONE"
  | "TEST";
export type PathLesson = {
  id: string;
  order: number;
  title: string;
  type: LessonType;
  status: "LOCKED" | "CURRENT" | "COMPLETED";
  exerciseCount: number;
  estimatedMinutes: number;
  xpReward: number;
  bestAccuracy?: number;
  timesCompleted: number;
};
export type UnitStatus = "LOCKED" | "ACTIVE" | "COMPLETED";
export type PathUnit = {
  id: string;
  order: number;
  title: string;
  canDo?: string;
  hasTips: boolean;
  status: UnitStatus;
  lessons: PathLesson[];
};
export type PathSection = {
  id: string;
  order: number;
  levelCode: string;
  title: string;
  description?: string;
  unitCount: number;
  completedUnits: number;
  status: UnitStatus;
  units: PathUnit[];
};
export type LearnPath = {
  course: Course;
  version: string;
  isCompleted: boolean;
  resumeSession?: { id: string; lessonId: string; remaining: number };
  sections: PathSection[];
};
export type UnitDetail = PathUnit & {
  lastTest?: { accuracy: number; passed: boolean; at: string };
  test: { questionCount: number; passPercent: number; xp: number; gems: number };
};
export type TipBlock =
  | { type: "text"; title?: string; body: string }
  | { type: "table"; title?: string; headers: string[]; rows: string[][] }
  | { type: "mistake"; wrong: string; right: string; note?: string }
  | { type: "example"; text: string; reading?: string; translation: string }
  | { type: "hanviet"; body: string };
export type Tips = {
  unitId: string;
  title: string;
  blocks: TipBlock[];
  words: { itemId: string; text: string; reading?: string; meaningVi: string; hanViet?: string; audioUrl?: string }[];
};
export type PinyinTable = {
  tones: { tone: number; mark?: string; example: string; char: string; title: string; description: string }[];
  initials: { pinyin: string; example: string; char: string; tip?: string }[];
  finals: { pinyin: string; example: string; char: string; tip?: string }[];
  sandhi: { title: string; rule: string; examples: { text: string; pinyin: string }[] }[];
  syllables: { base: string; tones: string[] }[];
};

/* ---------- Động lực ---------- */
export type Quest = {
  id: string;
  questId: string;
  kind: "DAILY" | "MONTHLY" | "PAIR";
  title: string;
  metric: string;
  progress: number;
  target: number;
  rewardGems: number;
  status: "ACTIVE" | "COMPLETED" | "CLAIMED" | "INVITED";
  endsAt: string;
  justCompleted?: boolean;
  partner?: { userId: string; name: string; avatarUrl?: string; progress: number };
};
export type Badge = {
  id: string;
  code: string;
  title: string;
  description?: string;
  category?: string;
  iconUrl?: string;
  earnedAt?: string;
  progress: number;
  target: number;
};
export type Person = { userId: string; username?: string; name: string; avatarUrl?: string };
export type PlanCode = "FREE" | "PLUS" | "PRO";

export type LearnHome = {
  course: MyCourse | null;
  streak: { current: number; longest: number; studiedToday: boolean; freezes: number };
  gems: number;
  dailyGoal: { xp: number; target: number; met: boolean };
  due: { count: number; minutes: number };
  quests: Quest[];
  league: { joined: boolean; tier: number; tierName: string; rank?: number; size?: number; xp: number } | null;
  plan: PlanCode;
  unreadNotifications: number;
  notices: { leagueResult: boolean; streakLost: { previous: number } | null };
};

/* ---------- Phiên học ---------- */
export type ExText = {
  text: string;
  lang: Lang;
  reading?: string;
  translation?: string;
  audioUrl?: string;
  ttsText?: string;
  imageUrl?: string;
};
export type ExOption = {
  key: string;
  text?: string;
  reading?: string;
  imageUrl?: string;
  icon?: string;
  audioUrl?: string;
  ttsText?: string;
  reaction?: string;
};
type Base = { prompt: ExText; hint?: string; explanation?: string; glosses?: Record<string, string> };
type Choice = Base & { options: ExOption[]; correctKey: string };
type Tile = { key: string; text: string; reading?: string };
export type ExPayload = {
  E01: Choice;
  E02: Choice;
  E03: Base & { tiles: Tile[]; acceptedAnswers: string[]; joiner: " " | "" };
  E04: Base & { tiles: Tile[]; acceptedAnswers: string[]; joiner: " " | "" };
  E05: Base & { targetLang: Lang; acceptedAnswers: string[]; aiFallback: boolean };
  E06: Choice;
  E07: Base & { acceptedAnswers: string[]; allowTypo: boolean };
  E08: Base & {
    mode: "choice" | "type";
    options?: ExOption[];
    correctKey?: string;
    acceptedAnswers?: string[];
  };
  E09: Base & { pairs: { key: string; left: string; right: string; leftReading?: string }[]; timeLimitSec: number };
  E10: Base & { passScore: number };
  E11: Base & { sampleAnswers: string[]; maxSeconds: number };
  E12: Choice & { dialogue: (ExText & { speaker: string })[] };
  E13: Base & {
    title: string;
    lines: (ExText & { speaker: string })[];
    questions: {
      afterLine: number;
      question: string;
      options: ExOption[];
      correctKey: string;
      explanation?: string;
    }[];
  };
  E14: Choice;
  E15: Choice;
  E16: Base & { char: string; pinyin: string; meaningVi: string; hanViet?: string; guide: "outline" | "box" | "memory" };
  E17: Base & {
    target: string;
    given: { text: string; position: "left" | "right" | "top" | "bottom" }[];
    tiles: Tile[];
    acceptedAnswers: string[];
    joiner: "";
  };
  E18: Choice;
  E19: Choice & { mode: "stress" | "ipa"; syllables?: string[] };
  E20: Base & { points: string[]; minWords: number; maxWords: number };
};
export type ExType = keyof ExPayload;
export type Exercise = {
  [K in ExType]: { id: string; type: K; itemIds: string[]; difficulty: number; payload: ExPayload[K] };
}[ExType];
export type ExerciseOf<K extends ExType> = Extract<Exercise, { type: K }>;

export type Answer =
  | { key: string }
  | { tiles: string[] }
  | { text: string }
  | { mistakes: number; timedOut: boolean }
  | { keys: string[] }
  | { completed: boolean; mistakes: number }
  | { gradeId: string }
  | { skipped: true };

export type AnswerEvent = {
  clientId: string;
  exerciseId: string;
  answer: Answer;
  correct: boolean;
  durationMs: number;
  hintUsed?: boolean;
  attempt?: number;
  at?: string;
};
export type SessionType = "LESSON" | "UNIT_TEST" | "JUMP" | "REVIEW" | "ITEMS";
export type Session = {
  id: string;
  type: SessionType;
  courseId?: string;
  lessonId?: string;
  unitId?: string;
  title: string;
  passPercent?: number;
  exercises: Exercise[];
  startedAt: string;
  expiresAt: string;
  answeredIds: string[];
};
export type StartSession = (
  | { type: "LESSON"; lessonId: string }
  | { type: "UNIT_TEST" | "JUMP"; unitId: string }
  | { type: "REVIEW"; limit?: number }
  | { type: "ITEMS"; itemIds: string[] }
) & { hideListening?: boolean; hideSpeaking?: boolean };

export type SessionResult = {
  sessionId: string;
  type: SessionType;
  xp: number;
  bonusXp: number;
  accuracy: number;
  durationMs: number;
  correctCount: number;
  total: number;
  passed?: boolean;
  unlockedUnitId?: string;
  unitCompleted?: boolean;
  remainingLessonsInUnit?: number;
  newItems: { itemId: string; text: string; reading?: string; meaningVi: string }[];
  mistakes: { exerciseId: string; itemIds: string[] }[];
  dailyGoal: { xp: number; target: number; met: boolean; justMet: boolean };
  streak: {
    current: number;
    increased: boolean;
    freezes: number;
    week: { date: string; studied: boolean; frozen: boolean }[];
  };
  quests: Quest[];
  badges: Badge[];
  gems: { earned: number; balance: number };
  league?: { rank: number; xp: number };
};
export type RecapRow = {
  exerciseId: string;
  type: ExType;
  question: string;
  translation?: string;
  correctAnswer: string;
  yourAnswer?: string;
  correct: boolean;
  score?: number;
  audioUrl?: string;
  ttsText?: string;
  lang: Lang;
};
export type PronWord = {
  word: string;
  score?: number;
  status: "GOOD" | "CLOSE" | "BAD";
  tone?: { expected: number; heard?: number; score?: number };
  phonemes?: { symbol: string; score: number }[];
  tip?: string;
};
export type PronResult = {
  id?: string;
  remaining?: number | null;
  available: boolean;
  method: "azure" | "transcript" | "none";
  heard: boolean;
  score?: number;
  fluency?: number;
  passed?: boolean;
  transcript?: string;
  words?: PronWord[];
};
export type GradeResult = {
  gradeId: string;
  correct: boolean;
  score?: number;
  feedback?: string;
  corrections?: { wrong: string; right: string; note: string }[];
  pronunciation?: PronResult;
  method: "match" | "ai" | "azure" | "transcript";
  available: boolean;
};
export type Explanation = {
  explanation: string;
  examples?: { text: string; translation: string }[];
  followUps: string[];
  cached: boolean;
  remaining: number | null;
  source: "ai" | "editor";
};
export type ReportReason = "SHOULD_BE_CORRECT" | "UNNATURAL" | "AUDIO" | "OTHER";

/* ---------- Xếp lớp ---------- */
export type PlacementResult = {
  levelCode: string;
  unit: { id: string; order: number; title: string };
  sectionTitle: string;
  answered: number;
  correct: number;
  skippedUnits: number;
  strengths: string[];
  weaknesses: string[];
};
export type PlacementInfo = {
  available: boolean;
  minutes: number;
  lastResult?: PlacementResult;
  retryAt?: string;
};
export type PlacementStep =
  | { done: false; exercise: Exercise; confidence: number }
  | { done: true; result: PlacementResult };

/* ---------- Ôn tập ---------- */
export type ItemKind = "word" | "char" | "grammar" | "sentence" | "sound";
export type Item = {
  id: string;
  language: Lang;
  kind: ItemKind;
  text: string;
  reading?: string;
  meaningVi: string;
  meaningEn?: string;
  level?: string;
  hanViet?: string;
  audioUrl?: string;
  examples?: { text: string; reading?: string; translation: string }[];
  partOfSpeech?: string;
};
export type Rating = "AGAIN" | "HARD" | "GOOD" | "EASY";
export type ReviewCard = {
  cardId: string;
  cardType: "RECOGNITION" | "RECALL" | "LISTENING" | "WRITING";
  mode: "flip" | "type";
  item: Item;
  cloze?: { text: string; answer: string };
  intervals: Record<Rating, string>;
};
export type ReviewSummary = {
  due: number;
  minutes: number;
  byKind: Record<ItemKind, number>;
  attention: { item: Item; reason: "WRONG" | "LAPSED"; wrongCount: number; days: number }[];
  forecast: { date: string; count: number }[];
  memory: { total: number; strong: number; learning: number; fresh: number; retention30d: number | null };
  notebookCount: number;
  nextDueAt?: string;
  dueTomorrow: number;
};
export type KnowledgeState = "due" | "weak" | "strong";
export type KnowledgeRow = { item: Item; memory: number; due?: string; state: KnowledgeState };
export type KnowledgePage = Page<KnowledgeRow> & { counts?: Record<"all" | ItemKind, number> };
export type ReviewFinish = {
  xp: number;
  dueTomorrow: number;
  streak: SessionResult["streak"];
  quests: Quest[];
  dailyGoal: SessionResult["dailyGoal"];
};

/* ---------- Từ điển ---------- */
export type Hanzi = {
  char: string;
  pinyin: string;
  meaningVi: string;
  hanViet?: string;
  strokeCount?: number;
  radical?: string;
  components: string[];
  decomposition?: string;
  level?: string;
};
export type DictHit = {
  source: "vocabulary" | "item";
  id: string;
  language: Lang;
  text: string;
  reading?: string;
  meaningVi: string;
  level?: string;
};
export type SearchHit = { id: string; title: string; subtitle?: string; href: string };
export type SearchGroups = Record<
  "units" | "lessons" | "decks" | "grammar" | "stories" | "exams" | "words" | "pages",
  SearchHit[]
>;

/* ---------- Giải đấu, chuỗi ngày, cửa hàng ---------- */
export type LeagueMember = Person & { rank: number; xp: number; isMe: boolean; zone: "UP" | "STAY" | "DOWN" };
export type League = {
  enabled: boolean;
  joined: boolean;
  tier: number;
  tierName: string;
  nextTierName?: string;
  weekStart: string;
  endsAt: string;
  promoteCount: number;
  demoteCount: number;
  rewards: number[];
  me?: { rank: number; xp: number };
  members: LeagueMember[];
  lastWeek?: { rank: number; tier: number; result: "UP" | "STAY" | "DOWN" };
};
export type LeagueResult = {
  weekStart: string;
  result: "UP" | "STAY" | "DOWN";
  rank: number;
  size: number;
  xp: number;
  fromTier: number;
  toTier: number;
  toTierName: string;
  gems: number;
};
export type QuestBoard = {
  daily: Quest[];
  monthly: Quest | null;
  pair: Quest | null;
  pairInvites: (Quest & { from: Person })[];
};
export type StreakInfo = {
  current: number;
  longest: number;
  freezes: number;
  maxFreezes: number;
  days: { date: string; studied: boolean; frozen: boolean; xp: number }[];
  nextMilestone?: { days: number; gems: number };
  freezePrice: number;
  lost?: { previous: number };
};
export type ShopItem = {
  code: "STREAK_FREEZE" | "XP_BOOST" | "AVATAR_FRAME" | "APP_ICON";
  title: string;
  description: string;
  price: number;
  owned: number | boolean;
  max?: number;
  canBuy: boolean;
  missingGems: number;
  variants?: string[];
};
export type Shop = {
  gems: number;
  items: ShopItem[];
  boostUntil?: string;
  equipped: { avatarFrame?: string; appIcon?: string };
  earn: { title: string; detail: string }[];
};

/* ---------- Bạn bè ---------- */
export type FriendRow = Person & { weeklyXp: number; streak: number; rank: number; isMe?: boolean };
export type FriendRequest = { id: string; person: Person; learning?: string; createdAt: string };
export type FriendActivity = {
  id: string;
  person: Person;
  type: "UNIT_COMPLETED" | "STREAK" | "BADGE" | "LEAGUE_UP";
  data: Record<string, unknown>;
  at: string;
  cheered: boolean;
};
export type FriendProfile = {
  person: Person;
  joinedAt: string;
  isFriend: boolean;
  streak?: number;
  weeklyXp?: number;
  tier?: number;
  tierName?: string;
  courses?: MyCourse[];
  compare?: { weeklyXp: [number, number]; wordsLearned: [number, number]; arenaWins: [number, number] };
};

/* ---------- Truyện, phát âm, viết ---------- */
export type StoryRow = {
  id: string;
  title: string;
  titleVi?: string;
  language: Lang;
  level: string;
  icon?: string;
  coverUrl?: string;
  knownPercent: number | null;
  minutes: number;
  completed: boolean;
};
export type Story = StoryRow & {
  /** Ghi công tác giả, bắt buộc với truyện theo giấy phép CC. */
  credit?: string;
  license?: string;
  sourceUrl?: string;
  pages: { imageUrl?: string; sentences: ExText[] }[];
  questions: {
    question: string;
    options: ExOption[];
    correctKey: string;
    explanation?: string;
    kind: "COMPREHENSION" | "WORD";
  }[];
  newWords: Item[];
};
export type PronOverview = {
  sounds: { sound: string; examples: string[]; commonMistake?: string; score: number | null; count: number }[];
  todayCount: number;
  dailyLimit: number | null;
  assessment: "azure" | "transcript" | "none";
};
export type IpaSound = { symbol: string; type: "vowel" | "consonant"; example: string; tip?: string };
export type WritingSubmission = {
  id: string;
  status: "PENDING" | "GRADING" | "GRADED" | "FAILED";
  language: Lang;
  promptTitle: string;
  promptText: string;
  examCode?: string;
  content: string;
  wordCount: number;
  createdAt: string;
  result?: {
    overall: number;
    scaleMax: number;
    criteria: { code: string; name: string; score: number; comment?: string }[];
    highlights: { text: string; type: "FIX" | "GOOD"; suggestion?: string; note: string }[];
    priorities: { title: string; note: string }[];
    summary: string;
  };
  disputed: boolean;
};

/* ---------- Cài đặt, hồ sơ ---------- */
export type PinyinMode = "ALWAYS" | "NEW_ONLY" | "OFF";
export type Settings = {
  learning: {
    dailyGoalXp: number;
    soundEffects: boolean;
    autoPlayAudio: boolean;
    listeningEnabled: boolean;
    speakingEnabled: boolean;
    haptics: boolean;
    pinyinMode: PinyinMode;
    script: "SIMPLIFIED" | "TRADITIONAL";
    accent: "US" | "UK";
  };
  listening: ListeningSettings;
  display: {
    theme: "SYSTEM" | "LIGHT" | "DARK";
    fontSize: "S" | "M" | "L";
    uiLanguage: "vi" | "en";
    reduceMotion: boolean;
  };
  reminder: { enabled: boolean; time: string; channels: { push: boolean; email: boolean } };
  privacy: {
    showInLeague: boolean;
    discoverable: boolean;
    shareActivity: boolean;
    publicLeaderboard: boolean;
    voiceConsent: boolean;
    keepRecordings: boolean;
    allowVoiceImprovement: boolean;
    voiceConsentAt?: string;
  };
};
export type SettingsPatch = { [K in keyof Settings]?: Partial<Settings[K]> };
export type SkillCode = "VOCABULARY" | "GRAMMAR" | "LISTENING" | "SPEAKING" | "READING" | "WRITING";
export type MeStats = {
  person: Person;
  friendCode: string;
  joinedAt: string;
  plan: PlanCode;
  streak: number;
  longestStreak: number;
  totalXp: number;
  level: number;
  strongItems: number;
  wordsLearned: number;
  examsTaken: number;
  activeDays26w: number;
  heatmap: { date: string; xp: number; minutes: number }[];
  courses: MyCourse[];
  skills: { code: SkillCode; score: number | null }[];
  badges: Badge[];
  friends: Person[];
  friendCount: number;
  notebookCount: number;
  organizations: { id: string; name: string }[];
};
export type Recording = { id: string; createdAt: string; text?: string; durationMs?: number; audioUrl?: string };

/* ---------- Gói, đơn hàng ---------- */
export type Plan = {
  code: PlanCode;
  name: string;
  tagline: string;
  priceMonthly: number | null;
  priceYearly: number | null;
  purchasable: boolean;
  quotas: {
    aiExplainPerDay: number | null;
    aiMessagesPerDay: number | null;
    pronunciationPerDay: number | null;
    examsPerMonth: number | null;
    ads: boolean;
    offline: boolean;
    detailedReport: boolean;
  };
};
export type UsageMetric = "aiExplain" | "aiMessages" | "pronunciation" | "exams";
export type Usage = { metric: UsageMetric; used: number; limit: number | null; resetsAt: string };
export type Subscription = {
  plan: PlanCode;
  periodMonths?: number;
  validUntil?: string;
  daysLeft?: number;
  usage: Usage[];
};
export type Order = {
  id: string;
  code: string;
  plan: PlanCode;
  months: number;
  amount: number;
  status: "PENDING" | "REVIEW" | "PAID" | "EXPIRED" | "REFUNDED" | "CANCELLED";
  reason?: string;
  expiresAt: string;
  createdAt: string;
  paidAt?: string;
  validUntil?: string;
  bank?: {
    bankName: string;
    bankBin: string;
    accountNumber: string;
    accountName: string;
    content: string;
    qrImageUrl: string;
    qrText: string;
  };
};

/* ---------- Thi, lớp học ---------- */
export type AttemptRow = {
  id: string;
  assessmentId: string;
  slug: string;
  title: string;
  examCode: string;
  status: string;
  gradingStatus?: string;
  totalScore: number | null;
  convertedScore: number | null;
  startedAt: string;
  submittedAt?: string;
  expiresAt?: string;
};
export type TeachOverview = {
  classroom: { id: string; name: string; code?: string; showRanking?: boolean };
  memberCount: number;
  activeThisWeek: number;
  onTimeRate: number | null;
  pendingGrading: number;
  attention: { person: Person; reason: "INACTIVE" | "OVERDUE"; value: number }[];
  weakPoints: { title: string; errorRate: number }[];
};
export type TeachAssignment = {
  id: string;
  title: string;
  assignmentType: string;
  description?: string;
  maxScore?: number;
  dueAt?: string;
  submitted: number;
  graded: number;
  total: number;
};
export type TeachSubmission = {
  id?: string;
  person: Person;
  status: string;
  submittedAt?: string;
  contentText?: string;
  attachments?: { url: string; name?: string }[];
  score?: number;
  teacherFeedback?: string;
  criteria?: { name: string; score: number; max: number }[];
  aiSuggestion?: { score?: number; comment?: string; corrections?: { wrong: string; right: string; note?: string }[] };
};
export type TeachReportRow = {
  person: Person;
  unitsCompleted: number;
  minutes: number;
  onTimeRate: number | null;
  averageScore: number | null;
  weakest?: string;
};

/* Khóa học video */
export type LessonPosition = { seconds?: number; quiz?: { ok: number; total: number } };
export type LessonProgress = { lessonId: string; status: string; progressPercent: number; lastPositionJson?: LessonPosition | null };
export type LessonBlock = { id: string; blockType: string; contentJson?: Record<string, unknown> | null; sortOrder: number };
export type VideoLesson = {
  id: string;
  title: string;
  isPreview: boolean;
  estimatedMinutes?: number | null;
  /** Bài chưa mở khóa chỉ có loại khối, không có nội dung. */
  blockTypes?: string[];
  blocks?: LessonBlock[];
};
export type VideoCourse = {
  id: string;
  slug: string;
  title: string;
  shortDescription?: string | null;
  description?: string | null;
  thumbnailUrl?: string | null;
  levelFrom?: string | null;
  levelTo?: string | null;
  estimatedMinutes?: number | null;
  enrollmentCount?: number;
  ratingAvg?: number | string | null;
  /** null là chủ dự án chưa định giá. */
  price?: number | string | null;
  instructorName?: string | null;
  lessonCount?: number;
  publishedAt?: string | null;
  examType?: { id: string; code: string; name: string } | null;
  sections?: { id: string; title: string; lessons: VideoLesson[] }[];
  reviews?: { id: string; userId?: string; rating: number; comment?: string | null; createdAt: string; person?: Person | null }[];
  enrollment?: CourseEnrollment | null;
  progress?: LessonProgress[];
};
export type CourseEnrollment = {
  id: string;
  courseId: string;
  status: string;
  enrolledAt?: string;
  course?: VideoCourse;
  completedLessons?: number;
  lessonCount?: number;
  lastLessonId?: string | null;
};
export type LessonQuestion = { id: string; person: Person; content: string; createdAt: string; isMine?: boolean; replies?: LessonQuestion[] };

/* Lớp học */
export type ClassFile = { id: string; name: string; url: string; mimeType?: string };
export type SubmissionStatus = "submitted" | "late" | "graded" | "pending" | "missing";
export type ClassAssignment = {
  id: string;
  title: string;
  description?: string | null;
  assignmentType: "learn_unit" | "assessment" | "writing" | "speaking" | "custom_task" | (string & {});
  resourceId?: string | null;
  dueAt: string;
  maxScore?: number | string | null;
  allowLate?: boolean;
  mySubmission?: { id: string; status: SubmissionStatus; score?: number | string | null; submittedAt?: string | null } | null;
};
export type SyllabusWeek = { week: number; topic: string; status: "done" | "current" | "upcoming" };
export type ClassRoom = {
  id: string;
  name: string;
  code: string;
  schedule?: string | null;
  meetingLink?: string | null;
  capacity?: number | null;
  syllabus?: SyllabusWeek[] | null;
  showRanking?: boolean;
  teacher?: Person | null;
  isTeacher?: boolean;
  memberCount?: number;
  openAssignments?: number;
  nextDueAt?: string | null;
  onTimeRate?: number | null;
  assignments?: ClassAssignment[];
  members?: { id: string; userId: string; person?: Person | null }[];
};
export type MyClasses = { memberships: { id: string; classroomId: string; classroom: ClassRoom | null }[]; taught: ClassRoom[] };
export type ClassRank = { person: Person; xp: number; onTimeRate: number | null; isMe: boolean };
export type AssignmentDetail = Omit<ClassAssignment, "mySubmission"> & {
  resourceTitle?: string | null;
  classroom: { id: string; name: string };
  teacher?: Person | null;
  submission: {
    id: string;
    status: SubmissionStatus;
    submittedAt?: string;
    contentText?: string;
    assessmentAttemptId?: string;
    attachments: ClassFile[];
    score: number | null;
    teacherFeedback?: string;
    criteria?: { name: string; score: number; max: number }[];
    gradedAt?: string;
  } | null;
};
export type TeachAttempt = {
  attemptId: string;
  status: string;
  submittedAt?: string;
  objectiveScore: number | null;
  totalScore: number | null;
  maxTotal: number;
  suggestedScore: number | null;
  answers: {
    attemptQuestionId: string;
    questionNumber: number;
    sectionTitle?: string | null;
    prompt?: string | null;
    answerText?: string | null;
    score: number | null;
    maxScore: number;
    feedback?: string | null;
    hasAudio: boolean;
    grading?: { status: string; graderType: "AI" | "TEACHER" | null } | null;
  }[];
};

/* ---------- Tài khoản, trợ lý AI, hỗ trợ ---------- */
export type LoginSession = { id: string; device?: string; os?: string; browser?: string; lastActiveAt: string; isCurrent: boolean };
export type Identity = { provider: "google" | "facebook"; email?: string | null; linkedAt: string };
export type Me = {
  id: string;
  email: string;
  phone?: string | null;
  fullName?: string;
  displayName?: string;
  avatarUrl?: string | null;
  emailVerifiedAt?: string | null;
  timezone?: string;
  createdAt: string;
  hasPassword?: boolean;
  profile?: { dateOfBirth?: string | null };
};
export type ChatSummary = { id: string; title: string; updatedAt: string };
export type ChatMessage = { id: string; role: "user" | "assistant"; content: string; createdAt: string; rating?: "UP" | "DOWN" | null };
export type Chat = ChatSummary & { messages: ChatMessage[] };
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "WAITING_CUSTOMER" | "RESOLVED" | "CLOSED";
export type TicketFile = { id: string; name: string; url: string };
export type Ticket = {
  id: string;
  ticketNumber: string;
  category: string;
  subject: string;
  status: TicketStatus;
  createdAt: string;
  lastMessageAt?: string | null;
  messages?: { id: string; senderRole: "USER" | "AGENT" | "SYSTEM"; content: string; sentAt: string; attachments?: TicketFile[] }[];
};

export type ListeningSettings = { level: "easy" | "normal" | "hard"; autoReveal: boolean; showVocab: boolean; twice: boolean; sounds: boolean };
export type GameBest = { gameId: string; best: number; plays: number };
export type GameResultBody = { clientId: string; score: number; correct: number; total: number; durationSeconds: number };
export type GameResult = { xp: number; best: number | null; isRecord: boolean };
/** Ghi chú trong bài học video: t là giây trong video, at là lúc ghi. */
export type LessonNote = { t: number; text: string; at: number };
export type NotebookRow = {
  id: string;
  word: string;
  reading?: string | null;
  meaningVi: string;
  note?: string | null;
  custom: boolean;
  due?: string | null;
  example?: string | null;
};
