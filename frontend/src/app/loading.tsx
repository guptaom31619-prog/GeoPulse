export default function Loading() {
  return (
    <div className="fixed inset-0 z-[100] bg-[#03070f] flex items-center justify-center">
      <div className="relative flex flex-col items-center">
        <div className="relative w-24 h-24">
          <div className="absolute inset-0 rounded-full border-2 border-[#00f2ff]/15" />
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#00f2ff] animate-spin" />
          <div
            className="absolute inset-2 rounded-full border border-transparent border-b-[#00f2ff]/30 animate-spin"
            style={{ animationDuration: '1.5s', animationDirection: 'reverse' }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-[#00f2ff] animate-pulse shadow-[0_0_12px_rgba(0,242,255,0.5)]" />
          </div>
        </div>

        <div className="mt-8 text-center">
          <h1 className="text-2xl font-bold tracking-wider text-[#00f2ff] text-glow-blue">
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
              className="w-1.5 h-1.5 rounded-full bg-[#00f2ff]/50 pulse-glow"
              style={{
                animationDelay: `${i * 0.2}s`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
