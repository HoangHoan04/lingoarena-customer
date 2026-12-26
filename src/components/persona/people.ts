/** Các nhân vật có sẵn trong thư mục `public/characters`. Mã là tên tệp mô hình. */
export type Person = { id: string; gender: "FEMALE" | "MALE"; look: string };

export const PEOPLE: Person[] = [
  { id: "Female_Adult_05", gender: "FEMALE", look: "Tóc nâu ngang vai, vest hồng" },
  { id: "Female_Adult_11", gender: "FEMALE", look: "Tóc đen búi, áo len" },
  { id: "Female_Adult_13", gender: "FEMALE", look: "Tóc vàng ngắn, áo vest" },
  { id: "Business_Female_01", gender: "FEMALE", look: "Tóc đen ngắn, đồ công sở" },
  { id: "Female_Adult_15", gender: "FEMALE", look: "Tóc nâu đỏ dài, sơ mi" },
  { id: "Female_Adult_08", gender: "FEMALE", look: "Tóc nâu dài, áo thun in hình" },
  { id: "Female_Adult_03", gender: "FEMALE", look: "Tóc đen dài, áo hai dây" },
  { id: "Female_Adult_06", gender: "FEMALE", look: "Khăn trùm trắng" },
  { id: "Business_Female_02", gender: "FEMALE", look: "Trung niên, đeo kính" },
  { id: "Chef_Female_01", gender: "FEMALE", look: "Đầu bếp" },
  { id: "Male_Adult_08", gender: "MALE", look: "Tóc nâu ngắn, sơ mi xanh" },
  { id: "Male_Adult_10", gender: "MALE", look: "Tóc đen, áo khoác đỏ" },
  { id: "Business_Male_02", gender: "MALE", look: "Tóc đen, vest và cà vạt" },
  { id: "Business_Male_05", gender: "MALE", look: "Tóc ngắn, vest đen" },
  { id: "Business_Male_06", gender: "MALE", look: "Tóc nâu, sơ mi trắng" },
  { id: "Male_Adult_02", gender: "MALE", look: "Tóc nâu xoăn, áo len" },
  { id: "Male_Adult_12", gender: "MALE", look: "Tóc rất ngắn, áo bò" },
  { id: "Male_Adult_03", gender: "MALE", look: "Lớn tuổi, tóc bạc" },
  { id: "Medical_Male_03", gender: "MALE", look: "Bác sĩ" },
];

export type PersonScene = "studio" | "warm" | "class";
export type PersonLook = { id: string; glasses: boolean; headset: boolean; scene: PersonScene };

/** Mã nhân vật hoạt hình của bản cũ, đổi sang người gần giống nhất. */
const OLD: Record<string, string> = {
  "yuki-sarah": "Female_Adult_05",
  "kaito-david": "Business_Male_02",
  "duo-mascot": "Female_Adult_11",
  "hana-emma": "Female_Adult_13",
  "ren-james": "Male_Adult_08",
};

/** Đọc chuỗi lưu ở máy chủ, ví dụ `Female_Adult_05+glasses+warm`. Không nhận ra thì trả về null. */
export function parseLook(value?: string | null): PersonLook | null {
  const [name = "", ...marks] = (value || "").split("+");
  const id = OLD[name] || name;
  if (!PEOPLE.some((p) => p.id === id)) return null;
  return {
    id,
    glasses: marks.includes("glasses"),
    headset: marks.includes("headset"),
    scene: marks.includes("warm") ? "warm" : marks.includes("class") ? "class" : "studio",
  };
}

export const formatLook = (look: PersonLook) =>
  [look.id, look.glasses && "glasses", look.headset && "headset", look.scene !== "studio" && look.scene]
    .filter(Boolean)
    .join("+");

/** Người mặc định khi nhân vật chưa chọn hình 3D. */
export const defaultLook = (gender?: string | null): PersonLook => ({
  id: gender === "MALE" ? "Male_Adult_08" : "Female_Adult_05",
  glasses: false,
  headset: false,
  scene: "studio",
});
