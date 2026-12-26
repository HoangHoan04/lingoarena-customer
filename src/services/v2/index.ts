import apiService from "../api.service";
import type * as T from "@/types/v2";
import { http } from "./http";

export { errorCode } from "./http";

const enc = encodeURIComponent;

export const appApi = {
  config: () => http.get<T.AppConfig>("/user/app-config"),
  sources: () => http.get<T.DataSource[]>("/user/sources"),
  track: (events: { name: string; anonId?: string; props?: object; at?: string }[]) =>
    http.post("/user/events", { events }),
  search: (q: string) => http.get<T.SearchGroups>("/user/search", { q }),
};

export const learnApi = {
  courses: () => http.get<T.Course[]>("/user/learn/courses"),
  myCourses: () => http.get<T.MyCourse[]>("/user/learn/me/courses"),
  enroll: (body: { courseId: string; goal?: T.LearnGoal; examCode?: string; dailyGoalXp?: number }) =>
    http.post<T.MyCourse>("/user/learn/me/courses", body),
  activate: (courseId: string) => http.put<T.MyCourse>(`/user/learn/me/courses/${courseId}/activate`),
  finishOnboarding: () => http.post("/user/learn/me/onboarding/complete"),
  home: () => http.get<T.LearnHome>("/user/learn/home"),
  path: (courseId?: string) => http.get<T.LearnPath>("/user/learn/path", { courseId }),
  unit: (id: string) => http.get<T.UnitDetail>(`/user/learn/units/${id}`),
  tips: (id: string) => http.get<T.Tips>(`/user/learn/units/${id}/tips`),
  pinyin: () => http.get<T.PinyinTable>("/user/learn/pinyin"),
};

export const sessionApi = {
  start: (body: T.StartSession) => http.post<T.Session>("/user/sessions", body),
  get: (id: string) => http.get<T.Session>(`/user/sessions/${id}`),
  events: (id: string, events: T.AnswerEvent[]) =>
    http.post<{ accepted: number; duplicated: number }>(`/user/sessions/${id}/events`, { events }),
  complete: (id: string, body: { durationMs: number; events?: T.AnswerEvent[] }) =>
    http.post<T.SessionResult>(`/user/sessions/${id}/complete`, body),
  recap: (id: string) => http.get<T.RecapRow[]>(`/user/sessions/${id}/recap`),
  grade: (
    exerciseId: string,
    body: { sessionId: string; text?: string; audioBase64?: string; mimeType?: string; transcript?: string },
  ) => http.post<T.GradeResult>(`/user/exercises/${exerciseId}/grade`, body),
  explain: (exerciseId: string, body: { sessionId: string; answer: T.Answer; question?: string }) =>
    http.post<T.Explanation>(`/user/exercises/${exerciseId}/explain`, body),
  report: (
    exerciseId: string,
    body: { reason: T.ReportReason; note?: string; answer?: T.Answer; sessionId?: string },
  ) => http.post(`/user/exercises/${exerciseId}/report`, body),
};

export const placementApi = {
  info: (courseId: string) => http.get<T.PlacementInfo>(`/user/placement/${courseId}`),
  start: (courseId: string) =>
    http.post<{ id: string; exercise: T.Exercise; confidence: number }>(`/user/placement/${courseId}/start`),
  answer: (id: string, body: { exerciseId: string; answer: T.Answer; durationMs: number }) =>
    http.post<T.PlacementStep>(`/user/placement/${id}/answer`, body),
  accept: (id: string, startFrom: "RESULT" | "BEGINNING") =>
    http.post<T.MyCourse>(`/user/placement/${id}/accept`, { startFrom }),
};

