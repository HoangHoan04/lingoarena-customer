import type { Level } from "./engine";

/** Từ tiếng Anh 3 và 4 chữ cái, dùng cho Nấc thang từ và để máy đáp ở trò Nối chữ. */
export const SHORT_WORDS = new Set(
  `
  act age ago aim air all and ant any arm art ash ask ate bad bag ban bar bat bay bed bee beg bet bid big bin bit bog box boy bud bun bus but buy cab
  can cap car cat cob cod cog con cop cot cow cry cup cut dad dam day den dew did dig dim dip dog dot dry due dug ear eat egg ego elk end era eve eye
  fan far fat fed fee few fig fit fix fly fog for fox fry fun fur gap gas gem get gut guy had ham has hat hay hem hen her hey him hip his hit hog hop
  hot how hub hug hum hut ice ill ink inn ion its jam jar jaw jay job jog joy jug key kid kin kit lab lad lag lap law lay led leg let lid lie lip lit
  log lot low mad man map mat may men met mud mug net new nod not now nut oak oar odd off oil old one opt our out owl own pan pay pea peg pen pet pie
  pig pin pit ply pod pot pro pub pup put rag ram ran rap rat raw ray red rib rid rig rim rip rod row rub rug run rut rye sad sag sap sat saw say sea
  see set sew she shy sin sip sir sit six ski sky sly son sow soy spy sub sue sum sun tab tag tan tap tar tax tea tee ten the tie tin tip toe ton top
  toy try tub tug two urn use van vat vet via war was wax way web wet who why wig win wit woe won yak yam yap yes yet yew you zip zoo
  able ache acid acre aged aide airs ally alps also alto amid anew apex arch area army arts aunt auto avid away baby back bail bait bake bald bale ball
  band bane bang bank bare bark barn base bass bath bats bead beak beam bean bear beat beef been beer bees bell belt bend bent best beta bets bias bike
  bill bind bird bite bits blew blot blow blue boar boat body boil bold bolt bomb bond bone book boom boot bore born boss both bowl boys bulk bull bump
  burn bury bush busy cafe cage cake call calm came camp cane cape card care cars cart case cash cast cats cave cell chat chef chin chip chop cite city
  clap clay clip clog club clue coal coat code coin cold colt comb come cone cook cool cope copy cord core cork corn cost cosy coup cove crab cram crew
  crop crow cure curl cute dare dark dart data date dawn days dead deaf deal dear debt deck deed deem deep deer demo dent desk dial dice died diet dirt
  disc dish disk dive dock doll dome done doom door dose dots dove down drag draw drew drop drum dual duck dues duke dull dumb dump dune dust duty each
  earl earn ears ease east easy eats echo edge edit eggs else envy epic even ever evil exam exit eyed eyes face fact fade fail fair fake fall fame fans
  fare farm fast fate fear feat feed feel fees feet fell felt file fill film find fine fire firm fish fist fits five flag flat flaw flew flip flow foam
  foil fold folk fond food fool foot ford fork form fort foul four fowl free frog from fuel full fume fund fury fuse gain game gang gate gave gaze gear
  gift girl give glad glen glow glue goad goal goat goes gold golf gone good gown grab gram gray grew grid grin grip grow gulf guru hail hair half hall
  halt hand hang hard hare harm hate have hawk head heal heap hear heat heel heir held help herb herd here hero hide high hike hill hint hire hiss hits
  hold hole holy home hood hook hope horn hose host hour huge hull hung hunt hurt icon idea idle inch into iron isle item jack jail jars jaws jazz jean
  jeep join joke jump june jury just keen keep kept kick kids kind king kiss kite knee knew knit knot know lace lack lady laid lake lamb lamp land lane
  last late lava lawn laws lead leaf leak lean leap left lend lens less liar lick lies life lift like lime line link lion lips list live load loaf loan
  lock loft logo long look loom loop lord lose loss lost loud love luck lump lung lush made maid mail main make male mall malt mane many maps mark mars
  mask mass mate math maze meal mean meat meet melt memo mend menu mess mild mile milk mill mind mine mint miss mist moan moat mock mode mold mole mood
  moon moor more moss most move much mule must mute nail name navy near neat neck need nest news next nice nine node noon nose note oaks oath obey odds
  oily once ones only onto open oral over owed owes owls pace pack page paid pain pair pale palm pane park part pass past path pave peak peal pear peel
  peer pest pets pick pile pill pine pink pint pipe pity plan play plea plot plug plum poem poet poke pole poll pond pool poor pork port pose post pour
  pray pull pump pure push race rack raid rail rain rake ramp rang rank rare rash rate rays read real reap rear reed reel rely rent rest rice rich ride
  ring ripe rise risk road roar robe rock rode role roll roof room root rope rose rout rows rude ruin rule rush rust safe sage said sail sake sale salt
  same sand sane sang sank save seal seam seat seed seek seem seen self sell send sent shed shin ship shoe shop shot show shut sick side sign silk silo
  sink site size skin skip slap slid slim slip slot slow snap snow soak soap soar sock sofa soft soil sold sole solo some song soon sore soul soup sour
  span spin spit spot star stay stem step stew stir stop such suit sure swan swap swim tail tale talk tall tame tank tape task team tear tell tent term
  test text than that them then they thin this thou tide tidy tied tier ties tile till time tiny tips tire toad toll tone took tool tops tore torn toss
  tour town trap tray tree trim trip true tube tuck tune turn twin type unit upon urge used user vain vale vary vast veil vein vent verb very vest veto
  vice view vine visa void volt vote wade wage wait wake walk wall wand want ward warm warn wars wash wasp wave ways weak wear weed week weep well went
  were west what when whom wide wife wild will wind wine wing wink wipe wire wise wish with woke wolf wood wool word wore work worm worn wrap yard yarn
  year yell yoga your zero zone
`
    .trim()
    .split(/\s+/),
);

