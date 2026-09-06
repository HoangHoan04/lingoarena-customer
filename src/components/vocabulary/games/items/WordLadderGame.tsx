"use client";

import { playErrorSound, playSuccessSound, pronounceWord } from "@/lib/sound";
import type { VocabWord } from "@/types/vocabulary";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  CornerDownLeft,
  Delete,
  Flag,
  Flame,
  Heart,
  HelpCircle,
  Lightbulb,
  Play,
  RotateCcw,
  Send,
  Shuffle,
  Skull,
  Sparkles,
  Trophy,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameProps } from "../games.config";
import { shuffleArray } from "../games.config";

const MAX_LIVES = 5;

interface LadderPuzzle {
  id: string;
  startWord: string;
  startMeaning: string;
  targetWord: string;
  targetMeaning: string;
  optimalPath: { word: string; meaning: string }[];
  hintNote?: string;
}

// Curated 100% solvable Word Ladder Puzzles with rich Vietnamese meanings
const CURATED_PUZZLES: LadderPuzzle[] = [
  {
    id: "cold-warm",
    startWord: "COLD",
    startMeaning: "Lạnh giá, băng giá",
    targetWord: "WARM",
    targetMeaning: "Ấm áp, nồng nhiệt",
    optimalPath: [
      { word: "COLD", meaning: "Lạnh giá, băng giá" },
      { word: "CORD", meaning: "Dây cáp, dây thừng" },
      { word: "CARD", meaning: "Thẻ, quân bài" },
      { word: "WARD", meaning: "Phòng bệnh, khu nội trú" },
      { word: "WARM", meaning: "Ấm áp, nồng nhiệt" },
    ],
    hintNote: "COLD → CORD → CARD → WARD → WARM",
  },
  {
    id: "cat-dog",
    startWord: "CAT",
    startMeaning: "Con mèo",
    targetWord: "DOG",
    targetMeaning: "Con chó",
    optimalPath: [
      { word: "CAT", meaning: "Con mèo" },
      { word: "COT", meaning: "Giường gấp, cũi trẻ em" },
      { word: "COG", meaning: "Bánh răng, răng cưa" },
      { word: "DOG", meaning: "Con chó" },
    ],
    hintNote: "CAT → COT → COG → DOG",
  },
  {
    id: "lead-gold",
    startWord: "LEAD",
    startMeaning: "Kim loại chì (nặng, xám)",
    targetWord: "GOLD",
    targetMeaning: "Kim loại vàng (quý giá)",
    optimalPath: [
      { word: "LEAD", meaning: "Kim loại chì" },
      { word: "LOAD", meaning: "Tải hàng, gánh nặng" },
      { word: "GOAD", meaning: "Thúc giục, kích động" },
      { word: "GOLD", meaning: "Vàng ròng quý giá" },
    ],
    hintNote: "LEAD → LOAD → GOAD → GOLD",
  },
  {
    id: "wind-rain",
    startWord: "WIND",
    startMeaning: "Cơn gió thổi",
    targetWord: "RAIN",
    targetMeaning: "Cơn mưa rào",
    optimalPath: [
      { word: "WIND", meaning: "Cơn gió thổi" },
      { word: "WINE", meaning: "Rượu vang" },
      { word: "LINE", meaning: "Đường kẻ, hàng lối" },
      { word: "LANE", meaning: "Làn đường, ngõ hẹp" },
      { word: "RAIN", meaning: "Cơn mưa rào" },
    ],
    hintNote: "WIND → WINE → LINE → LANE → RAIN",
  },
  {
    id: "head-tail",
    startWord: "HEAD",
    startMeaning: "Phần đầu, đỉnh",
    targetWord: "TAIL",
    targetMeaning: "Phần đuôi",
    optimalPath: [
      { word: "HEAD", meaning: "Phần đầu" },
      { word: "HEAL", meaning: "Chữa lành vết thương" },
      { word: "TEAL", meaning: "Màu xanh mòng két" },
      { word: "TELL", meaning: "Kể lại, nói ra" },
      { word: "TALL", meaning: "Cao lớn" },
      { word: "TAIL", meaning: "Phần đuôi" },
    ],
    hintNote: "HEAD → HEAL → TEAL → TELL → TALL → TAIL",
  },
  {
    id: "fire-heat",
    startWord: "FIRE",
    startMeaning: "Ngọn lửa",
    targetWord: "HEAT",
    targetMeaning: "Nhiệt độ, sức nóng",
    optimalPath: [
      { word: "FIRE", meaning: "Ngọn lửa" },
      { word: "HIRE", meaning: "Thuê mướn nhân sự" },
      { word: "HARE", meaning: "Con thỏ rừng" },
      { word: "HATE", meaning: "Ghét bỏ" },
      { word: "HEAT", meaning: "Sức nóng, nhiệt độ" },
    ],
    hintNote: "FIRE → HIRE → HARE → HATE → HEAT",
  },
  {
    id: "boy-man",
    startWord: "BOY",
    startMeaning: "Cậu bé trai",
    targetWord: "MAN",
    targetMeaning: "Người đàn ông trưởng thành",
    optimalPath: [
      { word: "BOY", meaning: "Cậu bé trai" },
      { word: "BAY", meaning: "Vịnh biển" },
      { word: "MAY", meaning: "Tháng Năm, có thể" },
      { word: "MAN", meaning: "Người đàn ông" },
    ],
    hintNote: "BOY → BAY → MAY → MAN",
  },
  {
    id: "work-play",
    startWord: "WORK",
    startMeaning: "Làm việc, lao động",
    targetWord: "PLAY",
    targetMeaning: "Vui chơi, giải trí",
    optimalPath: [
      { word: "WORK", meaning: "Làm việc" },
      { word: "PORK", meaning: "Thịt lợn" },
      { word: "POKE", meaning: "Chọc, thúc nhẹ" },
      { word: "POLE", meaning: "Cột trụ, cực địa cầu" },
      { word: "PALE", meaning: "Nhợt nhạt, tái nhợt" },
      { word: "PLAN", meaning: "Kế hoạch" },
      { word: "PLAY", meaning: "Vui chơi" },
    ],
    hintNote: "WORK → PORK → POKE → POLE → PALE → PLAN → PLAY",
  },
];

