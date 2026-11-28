function TypingBubble() {
  return (
    <div className="flex justify-start gap-3">
      <div
        aria-hidden="true"
        className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-sm"
      >
        ✨
      </div>
      <div className="rounded-2xl rounded-tl-md bg-white px-4 py-4 shadow-sm ring-1 ring-slate-200/80">
        <span className="sr-only">Searching your documents…</span>
        <div className="flex items-center gap-1" aria-hidden="true">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="h-2 w-2 rounded-full bg-primary-300 motion-safe:animate-bounce"
              style={{ animationDelay: `${dot * 150}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default TypingBubble;
