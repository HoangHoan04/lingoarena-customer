import { SITE_NAME, absUrl } from "@/lib/seo";

/** Dữ liệu có cấu trúc cho công cụ tìm kiếm. Ký tự `<` được mã hóa để nội dung không thoát ra khỏi thẻ script. */
export function JsonLd({ data }: { data: object | object[] }) {
  const graph = Array.isArray(data) ? data : [data];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") }} />;
}

export const ORG_ID = `${absUrl("/")}#org`;
export const orgRef = { "@type": "EducationalOrganization", "@id": ORG_ID, name: SITE_NAME, url: absUrl("/") };

export type Crumb = [name: string, path: string];
export const crumbsLd = (items: Crumb[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absUrl(path) })),
});