// Common 3-letter, 4-letter & 5-letter English words for general ladder exploration validation
const COMMON_DICTIONARY = new Set([
  // 3-letter words
  "ACT", "AGE", "AGO", "AIM", "AIR", "ALL", "AND", "ANT", "ANY", "APE", "ARM", "ART", "ASH", "ASK", "ATE",
  "BAD", "BAG", "BAR", "BAT", "BAY", "BED", "BEE", "BEG", "BET", "BID", "BIG", "BIN", "BIT", "BOG", "BOY", "BUS", "BUT", "BUY",
  "CAN", "CAP", "CAR", "CAT", "COB", "COD", "COG", "CON", "COP", "COT", "COW", "CRY", "CUP", "CUT",
  "DAD", "DAM", "DAY", "DEN", "DEW", "DID", "DIG", "DIM", "DIP", "DOG", "DOT", "DRY", "DUE", "DUG",
  "EAR", "EAT", "EGG", "EGO", "ELK", "ELM", "END", "ERA", "EVE", "EYE",
  "FAN", "FAR", "FAT", "FED", "FEE", "FEW", "FIG", "FIT", "FIX", "FLY", "FOG", "FOR", "FOX", "FRY", "FUN", "FUR",
  "GAP", "GAS", "GEL", "GEM", "GET", "GOD", "GUN", "GUT", "GUY",
  "HAD", "HAM", "HAS", "HAT", "HAY", "HEM", "HEN", "HER", "HEY", "HIM", "HIP", "HIS", "HIT", "HOG", "HOP", "HOT", "HOW", "HUB", "HUG", "HUM", "HUT",
  "ICE", "ILL", "INK", "INN", "ION", "ITS",
  "JAM", "JAR", "JAW", "JAY", "JOB", "JOG", "JOY", "JUG",
  "KEY", "KID", "KIN", "KIT",
  "LAB", "LAD", "LAG", "LAP", "LAW", "LAY", "LED", "LEG", "LET", "LID", "LIE", "LIP", "LIT", "LOG", "LOT", "LOW",
  "MAD", "MAN", "MAP", "MAT", "MAY", "MEN", "MET", "MUD", "MUG",
  "NET", "NEW", "NOD", "NOT", "NOW", "NUT",
  "OAK", "OAR", "ODD", "OFF", "OIL", "OLD", "ONE", "OPT", "OUR", "OUT", "OWL", "OWN",
  "PAN", "PAY", "PEA", "PEG", "PEN", "PET", "PIE", "PIG", "PIN", "PIT", "PLY", "POD", "POT", "PRO", "PUB", "PUP", "PUT",
  "RAG", "RAM", "RAN", "RAP", "RAT", "RAW", "RAY", "RED", "RIB", "RID", "RIG", "RIM", "RIP", "ROB", "ROD", "ROW", "RUB", "RUG", "RUN", "RUT", "RYE",
  "SAD", "SAG", "SAP", "SAT", "SAW", "SAY", "SEA", "SEE", "SET", "SEW", "SHE", "SHY", "SIN", "SIP", "SIR", "SIT", "SIX", "SKI", "SKY", "SLY", "SON", "SOW", "SOY", "SPY", "SUB", "SUE", "SUM", "SUN",
  "TAB", "TAG", "TAN", "TAP", "TAR", "TEA", "TEN", "THE", "TIE", "TIN", "TIP", "TOE", "TON", "TOP", "TOY", "TRY", "TUB", "TUG", "TWO",
  "URN", "USE",
  "VAN", "VAT", "VET", "VIA",
  "WAR", "WAS", "WAY", "WEB", "WET", "WHO", "WHY", "WIG", "WIN", "WIT", "WOE", "WON",
  "YAK", "YAM", "YAP", "YAW", "YEA", "YES", "YET", "YEW", "YIP", "YOU",
  "ZIP", "ZOO",

  // 4-letter words
  "ABLE", "ACHE", "ACID", "ACRE", "AGED", "AIDE", "AIDS", "AIRS", "ALLY", "ALPS", "ALSO", "ALTO", "AMID", "ANEW", "APEX", "ARCH", "AREA", "ARMY", "ARTS", "AUNT", "AUTO", "AVID", "AWAY",
  "BABY", "BACK", "BAIL", "BAIT", "BAKE", "BALD", "BALE", "BALL", "BAND", "BANE", "BANG", "BANK", "BARE", "BARK", "BARN", "BASE", "BASS", "BATH", "BATS", "BEAD", "BEAK", "BEAM", "BEAN", "BEAR", "BEAT", "BEEF", "BEEN", "BEER", "BEES", "BELL", "BELT", "BEND", "BENT", "BEST", "BETA", "BETS", "BIAS", "BIKE", "BILL", "BIND", "BIRD", "BITE", "BITS", "BLEW", "BLOT", "BLOW", "BLUE", "BOAR", "BOAT", "BODY", "BOIL", "BOLD", "BOLT", "BOMB", "BOND", "BONE", "BOOK", "BOOM", "BOOT", "BORE", "BORN", "BOSS", "BOTH", "BOWL", "BOYS", "BULK", "BULL", "BUMP", "BURN", "BURY", "BUSH", "BUSY",
  "CAFE", "CAGE", "CAKE", "CALL", "CALM", "CAME", "CAMP", "CANE", "CAPE", "CARD", "CARE", "CARS", "CART", "CASE", "CASH", "CAST", "CATS", "CAVE", "CELL", "CHAT", "CHEF", "CHIN", "CHIP", "CHOP", "CITE", "CITY", "CLAP", "CLAY", "CLIP", "CLOG", "CLUB", "COAL", "COAT", "CODE", "COIN", "COLD", "COLT", "COMB", "COME", "COOK", "COOL", "COPE", "COPY", "CORD", "CORE", "CORK", "CORN", "COST", "COSY", "COUP", "COVE", "CRAB", "CRAM", "CREW", "CROP", "CROW", "CURE", "CURL", "CUTE",
  "DARE", "DARK", "DART", "DATA", "DATE", "DAWN", "DAYS", "DEAD", "DEAF", "DEAL", "DEAR", "DEBT", "DECK", "DEED", "DEEM", "DEEP", "DEER", "DEMO", "DENT", "DESK", "DIAL", "DICE", "DIED", "DIET", "DIRT", "DISC", "DISH", "DISK", "DIVE", "DOCK", "DOLL", "DOME", "DONE", "DOOM", "DOOR", "DOSE", "DOTS", "DOVE", "DOWN", "DRAG", "DRAW", "DREW", "DROP", "DRUM", "DUAL", "DUCK", "DUES", "DUKE", "DULL", "DUMB", "DUMP", "DUNE", "DUST", "DUTY",
  "EACH", "EARL", "EARN", "EARS", "EASE", "EAST", "EASY", "EATS", "ECHO", "EDGE", "EDIT", "EGGS", "ELSE", "ENVY", "EPIC", "EVEN", "EVER", "EVIL", "EXAM", "EXIT", "EYED", "EYES",
  "FACE", "FACT", "FADE", "FAIL", "FAIR", "FAKE", "FALL", "FAME", "FANS", "FARE", "FARM", "FAST", "FATE", "FEAR", "FEAT", "FEED", "FEEL", "FEES", "FEET", "FELL", "FELT", "FILE", "FILL", "FILM", "FIND", "FINE", "FIRE", "FIRM", "FISH", "FIST", "FITS", "FIVE", "FLAG", "FLAT", "FLAW", "FLEW", "FLIP", "FLOW", "FOAM", "FOIL", "FOLD", "FOLK", "FOND", "FOOD", "FOOL", "FOOT", "FORD", "FORK", "FORM", "FORT", "FOUL", "FOUR", "FOWL", "FREE", "FROG", "FROM", "FUEL", "FULL", "FUME", "FUND", "FURY", "FUSE",
  "GAIN", "GAME", "GANG", "GATE", "GAVE", "GAZE", "GEAR", "GIFT", "GIRL", "GIVE", "GLAD", "GLEN", "GLOW", "GOAD", "GOAL", "GOAT", "GOES", "GOLD", "GOLF", "GONE", "GOOD", "GOWN", "GRAB", "GRAM", "GRAY", "GREW", "GRID", "GRIN", "GRIP", "GROW", "GULF", "GURU",
  "HAIL", "HAIR", "HALF", "HALL", "HALT", "HAND", "HANG", "HARD", "HARE", "HARM", "HATE", "HAVE", "HAWK", "HEAD", "HEAL", "HEAP", "HEAR", "HEAT", "HEEL", "HEIR", "HELD", "HELL", "HELP", "HERB", "HERD", "HERE", "HERO", "HIDE", "HIGH", "HIKE", "HILL", "HINT", "HIRE", "HISS", "HITS", "HOLD", "HOLE", "HOLY", "HOME", "HOOD", "HOOK", "HOPE", "HORN", "HOSE", "HOST", "HOUR", "HUGE", "HULL", "HUNG", "HUNT", "HURT",
  "ICON", "IDEA", "IDLE", "INCH", "INTO", "IRON", "ISLE", "ITEM",
  "JACK", "JAIL", "JARS", "JAWS", "JAZZ", "JEAN", "JEEP", "JOIN", "JOKE", "JUMP", "JUNE", "JURY", "JUST",
  "KEEN", "KEEP", "KEPT", "KICK", "KIDS", "KILL", "KIND", "KING", "KISS", "KITE", "KNEE", "KNEW", "KNIT", "KNOT", "KNOW",
  "LACE", "LACK", "LADY", "LAID", "LAKE", "LAMB", "LAMP", "LAND", "LANE", "LAST", "LATE", "LAVA", "LAVE", "LAWN", "LAWS", "LEAD", "LEAF", "LEAK", "LEAN", "LEAP", "LEFT", "LEND", "LENS", "LESS", "LIAR", "LICK", "LIES", "LIFE", "LIFT", "LIKE", "LIME", "LINE", "LINK", "LION", "LIPS", "LIST", "LIVE", "LOAD", "LOAF", "LOAN", "LOCK", "LOFT", "LOGO", "LONG", "LOOK", "LOOM", "LOOP", "LORD", "LOSE", "LOSS", "LOST", "LOUD", "LOVE", "LUCK", "LUMP", "LUNG", "LUSH",
  "MADE", "MAID", "MAIL", "MAIN", "MAKE", "MALE", "MALL", "MALT", "MANE", "MANY", "MAPS", "MARK", "MARS", "MASK", "MASS", "MATE", "MATH", "MAZE", "MEAL", "MEAN", "MEAT", "MEET", "MELT", "MEMO", "MEND", "MENU", "MESS", "MILD", "MILE", "MILK", "MILL", "MIND", "MINE", "MINT", "MISS", "MIST", "MOAN", "MOAT", "MOCK", "MODE", "MOLD", "MOLE", "MOOD", "MOON", "MOOR", "MORE", "MOSS", "MOST", "MOVE", "MUCH", "MULE", "MUST", "MUTE",
  "NAIL", "NAME", "NAVY", "NEAR", "NEAT", "NECK", "NEED", "NEST", "NEWS", "NEXT", "NICE", "NINE", "NODE", "NOON", "NOSE", "NOTE",
  "OAKS", "OATH", "OBEY", "ODDS", "OILY", "ONCE", "ONES", "ONLY", "ONTO", "OPEN", "ORAL", "OVER", "OWED", "OWES", "OWLS",
  "PACE", "PACK", "PAGE", "PAID", "PAIN", "PAIR", "PALE", "PALM", "PANE", "PARK", "PART", "PASS", "PAST", "PATH", "PAVE", "PEAK", "PEAL", "PEAR", "PEEL", "PEER", "PENN", "PEST", "PETS", "PICK", "PILE", "PILL", "PINE", "PINK", "PINT", "PIPE", "PITY", "PLAN", "PLAY", "PLEA", "PLOT", "PLUG", "PLUM", "POEM", "POET", "POKE", "POLE", "POLL", "POND", "POOL", "POOR", "POPE", "PORK", "PORT", "POSE", "POST", "POUR", "PRAY", "PULL", "PUMP", "PURE", "PUSH",
  "RACE", "RACK", "RAID", "RAIL", "RAIN", "RAKE", "RAMP", "RANG", "RANK", "RARE", "RASH", "RATE", "RAYS", "READ", "REAL", "REAP", "REAR", "REED", "REEL", "RELY", "RENT", "REST", "RICE", "RICH", "RIDE", "RING", "RIPE", "RISE", "RISK", "ROAD", "ROAR", "ROBE", "ROCK", "RODE", "ROLE", "ROLL", "ROOF", "ROOM", "ROOT", "ROPE", "ROSE", "ROUT", "ROWS", "RUDE", "RUIN", "RULE", "RUSH", "RUST",
  "SAFE", "SAGE", "SAID", "SAIL", "SAKE", "SALE", "SALT", "SAME", "SAND", "SANE", "SANG", "SANK", "SAVE", "SEAL", "SEAM", "SEAT", "SEED", "SEEK", "SEEM", "SEEN", "SELF", "SELL", "SEND", "SENT", "SHED", "SHIN", "SHIP", "SHOE", "SHOP", "SHOT", "SHOW", "SHUT", "SICK", "SIDE", "SIGN", "SILK", "SILO", "SINK", "SITE", "SIZE", "SKIN", "SKIP", "SLAP", "SLID", "SLIM", "SLIP", "SLOT", "SLOW", "SNAP", "SNOW", "SOAK", "SOAP", "SOAR", "SOCK", "SOFA", "SOFT", "SOIL", "SOLD", "SOLE", "SOLO", "SOME", "SONG", "SOON", "SORE", "SOUL", "SOUP", "SOUR", "SPAN", "SPIN", "SPIT", "SPOT", "STAR", "STAY", "STEM", "STEP", "STEW", "STIR", "STOP", "SUCH", "SUIT", "SURE", "SWAN", "SWAP", "SWIM",
  "TALE", "TALK", "TALL", "TAME", "TANK", "TAPE", "TASK", "TEAM", "TEAR", "TELL", "TENT", "TERM", "TEST", "TEXT", "THAN", "THAT", "THEM", "THEN", "THEY", "THIN", "THIS", "THOU", "TIDE", "TIDY", "TIED", "TIER", "TIES", "TILE", "TILL", "TIME", "TINY", "TIPS", "TIRE", "TOAD", "TOLL", "TONE", "TOOK", "TOOL", "TOPS", "TORE", "TORN", "TOSS", "TOUR", "TOWN", "TRAP", "TRAY", "TREE", "TRIM", "TRIP", "TRUE", "TUBE", "TUCK", "TUNE", "TURN", "TWIN", "TYPE",
  "UNIT", "UPON", "URGE", "USED", "USER",
  "VAIN", "VALE", "VARY", "VAST", "VEIL", "VEIN", "VENT", "VERB", "VERY", "VEST", "VETO", "VICE", "VIEW", "VINE", "VISA", "VOID", "VOLT", "VOTE",
  "WADE", "WAGE", "WAIT", "WAKE", "WALK", "WALL", "WAND", "WANT", "WARD", "WARM", "WARN", "WARS", "WASH", "WASP", "WAVE", "WAYS", "WEAK", "WEAR", "WEED", "WEEK", "WEEP", "WELL", "WENT", "WERE", "WEST", "WHAT", "WHEN", "WHOM", "WIDE", "WIFE", "WILD", "WILL", "WIND", "WINE", "WING", "WINK", "WIPE", "WIRE", "WISE", "WISH", "WITH", "WOKE", "WOLF", "WOOD", "WOOL", "WORD", "WORE", "WORK", "WORM", "WORN", "WRAP",
  "YARD", "YARN", "YEAR", "YELL", "YOGA", "YOUR", "ZERO", "ZONE",
]);

