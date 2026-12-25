/** Địa chỉ công khai của trang (đặt NEXT_PUBLIC_SITE_URL khi build production). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:2504").replace(/\/$/, "");

/** Email hỗ trợ hiển thị trên trang (đặt NEXT_PUBLIC_SUPPORT_EMAIL). */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@lingoarena.vn";

/** Tên đơn vị vận hành hiển thị trong trang pháp lý (đặt NEXT_PUBLIC_OPERATOR_NAME). */
export const OPERATOR_NAME = process.env.NEXT_PUBLIC_OPERATOR_NAME || "LingoArena";

/** Ngày cập nhật gần nhất của các trang pháp lý. */
export const LEGAL_UPDATED_AT = "26/12/2026";
