"use client"; // Error boundary phải là Client Component

// Chỉ hiện khi lỗi xảy ra ở layout gốc; phải tự có thẻ html và body.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="vi">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "flex", minHeight: "100vh", alignItems: "center", justifyContent: "center", margin: 0 }}>
        <div style={{ textAlign: "center", maxWidth: 420, padding: 16 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>LingoArena đang gặp sự cố</h1>
          <p style={{ color: "#64748b", fontSize: 14 }}>Vui lòng thử lại sau ít phút.</p>
          <button
            onClick={() => retry()}
            style={{ marginTop: 12, padding: "8px 16px", borderRadius: 12, border: 0, background: "#2563eb", color: "#fff", fontWeight: 700, cursor: "pointer" }}
          >
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
