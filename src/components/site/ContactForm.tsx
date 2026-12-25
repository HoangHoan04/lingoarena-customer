"use client";

import { Area, Btn, errorMessage, Field, Notice } from "@/components/kit";
import { supportService } from "@/services/support.service";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useState, type FormEvent } from "react";

const EMPTY = { name: "", email: "", subject: "", message: "" };

export function ContactForm() {
  const [v, setV] = useState(EMPTY);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      await supportService.contact({
        name: v.name.trim(),
        email: v.email.trim(),
        subject: v.subject.trim(),
        message: v.message.trim(),
      });
      setV(EMPTY);
      setState("sent");
    } catch (err) {
      setError(errorMessage(err, "Chưa gửi được. Nội dung bạn gõ vẫn còn, bạn thử lại nhé."));
      setState("idle");
    }
  };

  return (
    <form className="min-w-0 flex-[2_1_320px] flex flex-col gap-4" onSubmit={submit}>
      {state === "sent" && (
        <Notice tone="ok" icon={CircleCheck} title="Đã gửi liên hệ">
          Chúng tôi trả lời qua email trong 3 ngày làm việc.
        </Notice>
      )}
      {error && (
        <Notice tone="bad" icon={CircleAlert}>
          {error}
        </Notice>
      )}
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Họ tên" required autoComplete="name" value={v.name} onChange={set("name")} />
        <Field label="Email" type="email" required autoComplete="email" value={v.email} onChange={set("email")} />
      </div>
      <Field label="Tiêu đề" required value={v.subject} onChange={set("subject")} />
      <Area label="Nội dung" required rows={5} value={v.message} onChange={set("message")} />
      <div>
        <Btn type="submit" loading={state === "sending"}>
          Gửi liên hệ
        </Btn>
      </div>
    </form>
  );
}
