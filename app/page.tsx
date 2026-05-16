import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-10 px-6 py-24">
      <header className="border-rule border-b pb-8">
        <p className="text-ink-mute font-mono text-xs tracking-widest uppercase">
          Pilates Operations OS
        </p>
        <h1 className="text-clay font-display mt-3 text-6xl leading-none font-bold tracking-tight">
          SPRING
        </h1>
        <p className="text-ink-soft mt-4 text-base">
          원장의 감정노동을 줄이고, 분쟁을 예방하고, 강사 이탈을 사전에 잡는 도구.
        </p>
      </header>

      <section className="bg-card border-rule rounded-lg border p-6">
        <h2 className="text-ink font-display text-xl font-semibold">Phase 1 · MVP</h2>
        <ul className="text-ink-soft mt-4 space-y-2 text-sm leading-relaxed">
          <li>· M-01 고스트 인박스 — 카톡 자동 응대 초안</li>
          <li>· M-02 분쟁 방패 — 등록 시점 증거화 · 환불 자동 계산</li>
          <li>· 회원 / 수강권 / 예약 / 출석 / 토스페이먼츠 결제</li>
        </ul>
        <div className="mt-6 flex gap-3">
          <Button>대시보드 (준비 중)</Button>
          <Button variant="outline">CLAUDE.md 보기</Button>
        </div>
      </section>

      <footer className="text-ink-mute font-mono text-[11px] tracking-wide">
        Sprint 1 · Week 1 · Scaffold
      </footer>
    </main>
  );
}
