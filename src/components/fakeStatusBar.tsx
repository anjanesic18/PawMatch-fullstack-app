// Lažni status bar – prikazuje se samo na desktopu (sm i veće), da vidimo kako izgleda u telefonu.
export default function FakeStatusBar() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-40 hidden h-[54px] items-center justify-between px-9 text-[#0e3a61] sm:flex">
      {/* sat */}
      <span className="text-[15px] font-semibold tracking-tight">9:41</span>

      {/* dynamic island */}
      <div className="absolute left-1/2 top-[11px] h-[30px] w-[100px] -translate-x-1/2 rounded-full bg-black" />

      {/* signal, wifi, baterija */}
      <div className="flex items-center gap-1.5">
        {/* signal */}
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5" width="3" height="7" rx="1" />
          <rect x="10" y="2.5" width="3" height="9.5" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>

        {/* wifi */}
        <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1-1.1A10.2 10.2 0 0 0 8 .7C5.2.7 2.7 1.8 1 3.5l1 1.1a8.6 8.6 0 0 1 6-2.4Z" />
          <path d="M8 5.8c1.4 0 2.6.5 3.6 1.4l1-1.1A7 7 0 0 0 8 4.3c-1.8 0-3.5.7-4.6 1.8l1 1.1c1-.9 2.2-1.4 3.6-1.4Z" />
          <circle cx="8" cy="9.8" r="1.6" />
        </svg>

        {/* baterija */}
        <svg width="26" height="12" viewBox="0 0 26 12" fill="none">
          <rect x="0.5" y="0.5" width="22" height="11" rx="3.5" stroke="currentColor" opacity="0.4" />
          <rect x="2" y="2" width="19" height="8" rx="2.2" fill="currentColor" />
          <path d="M24 4v4c.8-.3 1.5-1.1 1.5-2S24.800 4.300 24 4Z" fill="currentColor" opacity="0.5" />
        </svg>
      </div>
    </div>
  );
}