/** [từ đầu, nghĩa, từ cuối, nghĩa]. Mọi cặp đều có đường đi trong danh sách trên. */
export const LADDERS: Record<Level, [string, string, string, string][]> = {
  easy: [
    ["hat", "cái mũ", "cap", "mũ lưỡi trai"],
    ["car", "ô tô", "van", "xe tải nhỏ"],
    ["bag", "cái túi", "box", "cái hộp"],
    ["map", "bản đồ", "car", "ô tô"],
    ["cat", "con mèo", "dog", "con chó"],
    ["boy", "cậu bé", "man", "người đàn ông"],
    ["red", "màu đỏ", "bus", "xe buýt"],
    ["pig", "con lợn", "hen", "gà mái"],
    ["big", "to", "toy", "đồ chơi"],
    ["deer", "con hươu", "bear", "con gấu"],
    ["milk", "sữa", "wine", "rượu vang"],
    ["rice", "cơm", "cake", "bánh ngọt"],
  ],
  normal: [
    ["cab", "xe taxi", "bus", "xe buýt"],
    ["sun", "mặt trời", "hot", "nóng"],
    ["pen", "cái bút", "cup", "cái cốc"],
    ["cold", "lạnh", "warm", "ấm"],
    ["book", "sách", "word", "từ"],
    ["love", "yêu", "hate", "ghét"],
    ["gold", "vàng", "coin", "đồng xu"],
    ["rock", "đá", "sand", "cát"],
    ["sea", "biển", "bay", "vịnh"],
    ["day", "ngày", "sun", "mặt trời"],
    ["park", "công viên", "lake", "cái hồ"],
    ["cat", "con mèo", "dog", "con chó"],
    ["milk", "sữa", "wine", "rượu vang"],
  ],
  hard: [
    ["head", "cái đầu", "tail", "cái đuôi"],
    ["boat", "thuyền", "ship", "tàu thủy"],
    ["lamp", "cái đèn", "fire", "ngọn lửa"],
    ["foot", "bàn chân", "ball", "quả bóng"],
    ["rain", "mưa", "wind", "gió"],
    ["hand", "bàn tay", "foot", "bàn chân"],
    ["moon", "mặt trăng", "star", "ngôi sao"],
    ["fish", "cá", "meat", "thịt"],
    ["home", "nhà", "town", "thị trấn"],
    ["wet", "ướt", "dry", "khô"],
    ["key", "chìa khóa", "box", "cái hộp"],
    ["nose", "cái mũi", "face", "khuôn mặt"],
    ["lake", "cái hồ", "boat", "con thuyền"],
  ],
};

const next = (w: string) => {
  const out: string[] = [];
  for (let i = 0; i < w.length; i++)
    for (const c of "abcdefghijklmnopqrstuvwxyz") {
      const x = w.slice(0, i) + c + w.slice(i + 1);
      if (x !== w && SHORT_WORDS.has(x)) out.push(x);
    }
  return out;
};

/** Đường ngắn nhất từ `from` đến `to`, kể cả hai đầu. */
export function ladderPath(from: string, to: string): string[] | null {
  const prev = new Map<string, string | null>([[from, null]]);
  const queue = [from];
  while (queue.length) {
    const w = queue.shift()!;
    if (w === to) {
      const path: string[] = [];
      for (let x: string | null = w; x; x = prev.get(x) ?? null) path.unshift(x);
      return path;
    }
    for (const x of next(w))
      if (!prev.has(x)) {
        prev.set(x, w);
        queue.push(x);
      }
  }
  return null;
}
