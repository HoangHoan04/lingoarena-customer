// API_ENDPOINTS keys used here: /user/arena/me/rating, /user/arena/me/matches, /user/arena/challenges, /user/arena/queue, /user/arena/queue/:id, /user/arena/practice-match, /user/arena/matches/:id, /user/arena/matches/:id/answers, /user/arena/matches/:id/finish
import { extractApiData } from "@/lib/auth";
import type { Person } from "@/types/v2";
import type { PublicQuestion } from "@/types/question";
import apiService from "./api.service";
import API_ENDPOINTS from "./endpoint";

export interface ArenaMatchQuestion {
  id: string;
  sortOrder: number;
  timeLimitSeconds?: number;
  question?: PublicQuestion | null;
  /** Lựa chọn của từng người, chỉ có khi mọi người đã trả lời câu này. */
  answers?: { userId: string; optionKey?: string; isCorrect?: boolean }[];
}

export interface ArenaParticipant {
  id: string;
  userId: string;
  correctCount: number;
  totalAnswered: number;
  score: number;
  result?: string | null;
  eloChange?: number | null;
  eloRating?: number | null;
  eloBefore?: number | null;
  isBot?: boolean;
  user?: {
    id?: string;
    username?: string;
    fullName?: string;
    displayName?: string;
    email?: string;
    avatarUrl?: string;
  } | null;
}

export interface ArenaMatch {
  id: string;
  status: string;
  matchMode: string;
  questionCount: number;
  createdAt?: string;
  matchQuestions?: ArenaMatchQuestion[];
  participants?: ArenaParticipant[];
}

export interface ArenaQueueTicket {
  id: string;
  status: string;
  matchedMatchId?: string | null;
}

export interface ArenaRating {
  eloRating: number;
  wins: number;
  losses: number;
  draws: number;
  matchesPlayed: number;
}
export interface ArenaRoom {
  id: string;
  code: string;
  status: "WAITING" | "READY" | "STARTED" | "CLOSED";
  host: Person;
  guest?: Person | null;
  matchId?: string | null;
  expiresAt?: string;
}
export interface ArenaChallenge {
  id: string;
  person: Person;
  message?: string;
  expiresAt: string;
}
export type BotLevel = "EASY" | "MEDIUM" | "HARD";

export const arenaService = {
  rating: async (examSkillId: string) => {
    const res = await apiService.get(API_ENDPOINTS.ARENA.ME_RATING, { params: { examSkillId } });
    return extractApiData<ArenaRating>(res);
  },

  myMatches: async (skip = 0, take = 20, where: Record<string, unknown> = {}) => {
    const res = await apiService.get(API_ENDPOINTS.ARENA.ME_MATCHES, {
      params: { skip, take },
      data: { skip, take, where },
    });
    const body = (res as any)?.data ?? res;
    if (Array.isArray(body?.data)) {
      return { data: body.data as ArenaMatch[], total: Number(body.total || 0) };
    }
    const inner = extractApiData<{ data?: ArenaMatch[]; total?: number } | ArenaMatch[]>(res);
    if (Array.isArray(inner)) return { data: inner, total: inner.length };
    return { data: inner?.data || [], total: Number(inner?.total || 0) };
  },

  createChallenge: async (opponentUserId: string, examSkillId: string, message?: string) => {
    const res = await apiService.post(API_ENDPOINTS.ARENA.CHALLENGES, {
      opponentUserId,
      examSkillId,
      message,
    });
    return extractApiData<{ id: string }>(res);
  },

  queue: async (examSkillId: string, matchMode = "RANKED") => {
    const res = await apiService.post(API_ENDPOINTS.ARENA.QUEUE, { examSkillId, matchMode });
    return extractApiData<ArenaQueueTicket>(res);
  },

  queueTicket: async (id: string) => {
    const res = await apiService.get(API_ENDPOINTS.ARENA.QUEUE_TICKET(id));
    return extractApiData<ArenaQueueTicket>(res);
  },

  practiceMatch: async (examSkillId: string, questionCount = 5, difficulty?: BotLevel) => {
    const res = await apiService.post(API_ENDPOINTS.ARENA.PRACTICE_MATCH, { examSkillId, questionCount, difficulty });
    return extractApiData<ArenaMatch>(res);
  },

  match: async (id: string) => {
    const res = await apiService.get(API_ENDPOINTS.ARENA.MATCH(id));
    return extractApiData<ArenaMatch>(res);
  },

  answer: async (matchId: string, arenaMatchQuestionId: string, answerJson: Record<string, unknown>, timeTakenMs = 0) => {
    const res = await apiService.post(API_ENDPOINTS.ARENA.MATCH_ANSWERS(matchId), {
      arenaMatchQuestionId,
      answerJson,
      timeTakenMs,
    });
    return extractApiData(res);
  },

  finish: async (matchId: string) => {
    const res = await apiService.post(API_ENDPOINTS.ARENA.MATCH_FINISH(matchId));
    return extractApiData<ArenaMatch>(res);
  },

  cancelQueue: (id: string) => apiService.delete(API_ENDPOINTS.ARENA.QUEUE_TICKET(id)),
  createRoom: async (examSkillId: string) => extractApiData<ArenaRoom>(await apiService.post("/user/arena/rooms", { examSkillId })),
  joinRoom: async (code: string) => extractApiData<ArenaRoom>(await apiService.post("/user/arena/rooms/join", { code })),
  room: async (id: string) => extractApiData<ArenaRoom>(await apiService.get(`/user/arena/rooms/${id}`)),
  startRoom: async (id: string) => extractApiData<ArenaRoom>(await apiService.post(`/user/arena/rooms/${id}/start`)),
  leaveRoom: (id: string) => apiService.delete(`/user/arena/rooms/${id}`),
  challenges: async () => extractApiData<ArenaChallenge[]>(await apiService.get("/user/arena/challenges")),
  respondChallenge: async (id: string, accept: boolean) => extractApiData<{ matchId?: string }>(await apiService.post(`/user/arena/challenges/${id}/respond`, { accept })),
  challenge: async (id: string) => extractApiData<{ status: string; matchId?: string }>(await apiService.get(`/user/arena/challenges/${id}`)),
};
