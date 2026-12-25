/** Địa chỉ máy chủ thời gian thực: cùng gốc với API, bỏ phần /api. */
export const getSocketUrl = () => (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4300/api").replace(/\/api\/?$/, "");
