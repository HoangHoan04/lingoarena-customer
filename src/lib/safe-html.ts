const TAGS = new Set("P,BR,B,STRONG,I,EM,U,S,MARK,H2,H3,H4,UL,OL,LI,BLOCKQUOTE,TABLE,THEAD,TBODY,TR,TH,TD,A,IMG,SPAN,DIV,CODE,PRE,HR,SUB,SUP".split(","));
const DROP = new Set("SCRIPT,STYLE,IFRAME,OBJECT,EMBED,FORM,TEMPLATE,SVG,MATH,LINK,META,NOSCRIPT".split(","));
const okUrl = (u: string) => /^(https?:|mailto:|\/(?!\/)|#)/i.test(u.trim());

/** Chỉ giữ thẻ định dạng và liên kết an toàn trong nội dung soạn từ trang quản trị. Chạy ở trình duyệt. */
export function safeHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const walk = (el: Element) => {
    for (const c of [...el.children]) {
      if (DROP.has(c.tagName.toUpperCase())) {
        c.remove();
        continue;
      }
      walk(c);
      if (!TAGS.has(c.tagName)) {
        c.replaceWith(...c.childNodes);
        continue;
      }
      for (const a of [...c.attributes]) {
        const keep = (c.tagName === "A" && a.name === "href" && okUrl(a.value)) || (c.tagName === "IMG" && ((a.name === "src" && okUrl(a.value)) || a.name === "alt")) || a.name === "colspan" || a.name === "rowspan";
        if (!keep) c.removeAttribute(a.name);
      }
      if (c.tagName === "A") {
        c.setAttribute("target", "_blank");
        c.setAttribute("rel", "noreferrer");
      }
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}
