"use client";

import { Btn, errorMessage, Field, H1, Notice } from "@/components/kit";
import { useAuth } from "@/hooks/useAuth";
import { Link, useRouter } from "@/i18n/routing";
import { CircleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { AuthFrame } from "./AuthFrame";
import { rememberSession, safeRedirect } from "./redirect";
import { SocialLogin } from "./SocialLogin";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));
  const { login, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<{ text: string; credentials: boolean } | null>(null);
  const pw = useRef<HTMLInputElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      rememberSession(remember);
      await login(email.trim(), password);
      router.replace(redirect);
    } catch (err) {
      const status = (err as { status?: number }).status;
      const credentials = status === 400 || status === 401 || status === 404;
      setError({
        credentials,
        text:
          status === 429
            ? "Bạn thử sai nhiều lần. Đợi vài phút rồi thử lại."
            : credentials
              ? "Email hoặc mật khẩu chưa đúng. Kiểm tra lại hoặc đặt mật khẩu mới."
              : errorMessage(err),
      });
      pw.current?.focus();
    }
  };

  return (
    <AuthFrame side="login">
      <H1>Đăng nhập</H1>
      {error && (
        <div role="alert">
          <Notice tone="bad" icon={CircleAlert}>
            {error.text}
          </Notice>
        </div>
      )}
      <SocialLogin redirect={redirect} />
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Field
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          ref={pw}
          label="Mật khẩu"
          type="password"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(null);
          }}
          error={error?.credentials ? "Mật khẩu không khớp với email này" : null}
        />
        <div className="flex items-center justify-between flex-wrap gap-2">
          <label className="flex items-center gap-2.5 h-11 text-[15px] cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="size-5 flex-none accent-brand"
            />
            Ghi nhớ trên máy này
          </label>
          <Link href="/forgot-password" className="flex items-center h-11 text-[15px] font-semibold text-brand">
            Quên mật khẩu
          </Link>
        </div>
        <Btn type="submit" block loading={loading}>
          Đăng nhập
        </Btn>
        {error?.credentials && (
          <Btn kind="sec" block href="/forgot-password">
            Đặt mật khẩu mới
          </Btn>
        )}
      </form>
      <p className="text-[15px] text-ink-2">
        Chưa có tài khoản?{" "}
        <Link href={`/register?redirect=${encodeURIComponent(redirect)}`} className="text-brand font-semibold">
          Đăng ký miễn phí
        </Link>
      </p>
    </AuthFrame>
  );
}
