"use client";

import { Btn, errorMessage, Field, H1, IconTile, P } from "@/components/kit";
import { clock, useCountdown } from "@/hooks/useCountdown";
import { Link } from "@/i18n/routing";
import { authService } from "@/services/auth.service";
import { Check, CircleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AuthFrame } from "./AuthFrame";
import { OtpInput } from "./OtpInput";

export function ForgotForm() {
  const [step, setStep] = useState<"email" | "otp" | "password" | "done">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { left, start } = useCountdown();

  const run = async (fn: () => Promise<unknown>, next: typeof step) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      setStep(next);
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (await run(() => authService.forgotPasswordSendOtp(email.trim()), "otp")) {
      setOtp("");
      start(60);
    }
  };
  const verify = (code: string) => {
    if (code.length === 6 && !busy) void run(() => authService.forgotPasswordVerifyOtp(email.trim(), code), "password");
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (pw.length < 6) return setError("Mật khẩu cần ít nhất 6 ký tự");
    if (pw !== again) return setError("Hai mật khẩu chưa giống nhau");
    void run(() => authService.forgotPasswordReset(email.trim(), otp, pw), "done");
  };

  const back = (
    <Link href="/login" className="text-brand font-semibold text-[15px] self-start">
      Quay lại đăng nhập
    </Link>
  );

  if (step === "done")
    return (
      <AuthFrame side="forgot" step={3}>
        <IconTile icon={Check} tone="ok" size={64} />
        <H1>Đã đổi mật khẩu</H1>
        <P>Các thiết bị khác đã được đăng xuất. Dùng mật khẩu mới để vào học tiếp.</P>
        <Btn block href="/login">
          Đăng nhập
        </Btn>
      </AuthFrame>
    );

  if (step === "password")
    return (
      <AuthFrame side="forgot" step={2}>
        <H1>Đặt mật khẩu mới</H1>
        <form className="flex flex-col gap-4" onSubmit={save}>
          <Field
            label="Mật khẩu mới"
            type="password"
            autoComplete="new-password"
            hint="Ít nhất 6 ký tự"
            required
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
          <Field
            label="Nhắc lại mật khẩu mới"
            type="password"
            autoComplete="new-password"
            required
            value={again}
            onChange={(e) => setAgain(e.target.value)}
            error={error}
          />
          <Btn type="submit" block loading={busy}>
            Lưu mật khẩu
          </Btn>
        </form>
      </AuthFrame>
    );

  if (step === "otp")
    return (
      <AuthFrame side="forgot" step={1}>
        <H1>Nhập mã 6 số</H1>
        <P>
          Mã đã gửi tới <strong className="text-ink">{email.trim()}</strong>, có hiệu lực 5 phút.
        </P>
        <OtpInput value={otp} onChange={setOtp} onComplete={verify} error={!!error} disabled={busy} />
        {error && (
          <p role="alert" className="flex items-center gap-2 text-[15px] text-bad">
            <CircleAlert size={18} className="flex-none" aria-hidden />
            {error}
          </p>
        )}
        <Btn block loading={busy} disabled={otp.length !== 6} onClick={() => verify(otp)}>
          Kiểm tra mã
        </Btn>
        <Btn block kind="sec" disabled={left > 0 || busy} onClick={send}>
          {left > 0 ? `Gửi mã mới sau ${clock(left)}` : "Gửi mã mới"}
        </Btn>
        {back}
      </AuthFrame>
    );

  return (
    <AuthFrame side="forgot">
      <H1>Đặt lại mật khẩu</H1>
      <P>Nhập email của tài khoản, chúng tôi gửi mã 6 số.</P>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error}
        />
        <Btn type="submit" block loading={busy}>
          Gửi mã
        </Btn>
      </form>
      {back}
    </AuthFrame>
  );
}