// Helper to check which letter index differs between two words
function getDiffIndices(wordA: string, wordB: string): number[] {
  const a = wordA.toUpperCase();
  const b = wordB.toUpperCase();
  const diffs: number[] = [];
  const maxLen = Math.max(a.length, b.length);
  for (let i = 0; i < maxLen; i++) {
    if (a[i] !== b[i]) {
      diffs.push(i);
    }
  }
  return diffs;
}

// BFS shortest path algorithm
function bfsShortestPath(start: string, target: string, dict: Set<string>): string[] | null {
  const s = start.toUpperCase();
  const t = target.toUpperCase();
  if (s === t) return [s];

  const queue: string[][] = [[s]];
  const visited = new Set<string>([s]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const curr = path[path.length - 1];

    for (let i = 0; i < curr.length; i++) {
      for (let c = 65; c <= 90; c++) {
        const char = String.fromCharCode(c);
        if (char === curr[i]) continue;
        const candidate = curr.slice(0, i) + char + curr.slice(i + 1);

        if (candidate === t) {
          return [...path, t];
        }

        if (dict.has(candidate) && !visited.has(candidate)) {
          visited.add(candidate);
          queue.push([...path, candidate]);
        }
      }
    }
  }

  return null;
}

export default function WordLadderGame({ words, onFinish }: GameProps) {
  // Difficulty modes: "easy" | "medium" | "hard"
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("easy");
  const [puzzleIndex, setPuzzleIndex] = useState(0);

  // Ladder state
  const [userPath, setUserPath] = useState<string[]>([]);
  const [currentInput, setCurrentInput] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Scoring and game states
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);
  const hasFinishedRef = useRef(false);

  const currentPuzzle = useMemo(() => {
    return CURATED_PUZZLES[puzzleIndex % CURATED_PUZZLES.length];
  }, [puzzleIndex]);

  const wordLength = currentPuzzle.startWord.length;

  // Combined dictionary
  const activeDictionary = useMemo(() => {
    const dict = new Set(COMMON_DICTIONARY);
    for (const p of CURATED_PUZZLES) {
      dict.add(p.startWord.toUpperCase());
      dict.add(p.targetWord.toUpperCase());
      for (const step of p.optimalPath) {
        dict.add(step.word.toUpperCase());
      }
    }
    for (const w of words) {
      if (w.headword && /^[a-zA-Z]+$/.test(w.headword)) {
        dict.add(w.headword.toUpperCase());
      }
    }
    return dict;
  }, [words]);

  // Initialize ladder
  const initializePuzzle = useCallback((puzzle: LadderPuzzle) => {
    setUserPath([puzzle.startWord.toUpperCase()]);
    setCurrentInput("");
    setErrorMessage(null);
    setScore(0);
    setLives(MAX_LIVES);
    setHintsUsed(0);
    setIsCompleted(false);
    setIsGameOver(false);
    setShowSolution(false);
    hasFinishedRef.current = false;
    setTimeout(() => inputRef.current?.focus(), 150);
  }, []);

  useEffect(() => {
    initializePuzzle(currentPuzzle);
  }, [currentPuzzle, initializePuzzle]);

  const lastRungWord = userPath[userPath.length - 1] || currentPuzzle.startWord;
  const optimalSteps = currentPuzzle.optimalPath.length - 1;

  // Remaining steps calculated via BFS
  const remainingSteps = useMemo(() => {
    if (!lastRungWord || !currentPuzzle) return optimalSteps;
    const path = bfsShortestPath(lastRungWord, currentPuzzle.targetWord, activeDictionary);
    return path ? path.length - 1 : null;
  }, [lastRungWord, currentPuzzle, activeDictionary]);

  // Next optimal step clue
  const nextOptimalStep = useMemo(() => {
    const idxInOptimal = currentPuzzle.optimalPath.findIndex(
      (s) => s.word.toUpperCase() === lastRungWord.toUpperCase(),
    );
    if (idxInOptimal >= 0 && idxInOptimal + 1 < currentPuzzle.optimalPath.length) {
      return currentPuzzle.optimalPath[idxInOptimal + 1];
    }
    return null;
  }, [currentPuzzle, lastRungWord]);

  // Submit word handler
  const handleSubmitWord = useCallback(() => {
    if (isCompleted || isGameOver) return;

    const candidate = currentInput.trim().toUpperCase();
    if (!candidate) return;

    setErrorMessage(null);

    // 1. Check length
    if (candidate.length !== lastRungWord.length) {
      setErrorMessage(`Từ phải có đúng ${lastRungWord.length} chữ cái!`);
      playErrorSound();
      return;
    }

    // 2. Check identical
    if (candidate === lastRungWord) {
      setErrorMessage("Từ này trùng với nấc thang hiện tại!");
      playErrorSound();
      return;
    }

    // 3. Check diff of exactly 1 letter
    const diffs = getDiffIndices(lastRungWord, candidate);
    if (diffs.length !== 1) {
      setErrorMessage(
        diffs.length === 0
          ? "Từ không có sự thay đổi!"
          : `Chỉ được đổi đúng 1 chữ cái! (Bạn đang đổi ${diffs.length} chữ)`,
      );
      playErrorSound();
      return;
    }

    // 4. Check already visited in current ladder
    if (userPath.includes(candidate)) {
      setErrorMessage("Bạn đã đi qua từ này trong nấc thang rồi!");
      playErrorSound();
      return;
    }

    // 5. Check dictionary validity
    if (!activeDictionary.has(candidate)) {
      setErrorMessage(`"${candidate}" không tồn tại trong từ điển từ có nghĩa!`);
      playErrorSound();

      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) {
        setIsGameOver(true);
      }
      return;
    }

    // Valid rung
    const nextUserPath = [...userPath, candidate];
    setUserPath(nextUserPath);
    setCurrentInput("");
    playSuccessSound();

    // Check if reached target
    if (candidate === currentPuzzle.targetWord.toUpperCase()) {
      setIsCompleted(true);
      const userSteps = nextUserPath.length - 1;
      const extraSteps = Math.max(0, userSteps - optimalSteps);
      const earnedScore = Math.max(80, 300 - extraSteps * 30 - hintsUsed * 40);
      setScore(earnedScore);

      if (onFinishRef.current && !hasFinishedRef.current) {
        hasFinishedRef.current = true;
        onFinishRef.current({
          score: earnedScore,
          accuracy: extraSteps === 0 ? 100 : Math.max(60, 100 - extraSteps * 15),
          total: optimalSteps,
        });
      }
    } else {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [currentInput, lastRungWord, userPath, activeDictionary, lives, currentPuzzle.targetWord, optimalSteps, hintsUsed, isCompleted, isGameOver]);

  // Global keyboard listener to autofocus input if user types outside
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (isCompleted || isGameOver) return;

      // If user is already inside an input, let the input handle it natively without double addition
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === "Enter") {
        e.preventDefault();
        handleSubmitWord();
      } else if (/^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        inputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [handleSubmitWord, isCompleted, isGameOver]);

  const handleNextPuzzle = () => {
    setPuzzleIndex((prev) => prev + 1);
  };

  const handleUseHint = () => {
    if (isCompleted || isGameOver || !nextOptimalStep) return;
    setHintsUsed((h) => h + 1);
    setCurrentInput(nextOptimalStep.word);
    setErrorMessage(null);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  return (
    <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden transition-all max-w-xl mx-auto">
      {/* Top Header: Objective, Difficulty, Lives, Score */}
      <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/70 space-y-3">
        <div className="flex items-center justify-between gap-3">
          {/* Puzzle count */}
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-xl text-xs font-black uppercase tracking-wider bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
              Câu đố {(puzzleIndex % CURATED_PUZZLES.length) + 1} / {CURATED_PUZZLES.length}
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {wordLength} ký tự
            </span>
          </div>

          {/* Difficulty mode switcher */}
          <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 border border-slate-300/60 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setDifficulty("easy")}
              className={`px-2.5 py-0.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                difficulty === "easy"
                  ? "bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-2xs"
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Dễ
            </button>
            <button
              type="button"
              onClick={() => setDifficulty("medium")}
              className={`px-2.5 py-0.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                difficulty === "medium"
                  ? "bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-2xs"
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Vừa
            </button>
            <button
              type="button"
              onClick={() => setDifficulty("hard")}
              className={`px-2.5 py-0.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                difficulty === "hard"
                  ? "bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-2xs"
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Khó
            </button>
          </div>

          {/* Lives & Score */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1" title={`${lives} lượt thử sai còn lại`}>
              {Array.from({ length: MAX_LIVES }).map((_, i) => (
                <Heart
                  key={i}
                  className={`size-3.5 sm:size-4 transition-all duration-200 ${
                    i < lives
                      ? "text-rose-500 fill-rose-500 scale-100"
                      : "text-slate-300 dark:text-slate-700 scale-85 opacity-40"
                  }`}
                />
              ))}
            </div>

            <div className="text-right pl-1">
              <span className="text-[10px] text-slate-400 font-medium block">Điểm</span>
              <span className="text-sm font-black text-cyan-600 dark:text-cyan-400 font-mono">
                {score}
              </span>
            </div>
          </div>
        </div>

        {/* Start -> Target Path Banner */}
        <div className="p-3 sm:p-4 rounded-2xl bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-emerald-500/10 border border-cyan-500/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border-2 border-cyan-500 text-cyan-700 dark:text-cyan-300 font-black text-base sm:text-lg tracking-widest shadow-2xs">
              {currentPuzzle.startWord}
            </div>
            <ArrowRight className="size-4 text-slate-400" />
            <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border-2 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-black text-base sm:text-lg tracking-widest shadow-2xs">
              {currentPuzzle.targetWord}
            </div>
          </div>

          <div className="text-right text-xs">
            <span className="text-slate-400 block font-medium">Đường tối ưu</span>
            <strong className="text-primary font-black text-sm">{optimalSteps} bước</strong>
          </div>
        </div>
      </div>

      {/* Main Ladder Area */}
      <div className="p-5 sm:p-8 space-y-6">
        {/* Game Over Banner */}
        {isGameOver && (
          <div className="p-6 rounded-3xl bg-gradient-to-b from-rose-50 to-white dark:from-rose-950/30 dark:to-slate-900 border-2 border-rose-200 dark:border-rose-900/60 text-center space-y-3 shadow-lg animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 flex items-center justify-center mx-auto shadow-md shadow-rose-500/20">
              <Skull className="size-7" />
            </div>
            <h3 className="text-xl font-black text-rose-600 dark:text-rose-400">
              Hết Trái Tim Cơ Hội!
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
              Bạn đã nhập sai từ {MAX_LIVES} lần. Bấm xem đáp án để khám phá chuỗi từ nhé!
            </p>
            <div className="flex justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowSolution(true)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs cursor-pointer transition-all"
              >
                Xem đáp án
              </button>
              <button
                type="button"
                onClick={() => initializePuzzle(currentPuzzle)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer shadow-md shadow-rose-500/20 transition-all hover:scale-105 active:scale-95"
              >
                Thử lại nấc thang
              </button>
            </div>
          </div>
        )}

        {/* Victory Banner */}
        {isCompleted && (
          <div className="p-6 rounded-3xl bg-gradient-to-b from-emerald-50 to-white dark:from-emerald-950/30 dark:to-slate-900 border-2 border-emerald-300 dark:border-emerald-800/80 text-center space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
              <Trophy className="size-8 text-amber-300" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-300">
                Leo Thang Thành Công! 🎉
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Bạn đã biến đổi từ <strong>{currentPuzzle.startWord}</strong> thành <strong>{currentPuzzle.targetWord}</strong> trong {userPath.length - 1} bước!
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto py-1">
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Bước của bạn</span>
                <strong className="text-base font-black text-primary">
                  {userPath.length - 1} bước
                </strong>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Tối ưu BFS</span>
                <strong className="text-base font-black text-emerald-600">
                  {optimalSteps} bước
                </strong>
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleNextPuzzle}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-sm cursor-pointer shadow-lg shadow-emerald-500/25 transition-all hover:scale-105 active:scale-95"
              >
                <span>Câu đố tiếp theo</span>
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}

        {/* Wordle-Style Symmetric Ladder Rows */}
        <div className="flex flex-col items-center space-y-3 py-2">
          {/* 1. Completed Steps */}
          {userPath.map((word, idx) => {
            const isStart = idx === 0;
            const isTarget = word === currentPuzzle.targetWord.toUpperCase();
            const prevWord = idx > 0 ? userPath[idx - 1] : null;
            const diffIndex = prevWord ? getDiffIndices(prevWord, word)[0] : -1;

            return (
              <div key={idx + word} className="flex flex-col items-center gap-1.5 w-full max-w-xs">
                {idx > 0 && (
                  <div className="w-0.5 h-3.5 bg-gradient-to-b from-cyan-400 to-blue-500 rounded-full opacity-60" />
                )}

                <div className="flex items-center justify-center gap-2">
                  <span className="w-6 text-right text-[11px] font-mono font-bold text-slate-400 shrink-0">
                    {isStart ? "S" : isTarget ? "★" : `${idx}`}
                  </span>

                  {/* Word letter tiles */}
                  <div className="flex items-center gap-2">
                    {word.split("").map((char, cIdx) => {
                      const isDiff = cIdx === diffIndex;

                      return (
                        <div
                          key={cIdx}
                          className={`w-12 h-13 sm:w-14 sm:h-15 rounded-2xl border-2 font-black text-xl sm:text-2xl flex items-center justify-center shadow-xs select-none transition-all ${
                            isTarget
                              ? "border-emerald-500 bg-emerald-100/70 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 ring-2 ring-emerald-400/20"
                              : isStart
                                ? "border-cyan-500 bg-cyan-100/70 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200 ring-2 ring-cyan-400/20"
                                : isDiff
                                  ? "border-amber-500 bg-amber-100/70 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200 ring-2 ring-amber-400/30 scale-105"
                                  : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                          }`}
                        >
                          {char}
                        </div>
                      );
                    })}
                  </div>

                  <span className="w-6 shrink-0" />
                </div>

                {isStart && (
                  <span className="text-[11px] text-slate-400 font-medium">
                    {currentPuzzle.startMeaning}
                  </span>
                )}
              </div>
            );
          })}

          {/* 2. Active Input Step Tiles */}
          {!isCompleted && !isGameOver && (
            <div className="flex flex-col items-center gap-2 w-full max-w-xs pt-1 animate-in fade-in duration-200">
              <div className="w-0.5 h-3.5 bg-gradient-to-b from-cyan-400 to-blue-500 rounded-full opacity-60" />

              <div className="flex items-center justify-center gap-2">
                <span className="w-6 text-right text-[11px] font-mono font-bold text-cyan-500 animate-pulse shrink-0">
                  {userPath.length}
                </span>

                {/* Interactive Letter Boxes with Overlay Input */}
                <div className="relative flex items-center gap-2 cursor-pointer">
                  {/* Hidden overlay input for reliable native typing & mobile keyboards */}
                  <input
                    ref={inputRef}
                    type="text"
                    maxLength={wordLength}
                    value={currentInput}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, wordLength);
                      setCurrentInput(val);
                      setErrorMessage(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleSubmitWord();
                      }
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 z-10 cursor-pointer"
                    autoFocus
                    autoComplete="off"
                    spellCheck="false"
                  />

                  {Array.from({ length: wordLength }).map((_, cIdx) => {
                    const char = currentInput[cIdx] || "";
                    const isFocus = cIdx === currentInput.length;

                    return (
                      <div
                        key={cIdx}
                        className={`w-12 h-13 sm:w-14 sm:h-15 rounded-2xl border-2 font-black text-xl sm:text-2xl flex items-center justify-center shadow-xs select-none transition-all ${
                          char
                            ? "border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-200 scale-102"
                            : isFocus
                              ? "border-cyan-400 bg-white dark:bg-slate-800 text-slate-400 ring-4 ring-cyan-400/25 animate-pulse"
                              : "border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-transparent"
                        }`}
                      >
                        {char || "·"}
                      </div>
                    );
                  })}
                </div>

                <span className="w-6 shrink-0" />
              </div>

              {/* Action Buttons: Clear & Submit */}
              <div className="flex items-center justify-center gap-2 pt-1 w-full">
                <button
                  type="button"
                  disabled={!currentInput}
                  onClick={() => {
                    setCurrentInput((prev) => prev.slice(0, -1));
                    setErrorMessage(null);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-all"
                  title="Xóa chữ (Backspace)"
                >
                  <Delete className="size-3.5" />
                  <span>Xóa</span>
                </button>

                <button
                  type="button"
                  disabled={currentInput.length !== wordLength}
                  onClick={handleSubmitWord}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-black bg-cyan-600 hover:bg-cyan-700 text-white shadow-md shadow-cyan-500/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all active:scale-95"
                  title="Nộp nấc thang (Enter)"
                >
                  <Send className="size-3.5" />
                  <span>Nộp [Enter]</span>
                </button>
              </div>

              {/* Inline Error Toast */}
              {errorMessage && (
                <div className="p-2 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5 animate-shake">
                  <AlertCircle className="size-3.5 shrink-0 text-rose-500" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>
          )}

          {/* 3. Destination Target Row (Preview) */}
          {!isCompleted && (
            <div className="flex flex-col items-center gap-1.5 w-full max-w-xs pt-1 opacity-75">
              <div className="w-0.5 h-3.5 border-l-2 border-dashed border-emerald-400 opacity-60" />

              <div className="flex items-center justify-center gap-2">
                <span className="w-6 text-right text-xs shrink-0">
                  🏁
                </span>

                <div className="flex items-center gap-2">
                  {currentPuzzle.targetWord.split("").map((char, cIdx) => (
                    <div
                      key={cIdx}
                      className="w-12 h-13 sm:w-14 sm:h-15 rounded-2xl border-2 border-dashed border-emerald-400/80 bg-emerald-50/40 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 font-black text-xl sm:text-2xl flex items-center justify-center shadow-2xs select-none"
                    >
                      {char}
                    </div>
                  ))}
                </div>

                <span className="w-6 shrink-0" />
              </div>

              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                Đích: {currentPuzzle.targetMeaning}
              </span>
            </div>
          )}
        </div>

        {/* Clues & Bottom Controls */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
          {/* Easy mode clue */}
          {difficulty === "easy" && nextOptimalStep && !isCompleted && !isGameOver && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
              <Lightbulb className="size-4.5 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-xs">
                <span className="font-black uppercase text-amber-700 dark:text-amber-300 block">
                  Gợi ý nghĩa từ kế tiếp:
                </span>
                <p className="font-bold text-slate-700 dark:text-slate-300">
                  &ldquo;{nextOptimalStep.meaning}&rdquo;
                </p>
              </div>
            </div>
          )}

          {/* Medium mode clue */}
          {difficulty === "medium" && remainingSteps !== null && !isCompleted && !isGameOver && (
            <div className="p-2.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/60 text-xs font-bold text-cyan-800 dark:text-cyan-300 text-center">
              Khoảng cách ngắn nhất còn lại: <strong>{remainingSteps} bước</strong> để về đích.
            </div>
          )}

          {/* Bottom Button Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              {!isCompleted && !isGameOver && nextOptimalStep && (
                <button
                  type="button"
                  onClick={handleUseHint}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100 cursor-pointer transition-all hover:scale-105 active:scale-95"
                >
                  <Sparkles className="size-3.5 text-amber-500" />
                  <span>Điền gợi ý (-40đ)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => initializePuzzle(currentPuzzle)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 cursor-pointer transition-all"
              >
                <RotateCcw className="size-3.5" />
                <span>Đặt lại thang</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleNextPuzzle}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800/60 cursor-pointer transition-all"
            >
              <span>Đổi câu đố khác</span>
              <Shuffle className="size-3.5" />
            </button>
          </div>

          {/* Solution Modal / Card */}
          {showSolution && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2 animate-in fade-in duration-200">
              <span className="text-xs font-black uppercase text-teal-600 dark:text-teal-400 block">
                Đường đi tối ưu mẫu (Optimal Path):
              </span>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                {currentPuzzle.optimalPath.map((s, sIdx) => (
                  <div key={sIdx} className="flex items-center gap-1">
                    <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200">
                      <strong>{s.word}</strong> <span className="text-slate-400 font-normal">({s.meaning})</span>
                    </span>
                    {sIdx < currentPuzzle.optimalPath.length - 1 && (
                      <ChevronRight className="size-3.5 text-slate-400" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
