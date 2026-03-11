export default function Loading() {
  return (
    <div className="fixed inset-0 z-[100] bg-[#030712] flex items-center justify-center">
      <div className="relative flex flex-col items-center">
        <div className="relative w-24 h-24">
          <div className="absolute inset-0 rounded-full border-2 border-cyan-500/20" />
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-cyan-400 animate-spin" />
          <div
            className="absolute inset-2 rounded-full border border-transparent border-b-cyan-300/40 animate-spin"
            style={{ animationDuration: '1.5s', animationDirection: 'reverse' }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_12px_rgba(6,182,212,0.6)]" />
          </div>
        </div>

        <div className="mt-8 text-center">
          <h1 className="text-2xl font-bold tracking-wider text-cyan-400 animate-subtle-pulse text-glow-cyan">
            GeoPulse
          </h1>
          <p className="text-[11px] text-gray-500 mt-2 tracking-[0.25em] uppercase">
            Initializing Intelligence Feed
          </p>
        </div>

        <div className="mt-6 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-cyan-500/60"
              style={{
                animation: 'subtlePulse 1.2s ease-in-out infinite',
                animationDelay: `${i * 0.2}s`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
