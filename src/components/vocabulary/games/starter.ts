import { hasHan } from "@/lib/lang";
import type { VocabDeck, VocabWord } from "@/types/vocabulary";

/** Bộ có sẵn trong ứng dụng, để vào là chơi được ngay kể cả khi chưa chọn bộ thẻ hoặc chưa đăng nhập. */
export const STARTER = "tu-khoi-dong";
export const STARTER_ZH = "tu-khoi-dong-tieng-trung";

type Row = [word: string, reading: string, meaning: string, example: string, translation: string];

const EN: Row[] = [
  ["passport", "ˈpæspɔːrt", "hộ chiếu", "Please show your passport at the gate.", "Vui lòng xuất trình hộ chiếu ở cửa."],
  ["ticket", "ˈtɪkɪt", "vé", "I bought a ticket to Hanoi.", "Tôi đã mua một vé đi Hà Nội."],
  ["hotel", "hoʊˈtel", "khách sạn", "Our hotel is near the beach.", "Khách sạn của chúng tôi ở gần bãi biển."],
  ["airport", "ˈerpɔːrt", "sân bay", "The airport is very busy today.", "Hôm nay sân bay rất đông."],
  ["luggage", "ˈlʌɡɪdʒ", "hành lý", "Keep your luggage with you.", "Hãy giữ hành lý bên mình."],
  ["delay", "dɪˈleɪ", "sự trễ, hoãn", "There is a delay of two hours.", "Chuyến đi bị hoãn hai tiếng."],
  ["arrival", "əˈraɪvl", "sự đến nơi", "Our arrival is at nine.", "Chúng tôi đến nơi lúc chín giờ."],
  ["departure", "dɪˈpɑːrtʃər", "giờ khởi hành", "Check your departure time again.", "Hãy xem lại giờ khởi hành của bạn."],
  ["map", "mæp", "bản đồ", "This map shows every street.", "Bản đồ này có mọi con đường."],
  ["train", "treɪn", "tàu hỏa", "The train leaves at seven.", "Tàu rời ga lúc bảy giờ."],
  ["plane", "pleɪn", "máy bay", "The plane lands in ten minutes.", "Máy bay hạ cánh sau mười phút nữa."],
  ["station", "ˈsteɪʃn", "nhà ga", "Meet me at the station.", "Gặp tôi ở nhà ga nhé."],
  ["beach", "biːtʃ", "bãi biển", "We walked along the beach.", "Chúng tôi đi dọc bãi biển."],
  ["island", "ˈaɪlənd", "hòn đảo", "The island is small and quiet.", "Hòn đảo nhỏ và yên tĩnh."],
  ["river", "ˈrɪvər", "dòng sông", "They swim in the river.", "Họ bơi ở sông."],
  ["mountain", "ˈmaʊntn", "ngọn núi", "The mountain is covered in snow.", "Ngọn núi phủ đầy tuyết."],
  ["street", "striːt", "con đường, phố", "The street is full of people.", "Con phố đầy người."],
  ["bridge", "brɪdʒ", "cây cầu", "Cross the bridge and turn left.", "Đi qua cầu rồi rẽ trái."],
  ["market", "ˈmɑːrkɪt", "chợ", "The market opens early.", "Chợ mở cửa sớm."],
  ["museum", "mjuˈziːəm", "bảo tàng", "The museum is free on Sunday.", "Bảo tàng miễn phí vào Chủ nhật."],
  ["breakfast", "ˈbrekfəst", "bữa sáng", "Breakfast is ready at six.", "Bữa sáng có lúc sáu giờ."],
  ["dinner", "ˈdɪnər", "bữa tối", "We had dinner by the sea.", "Chúng tôi ăn tối bên bờ biển."],
  ["water", "ˈwɔːtər", "nước", "Can I have some water?", "Cho tôi xin chút nước được không?"],
  ["bread", "bred", "bánh mì", "She buys fresh bread every day.", "Cô ấy mua bánh mì mới mỗi ngày."],
  ["coffee", "ˈkɔːfi", "cà phê", "He drinks coffee without sugar.", "Anh ấy uống cà phê không đường."],
  ["kitchen", "ˈkɪtʃɪn", "nhà bếp", "My mother is in the kitchen.", "Mẹ tôi đang ở trong bếp."],
  ["window", "ˈwɪndoʊ", "cửa sổ", "Please open the window.", "Làm ơn mở cửa sổ."],
  ["garden", "ˈɡɑːrdn", "khu vườn", "The children play in the garden.", "Bọn trẻ chơi trong vườn."],
  ["family", "ˈfæməli", "gia đình", "My family lives in Hue.", "Gia đình tôi sống ở Huế."],
  ["friend", "frend", "bạn bè", "She is my best friend.", "Cô ấy là bạn thân nhất của tôi."],
  ["teacher", "ˈtiːtʃər", "giáo viên", "Our teacher is very kind.", "Giáo viên của chúng tôi rất tốt bụng."],
  ["student", "ˈstuːdnt", "học sinh", "Every student has a book.", "Học sinh nào cũng có một cuốn sách."],
  ["morning", "ˈmɔːrnɪŋ", "buổi sáng", "I run every morning.", "Tôi chạy bộ mỗi sáng."],
  ["evening", "ˈiːvnɪŋ", "buổi tối", "We read in the evening.", "Chúng tôi đọc sách vào buổi tối."],
  ["weather", "ˈweðər", "thời tiết", "The weather is nice today.", "Hôm nay thời tiết đẹp."],
  ["music", "ˈmjuːzɪk", "âm nhạc", "They listen to music at work.", "Họ nghe nhạc khi làm việc."],
  ["doctor", "ˈdɑːktər", "bác sĩ", "You should see a doctor.", "Bạn nên đi khám bác sĩ."],
  ["money", "ˈmʌni", "tiền", "He saves money every month.", "Anh ấy tiết kiệm tiền mỗi tháng."],
  ["seat", "siːt", "chỗ ngồi", "Is this seat free?", "Chỗ này còn trống không?"],
  ["exit", "ˈeksɪt", "lối ra", "The exit is on your right.", "Lối ra ở bên phải bạn."],
];