export const reviewApi = {
  summary: () => http.get<T.ReviewSummary>("/user/review/summary"),
  due: (p: { limit?: number; ahead?: boolean; courseId?: string } = {}) =>
    http.get<T.ReviewCard[]>("/user/review/due", p),
  answer: (body: { cardId: string; rating: T.Rating; durationMs?: number; clientId?: string }) =>
    http.post<{ cardId: string; due: string; requeue: boolean }>("/user/review/answer", body),
  finish: (body: { reviewed: number; correct: number; durationMs: number }) =>
    http.post<T.ReviewFinish>("/user/review/finish", body),
  items: (skip: number, take: number, where: { kind?: T.ItemKind; state?: T.KnowledgeState; keyword?: string }) =>
    http.page<T.KnowledgeRow, Pick<T.KnowledgePage, "counts">>("/user/review/items/pagination", skip, take, where),
  item: (id: string) =>
    http.get<{
      item: T.Item;
      cards: { cardId?: string; cardType: string; due?: string }[];
      history: { at: string; correct: boolean; rating: T.Rating }[];
      lessons: { lessonId: string; title: string }[];
    }>(`/user/review/items/${id}`),
  add: (itemId: string) => http.post("/user/review/items", { itemId }),
  notebook: (keyword?: string) => http.get<T.NotebookRow[]>("/user/vocabulary/me/notebook", { keyword }),
  removeNotebook: (wordId: string) => http.del(`/user/vocabulary/me/notebook/${wordId}`),
  addCustomWord: (body: { word: string; meaningVi: string; note?: string; example?: string; exampleTranslation?: string }) =>
    http.post("/user/vocabulary/me/notebook/custom", body),
};

export const dictApi = {
  search: (q: string, lang?: string) => http.get<T.DictHit[]>("/user/dictionary/search", { q, lang }),
  lookup: (text: string, lang?: string) =>
    http.get<(T.Item & { chars?: T.Hanzi[] }) | null>("/user/dictionary/lookup", { text, lang }),
  item: (id: string) =>
    http.get<
      T.Item & { collocations?: string[]; confusables?: T.Item[]; chars?: T.Hanzi[]; inReview?: boolean }
    >(`/user/dictionary/items/${id}`),
  hanziSearch: (q: string) => http.get<T.Hanzi[]>("/user/hanzi/search", { q }),
  hanzi: (char: string) =>
    http.get<T.Hanzi & { words: T.Item[]; confusables: T.Hanzi[] }>(`/user/hanzi/${enc(char)}`),
};

export const engageApi = {
  league: () => http.get<T.League>("/user/league/current"),
  leagueResult: () => http.get<T.LeagueResult | null>("/user/league/result"),
  leagueResultSeen: () => http.post("/user/league/result/seen"),
  quests: () => http.get<T.QuestBoard>("/user/quests"),
  claimQuest: (id: string) => http.post<{ gems: number; balance: number }>(`/user/quests/${id}/claim`),
  invitePair: (friendUserId: string) => http.post("/user/quests/pair/invite", { friendUserId }),
  respondPair: (id: string, accept: boolean) => http.post(`/user/quests/pair/${id}/respond`, { accept }),
  achievements: () =>
    http.get<{ earned: number; total: number; items: T.Badge[] }>("/user/gamification/me/achievements"),
  streak: (month?: string) => http.get<T.StreakInfo>("/user/streak", { month }),
  streakLostSeen: () => http.post("/user/streak/lost/seen"),
  shop: () => http.get<T.Shop>("/user/shop"),
  buy: (code: T.ShopItem["code"], variant?: string) => http.post<T.Shop>("/user/shop/buy", { code, variant }),
  equip: (code: T.ShopItem["code"], variant: string) => http.put("/user/shop/equip", { code, variant }),
};

export const gameApi = {
  best: () => http.get<T.GameBest[]>("/user/games/best"),
  finish: (gameId: string, body: T.GameResultBody) => http.post<T.GameResult>(`/user/games/${enc(gameId)}/results`, body),
};

export const friendsApi = {
  list: () => http.get<{ myCode: string; friends: T.FriendRow[] }>("/user/friends"),
  requests: () =>
    http.get<{ incoming: T.FriendRequest[]; outgoing: T.FriendRequest[] }>("/user/friends/requests"),
  add: (body: { code?: string; username?: string }) => http.post("/user/friends/requests", body),
  respond: (id: string, accept: boolean) => http.put(`/user/friends/requests/${id}`, { accept }),
  remove: (userId: string) => http.del(`/user/friends/${userId}`),
  activity: () => http.get<T.FriendActivity[]>("/user/friends/activity"),
  cheer: (id: string) => http.post(`/user/friends/activity/${id}/cheer`),
  profile: (username: string) => http.get<T.FriendProfile>(`/user/friends/profile/${enc(username)}`),
};

