import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

// Chữ giao diện nằm ngay trong từng màn hình, next-intl chỉ lo phần đường dẫn.
export default getRequestConfig(async () => ({ locale: routing.defaultLocale, messages: {} }));