const ZH: Row[] = [
  ["你好", "nǐ hǎo", "xin chào", "你好，我是小明。", "Xin chào, tôi là Tiểu Minh."],
  ["谢谢", "xièxie", "cảm ơn", "谢谢你的帮助。", "Cảm ơn bạn đã giúp đỡ."],
  ["再见", "zàijiàn", "tạm biệt", "老师，再见！", "Tạm biệt thầy cô!"],
  ["老师", "lǎoshī", "giáo viên", "他是我的老师。", "Thầy ấy là giáo viên của tôi."],
  ["学生", "xuésheng", "học sinh", "我是学生。", "Tôi là học sinh."],
  ["朋友", "péngyou", "bạn bè", "她是我的朋友。", "Cô ấy là bạn của tôi."],
  ["爸爸", "bàba", "bố", "我爸爸在家。", "Bố tôi ở nhà."],
  ["妈妈", "māma", "mẹ", "妈妈在做饭。", "Mẹ đang nấu cơm."],
  ["学校", "xuéxiào", "trường học", "学校很大。", "Trường học rất to."],
  ["医院", "yīyuàn", "bệnh viện", "他在医院工作。", "Anh ấy làm việc ở bệnh viện."],
  ["商店", "shāngdiàn", "cửa hàng", "商店几点开门？", "Cửa hàng mở cửa lúc mấy giờ?"],
  ["中国", "Zhōngguó", "Trung Quốc", "我想去中国。", "Tôi muốn đi Trung Quốc."],
  ["今天", "jīntiān", "hôm nay", "今天很冷。", "Hôm nay rất lạnh."],
  ["明天", "míngtiān", "ngày mai", "我们明天见。", "Ngày mai chúng ta gặp nhau."],
  ["苹果", "píngguǒ", "quả táo", "我喜欢吃苹果。", "Tôi thích ăn táo."],
  ["米饭", "mǐfàn", "cơm", "我想吃米饭。", "Tôi muốn ăn cơm."],
  ["水", "shuǐ", "nước", "请给我一杯水。", "Cho tôi một cốc nước."],
  ["茶", "chá", "trà", "你喝茶吗？", "Bạn uống trà không?"],
  ["书", "shū", "sách", "这是谁的书？", "Đây là sách của ai?"],
  ["猫", "māo", "con mèo", "她有一只猫。", "Cô ấy có một con mèo."],
  ["狗", "gǒu", "con chó", "那只狗很小。", "Con chó kia rất nhỏ."],
  ["电影", "diànyǐng", "phim", "我们去看电影吧。", "Chúng ta đi xem phim đi."],
  ["飞机", "fēijī", "máy bay", "他坐飞机来。", "Anh ấy đến bằng máy bay."],
  ["天气", "tiānqì", "thời tiết", "今天天气很好。", "Hôm nay thời tiết rất đẹp."],
];

const make = (rows: Row[], pre: string): VocabWord[] =>
  rows.map(([headword, ipaUs, meaningVi, exampleEn, exampleVi], i) => ({
    id: `${pre}-${i}`,
    headword,
    ipaUs,
    meaningVi,
    exampleEn,
    exampleVi,
    partOfSpeech: "",
    definitionEn: "",
  }));

export const STARTER_WORDS = make(EN, "sd");
export const STARTER_ZH_WORDS = make(ZH, "sdz");
export const starterFor = (words: VocabWord[]) => (words.length && words.every((w) => hasHan(w.headword)) ? STARTER_ZH_WORDS : STARTER_WORDS);

export const STARTER_DECKS: Record<string, VocabDeck> = {
  [STARTER]: { id: STARTER, slug: STARTER, title: "Từ khởi động", itemCount: EN.length, estimatedMinutes: 0, words: STARTER_WORDS },
  [STARTER_ZH]: { id: STARTER_ZH, slug: STARTER_ZH, title: "Từ khởi động tiếng Trung", itemCount: ZH.length, estimatedMinutes: 0, words: STARTER_ZH_WORDS },
};