export const storyApi = {
  list: (skip: number, take: number, where: { language?: T.Lang; level?: string; fit?: boolean }) =>
    http.page<T.StoryRow>("/user/stories/pagination", skip, take, where),
  get: (id: string) => http.get<T.Story>(`/user/stories/${id}`),
  complete: (id: string, body: { answers: string[]; durationMs: number }) =>
    http.post<{ xp: number; correct: number; total: number; addedItems: number }>(
      `/user/stories/${id}/complete`,
      body,
    ),
};

export const pronApi = {
  overview: (lang: T.Lang) => http.get<T.PronOverview>("/user/pronunciation/overview", { lang }),
  ipa: () => http.get<T.IpaSound[]>("/user/pronunciation/ipa"),
  sentences: (lang: T.Lang, sound?: string, limit = 5) =>
    http.get<T.ExText[]>("/user/pronunciation/sentences", { lang, sound, limit }),
  assess: (body: {
    text: string;
    lang: T.Lang;
    audioBase64?: string;
    mimeType?: string;
    transcript?: string;
    durationMs?: number;
    keepRecording?: boolean;
  }) => http.post<T.PronResult>("/user/pronunciation/assess", body),
};

export const writingApi = {
  submit: (body: {
    language: T.Lang;
    promptTitle: string;
    promptText: string;
    examCode?: string;
    taskType?: string;
    assessmentId?: string;
    content: string;
    minWords?: number;
  }) => http.post<T.WritingSubmission>("/user/writing/submissions", body),
  get: (id: string) => http.get<T.WritingSubmission>(`/user/writing/submissions/${id}`),
  list: (skip = 0, take = 10) =>
    http.page<T.WritingSubmission>("/user/writing/submissions/pagination", skip, take),
  dispute: (id: string, note: string) => http.post(`/user/writing/submissions/${id}/dispute`, { note }),
  sentenceCheck: (body: { source: string; sample?: string[]; answer: string; language: T.Lang }) =>
    http.post<{ correct: boolean; feedback: string; suggestions: string[]; available: boolean }>(
      "/user/writing/sentence-check",
      body,
    ),
};

export const meApi = {
  settings: () => http.get<T.Settings>("/user/settings"),
  saveSettings: (patch: T.SettingsPatch) => http.put<T.Settings>("/user/settings", patch),
  recordings: () => http.get<T.Recording[]>("/user/settings/recordings"),
  deleteRecordings: () => http.del("/user/settings/recordings"),
  deleteRecording: (id: string) => http.del(`/user/settings/recordings/${id}`),
  exportData: () => http.get<unknown>("/user/settings/export"),
  stats: () => http.get<T.MeStats>("/user/me/stats"),
  subscribePush: (sub: PushSubscriptionJSON) => http.post("/user/push/subscriptions", sub),
  unsubscribePush: (endpoint: string) => http.del("/user/push/subscriptions", { endpoint }),
  readAllNotifications: () => http.put("/user/notification/read-all"),
};

export const billingApi = {
  plans: () => http.get<T.Plan[]>("/user/billing/plans"),
  me: () => http.get<T.Subscription>("/user/billing/me"),
  createOrder: (planCode: "PLUS" | "PRO", months: 1 | 12) =>
    http.post<T.Order>("/user/billing/orders", { planCode, months }),
  order: (id: string) => http.get<T.Order>(`/user/billing/orders/${id}`),
  orders: () => http.get<T.Order[]>("/user/billing/orders"),
  renewCode: (id: string) => http.post<T.Order>(`/user/billing/orders/${id}/renew-code`),
  claimPaid: (id: string) => http.post<T.Order>(`/user/billing/orders/${id}/claim-paid`),
};

