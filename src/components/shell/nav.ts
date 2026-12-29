import { CircleUserRound, Dumbbell, Layers, Route, Trophy } from "lucide-react";

export type NavKey = "learn" | "review" | "practice" | "league" | "profile";

export const NAV: { key: NavKey; label: string; href: string; icon: typeof Route }[] = [
  { key: "learn", label: "Học", href: "/learn", icon: Route },
  { key: "review", label: "Ôn tập", href: "/review", icon: Layers },
  { key: "practice", label: "Luyện tập", href: "/practice", icon: Dumbbell },
  { key: "league", label: "Giải đấu", href: "/league", icon: Trophy },
  { key: "profile", label: "Hồ sơ", href: "/profile", icon: CircleUserRound },
];

const OWN: Record<NavKey, string[]> = {
  learn: ["/learn"],
  review: ["/review", "/vocabulary/notebook", "/vocabulary/srs"],
  league: ["/league", "/quests", "/achievements", "/streak", "/shop", "/friends", "/u/", "/arena", "/leaderboard"],
  profile: ["/profile", "/notifications", "/plans", "/support", "/offline", "/search"],
  practice: [
    "/practice",
    "/exams",
    "/vocabulary",
    "/chinese",
    "/grammar",
    "/ngu-phap",
    "/tu-vung",
    "/luyen-thi",
    "/listening",
    "/reading",
    "/writing",
    "/speaking",
    "/ai-conversation",
    "/path",
    "/courses",
    "/classes",
    "/questions",
  ],
};

export function activeNav(pathname: string): NavKey | null {
  const hit = (Object.keys(OWN) as NavKey[]).find((k) =>
    OWN[k].some((p) => pathname === p || pathname.startsWith(p.endsWith("/") ? p : `${p}/`)),
  );
  return hit ?? null;
}
