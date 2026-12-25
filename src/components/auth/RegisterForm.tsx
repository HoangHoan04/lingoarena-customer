"use client";

import { Btn, errorMessage, Field, H1, Notice, P } from "@/components/kit";
import { useAuth } from "@/hooks/useAuth";
import { clock, useCountdown } from "@/hooks/useCountdown";
import { useAppConfig } from "@/hooks/useLearn";
import { Link, useRouter } from "@/i18n/routing";
import { ArrowLeft, CircleAlert, Lock } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthFrame } from "./AuthFrame";
import { OtpInput } from "./OtpInput";
import { safeRedirect } from "./redirect";
import { SocialLogin } from "./SocialLogin";

type Values = { fullName: string; email: string; password: string; again: string };

function check(v: Values): Partial<Values> {
  const e: Partial<Values> = {};
  if (!v.fullName.trim()) e.fullName = "Nhập họ và tên";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Email chưa đúng, ví dụ ten@gmail.com";
  if (v.password.length < 6) e.password = "Mật khẩu cần ít nhất 6 ký tự";
  if (v.again !== v.password) e.again = "Hai mật khẩu chưa giống nhau";
  return e;
}

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"), "/start/language");
  const { register, sendOtpRegistration, loading } = useAuth();
  const { data: config } = useAppConfig();
  const [v, setV] = useState<Values>({ fullName: "", email: "", password: "", again: "" });
  const [errors, setErrors] = useState<Partial<Values>>({});
  const [agree, setAgree] = useState(false);
  const [agreeError, setAgreeError] = useState(false);
  const [step, setStep] = useState<"form" | "otp">("form");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const { left, start } = useCountdown();

  const set = (k: keyof Values) => (e: { target: { value: string } }) => {
    setV({ ...v, [k]: e.target.value });
    setErrors({ ...errors, [k]: undefined });
  };

  const send = async () => {
    setError("");
    try {
      await sendOtpRegistration(v.email.trim());
      setOtp("");
      setStep("otp");
      start(60);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const submitForm = (e: FormEvent) => {
    e.preventDefault();
    const found = check(v);
    setErrors(found);
    setAgreeError(!agree);
    if (!Object.keys(found).length && agree) void send();
  };

  const finish = async (code: string) => {
    if (code.length !== 6 || loading) return;
    setError("");
    try {
      await register({
        email: v.email.trim(),
        password: v.password,
        fullName: v.fullName.trim(),
        displayName: v.fullName.trim(),
        otpCode: code,
        sendMethod: "EMAIL",
      });
      router.replace(redirect);
    } catch (err) {
      setError(errorMessage(err, "Mã không đúng hoặc đã hết hạn."));
    }
  };

  const alert = error && (
    <div role="alert">
      <Notice tone="bad" icon={CircleAlert}>
        {error}
      </Notice>
    </div>
  );

  if (config && !config.registrationOpen)
    return (
      <AuthFrame side="register">
        <H1>Tạm dừng đăng ký mới</H1>
        <Notice icon={Lock}>Chúng tôi chưa nhận thêm tài khoản lúc này. Bạn quay lại sau nhé.</Notice>
        <Btn href="/login">Đăng nhập</Btn>
      </AuthFrame>
    );

  if (step === "otp")
    return (
      <AuthFrame side="register">
        <button type="button" onClick={() => setStep("form")} className="flex items-center gap-1.5 h-11 text-ink-2 text-[15px] self-start">
          <ArrowLeft size={18} aria-hidden />
          Đổi email
        </button>
        <H1>Nhập mã 6 số</H1>
        <P>
          Mã đã gửi tới <strong className="text-ink">{v.email.trim()}</strong>, có hiệu lực 5 phút. Không thấy thì xem mục Thư rác.
        </P>
        <OtpInput value={otp} onChange={setOtp} onComplete={finish} error={!!error} disabled={loading} />
        {alert}
        <Btn block loading={loading} disabled={otp.length !== 6} onClick={() => finish(otp)}>
          Hoàn tất đăng ký
        </Btn>
        {left > 0 ? (
          <p className="text-[15px] text-ink-2">Chưa nhận được? Gửi lại sau {clock(left)}</p>
        ) : (
          <Btn kind="txt" onClick={send} loading={loading} className="self-start px-0">
            Gửi lại mã
          </Btn>
        )}
      </AuthFrame>
    );

  return (
    <AuthFrame side="register">
      <H1>Tạo tài khoản miễn phí</H1>
      <SocialLogin redirect={redirect} />
      <form className="flex flex-col gap-4" onSubmit={submitForm} noValidate>
        <Field
          label="Họ và tên"
          required
          autoComplete="name"
          value={v.fullName}
          onChange={set("fullName")}
          error={errors.fullName}
        />
        <Field
          label="Email"
          type="email"
          required
          autoComplete="email"
          value={v.email}
          onChange={set("email")}
          error={errors.email}
        />
        <div className="grid sm:grid-cols-2 gap-3 items-start">
          <Field
            label="Mật khẩu"
            type="password"
            required
            autoComplete="new-password"
            hint="Ít nhất 6 ký tự"
            value={v.password}
            onChange={set("password")}
            error={errors.password}
          />
          <Field
            label="Nhắc lại mật khẩu"
            type="password"
            required
            autoComplete="new-password"
            value={v.again}
            onChange={set("again")}
            error={errors.again}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="flex items-center items-start gap-2.5 text-[15px] leading-[1.5] py-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => {
                setAgree(e.target.checked);
                setAgreeError(false);
              }}
              className="size-5 flex-none mt-0.5 accent-brand"
            />
            <span>
              Tôi đồng ý với{" "}
              <Link href="/terms" target="_blank" className="text-brand">
                Điều khoản
              </Link>{" "}
              và{" "}
              <Link href="/privacy" target="_blank" className="text-brand">
                Chính sách quyền riêng tư
              </Link>
              , và từ đủ 16 tuổi hoặc có người giám hộ đồng ý.
            </span>
          </label>
          {agreeError && (
            <p role="alert" className="flex items-center gap-1.5 text-[13px] text-bad">
              <CircleAlert size={15} aria-hidden />
              Bạn cần đồng ý để tạo tài khoản
            </p>
          )}
        </div>
        {alert}
        <Btn type="submit" block loading={loading}>
          Tiếp tục
        </Btn>
      </form>
      <p className="text-[15px] text-ink-2">
        Đã có tài khoản?{" "}
        <Link href={`/login?redirect=${encodeURIComponent(redirect)}`} className="text-brand font-semibold">
          Đăng nhập
        </Link>
      </p>
    </AuthFrame>
  );
}