export const examApi = {
  saveAudio: (attemptId: string, body: { attemptQuestionId: string; audioBase64: string; mimeType?: string; transcript?: string }) =>
    http.post<{ audioAssetId: string; transcript: string }>(`/user/assessment/attempts/${attemptId}/audio`, body),
  audio: async (attemptId: string, attemptQuestionId: string) =>
    URL.createObjectURL(
      (await apiService.get(`/user/assessment/attempts/${attemptId}/audio/${attemptQuestionId}`, { responseType: "blob" })).data as Blob,
    ),
  attempts: (skip: number, take: number, where: { examCode?: string; status?: string } = {}) =>
    http.page<T.AttemptRow>("/user/assessment/me/attempts/pagination", skip, take, where),
  practiceError: (id: string, correct: boolean) =>
    http.post<{ remainingDays?: number; isResolved?: boolean }>(`/user/learning/errors/${id}/practice`, { correct }),
  errorSummary: () => http.get<{ open: number; resolved: number }>("/user/learning/errors/summary"),
};

export const classApi = {
  mine: () => http.get<T.MyClasses>("/user/classroom/me/classes"),
  join: (code: string) => http.post<T.ClassRoom>("/user/classroom/join", { code: code.trim() }),
  detail: (id: string) => http.get<T.ClassRoom>(`/user/classroom/${id}`),
  ranking: (id: string) => http.get<T.ClassRank[] | null>(`/user/classroom/${id}/ranking`),
  assignment: (id: string) => http.get<T.AssignmentDetail>(`/user/classroom/assignments/${id}`),
  submit: (id: string, body: { contentText?: string; attemptId?: string; mediaAssetIds?: string[] }) => http.post(`/user/classroom/assignments/${id}/submit`, body),
  upload: async (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    const res = await apiService.post(`/user/classroom/assignments/${id}/files`, form, { headers: { "Content-Type": "multipart/form-data" } });
    return (res.data as { data: T.ClassFile }).data;
  },
};

export const teachApi = {
  leave: (classId: string) => http.post(`/user/classroom/${classId}/leave`),
  announcements: (classId: string) =>
    http.get<{ id: string; title: string; content: string; createdAt: string; author?: T.Person }[]>(
      `/user/classroom/${classId}/announcements`,
    ),
  announce: (classId: string, body: { title: string; content: string }) =>
    http.post(`/user/classroom/${classId}/announcements`, body),
  overview: (classId: string) => http.get<T.TeachOverview>(`/user/classroom/${classId}/teach/overview`),
  assignments: (classId: string) => http.get<T.TeachAssignment[]>(`/user/classroom/${classId}/teach/assignments`),
  createAssignment: (
    classId: string,
    body: {
      title: string;
      description?: string;
      assignmentType: "learn_unit" | "assessment" | "writing" | "speaking" | "custom_task";
      resourceId?: string;
      dueAt: string;
      maxScore?: number;
      allowLate?: boolean;
      userIds?: string[];
    },
  ) => http.post<T.TeachAssignment>(`/user/classroom/${classId}/teach/assignments`, body),
  submissions: (assignmentId: string) =>
    http.get<T.TeachSubmission[]>(`/user/classroom/teach/assignments/${assignmentId}/submissions`),
  suggest: (submissionId: string) =>
    http.post<{ available: boolean; score?: number; comment?: string; corrections?: { wrong: string; right: string; note?: string }[] }>(
      `/user/classroom/teach/submissions/${submissionId}/suggest`,
    ),
  grade: (
    submissionId: string,
    body: { score: number; feedback: string; criteria?: { name: string; score: number; max: number }[] },
  ) => http.put(`/user/classroom/teach/submissions/${submissionId}/grade`, body),
  remind: (classId: string, userId: string, message?: string) =>
    http.post(`/user/classroom/${classId}/teach/remind`, { userId, message }),
  settings: (classId: string, body: Partial<Pick<T.ClassRoom, "meetingLink" | "schedule" | "syllabus">> & { showRanking?: boolean }) => http.put(`/user/classroom/${classId}/teach/settings`, body),
  attempt: (submissionId: string) => http.get<T.TeachAttempt>(`/user/classroom/teach/submissions/${submissionId}/attempt`),
  gradeAnswer: (submissionId: string, attemptQuestionId: string, body: { score: number; feedback?: string }) =>
    http.put<T.TeachAttempt>(`/user/classroom/teach/submissions/${submissionId}/attempt/answers/${attemptQuestionId}/grade`, body),
  report: (classId: string, month: string) =>
    http.get<T.TeachReportRow[]>(`/user/classroom/${classId}/teach/report`, { month }),
};

