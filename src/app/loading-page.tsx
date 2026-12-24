// Fades in after a moment, so pages that load quickly don't flash it.
export function LoadingPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center text-muted transition-opacity delay-300 starting:opacity-0">
      Loading…
    </main>
  );
}
