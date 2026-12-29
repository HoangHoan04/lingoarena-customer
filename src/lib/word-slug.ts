/** Cùng quy tắc với API: "ice cream" thành "ice-cream", "o'clock" thành "oclock". Chữ Hán thì trả chuỗi rỗng. */
export const wordSlug = (word: string) =>
  /^[\x20-\x7e’]+$/.test(word)
    ? word
        .toLowerCase()
        .replace(/['’.]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
    : "";

/** Trang của một từ trong từ điển: từ tiếng Anh có địa chỉ đọc được, từ khác mở theo mã. */
export const wordHref = (w: { id: string; headword?: string | null }) => {
  const slug = wordSlug(w.headword ?? "");
  return slug ? `/tu-vung/${slug}` : `/vocabulary/words/${w.id}`;
};