export const courseApi = {
  list: (where: object = {}) => http.page<T.VideoCourse>("/user/course/pagination", 0, 100, where),
  bySlug: (slug: string) => http.get<T.VideoCourse>(`/user/course/by-slug/${slug}`),
  mine: () => http.get<T.CourseEnrollment[]>("/user/course/me/enrollments"),
  enroll: (id: string) => http.post<T.CourseEnrollment>(`/user/course/enroll/${id}`),
  lesson: (id: string) => http.get<T.VideoLesson>(`/user/course/lessons/${id}`),
  progress: (id: string, body: { status?: string; progressPercent?: number; lastPositionJson?: T.LessonPosition }) =>
    http.post<T.LessonProgress>(`/user/course/lessons/${id}/progress`, body),
  review: (id: string, body: { rating: number; comment?: string }) => http.post(`/user/course/${id}/reviews`, body),
  notes: (lessonId: string) => http.get<T.LessonNote[]>(`/user/course/lessons/${lessonId}/notes`),
  saveNotes: (lessonId: string, notes: T.LessonNote[]) => http.put<T.LessonNote[]>(`/user/course/lessons/${lessonId}/notes`, { notes }),
  questions: (lessonId: string) => http.get<T.LessonQuestion[]>(`/user/course/lessons/${lessonId}/questions`),
  ask: (lessonId: string, content: string, parentId?: string) =>
    http.post<T.LessonQuestion[]>(`/user/course/lessons/${lessonId}/questions`, { content, parentId }),
  removeQuestion: (id: string) => http.del(`/user/course/lesson-questions/${id}`),
};

const uploadTo = async <R>(url: string, file: Blob, name: string) => {
  const form = new FormData();
  form.append("file", file, name);
  const res = await apiService.post(url, form, { headers: { "Content-Type": "multipart/form-data" } });
  return ((res.data as { data?: R }).data ?? res.data) as R;
};

export const accountApi = {
  me: () => http.get<T.Me>("/user/auth/me"),
  sessions: () => http.get<T.LoginSession[]>("/user/auth/sessions"),
  endSession: (id: string) => http.del(`/user/auth/sessions/${id}`),
  identities: () => http.get<T.Identity[]>("/user/auth/identities"),
  unlink: (provider: string) => http.del(`/user/auth/identities/${provider}`),
  uploadImage: async (file: Blob) => (await uploadTo<{ fileUrl: string }>("/upload-file/upload-image", file, "avatar.jpg")).fileUrl,
};

export const assistantApi = {
  chats: () => http.get<T.ChatSummary[]>("/user/assistant/chats"),
  chat: (id: string) => http.get<T.Chat>(`/user/assistant/chats/${id}`),
  remove: (id: string) => http.del(`/user/assistant/chats/${id}`),
  send: (id: string, body: { content: string; context?: { path: string; title: string } }) =>
    http.post<{ chat: T.ChatSummary; messages: T.ChatMessage[]; remaining?: number | null }>(`/user/assistant/chats/${id}/messages`, body),
  rate: (messageId: string, rating: "UP" | "DOWN" | null) => http.put(`/user/assistant/messages/${messageId}/rating`, { rating }),
};

export const ticketApi = {
  list: () => http.page<T.Ticket>("/user/support/tickets/pagination", 0, 50, {}),
  get: (id: string) => http.get<T.Ticket>(`/user/support/tickets/${id}`),
  create: (body: { category: string; subject: string; message: string; mediaAssetIds?: string[]; relatedOrderId?: string }) =>
    http.post<T.Ticket>("/user/support/tickets", body),
  reply: (id: string, body: { message: string; mediaAssetIds?: string[] }) => http.post<T.Ticket>(`/user/support/tickets/${id}/messages`, body),
  close: (id: string) => http.post<T.Ticket>(`/user/support/tickets/${id}/close`),
  upload: (file: File) => uploadTo<T.TicketFile>("/user/support/files", file, file.name),
};
