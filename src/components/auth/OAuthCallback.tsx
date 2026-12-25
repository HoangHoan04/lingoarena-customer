"use client";

import { Btn, H1, Notice, P, RouteLine } from "@/components/kit";
import { Link, useRouter } from "@/i18n/routing";
import { learnApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { CircleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthFrame } from "./AuthFrame";
import { safeRedirect } from "./redirect";
import { REDIRECT_KEY } from "./SocialLogin";

/** AuthInitializer đọc token trên địa chỉ và mở phiên; trang này chờ kết quả rồi chuyển tiếp. */
export function OAuthCallback() {
  const router = useRouter();
  const authed = useAuthStore((s) => s.isAuthenticated);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!authed) {
      const t = setTimeout(() => setFailed(true), 12_000);
      return () => clearTimeout(t);
    }
    const saved = sessionStorage.getItem(REDIRECT_KEY);
    sessionStorage.removeItem(REDIRECT_KEY);
    let alive = true;
    learnApi
      .myCourses()
      .then((c) => (c.length ? safeRedirect(saved) : saved?.startsWith("/start") ? saved : "/start/language"))
      .catch(() => safeRedirect(saved))
      .then((to) => alive && router.replace(to));
    return () => {
      alive = false;
    };
  }, [authed, router]);

  return (
    <AuthFrame side="login">
      {failed ? (
        <>
          <H1>Chưa nối được tài khoản</H1>
          <Notice tone="bad" icon={CircleAlert}>
            Google chưa gửi đủ thông tin đăng nhập, hoặc phiên đã hết hạn.
          </Notice>
          <Btn href="/login">Thử lại</Btn>
        </>
      ) : (
        <>
          <H1>Đang nối tài khoản Google</H1>
          <RouteLine total={3} current={1} />
          <P>Chỉ mất vài giây. Đừng đóng trang này.</P>
          <Link href="/login" className="text-brand font-semibold text-[15px]">
            Quay lại đăng nhập
          </Link>
        </>
      )}
    </AuthFrame>
  );
}
