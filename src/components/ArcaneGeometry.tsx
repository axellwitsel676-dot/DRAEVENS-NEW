export function SealOfDraeven({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="29" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" />
      <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.3" strokeDasharray="2 3" />
      <polygon
        points="32,6 54,32 32,58 10,32"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.75"
      />
      <path d="M32 13L43 32L32 51L21 32L32 13Z" stroke="#2A7A53" strokeWidth="1.15" />
      <line x1="32" y1="3" x2="32" y2="61" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.35" />
      <line x1="3" y1="32" x2="61" y2="32" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.35" />
      <circle cx="32" cy="32" r="3.2" fill="#2A7A53" />
    </svg>
  );
}

export function MinimalMagicCircle({ className = 'h-64 w-64' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="120" cy="120" r="114" stroke="#BFC8C1" strokeOpacity="0.22" strokeWidth="0.8" />
      <circle cx="120" cy="120" r="98" stroke="#BFC8C1" strokeOpacity="0.16" strokeWidth="0.7" strokeDasharray="3 5" />
      <circle cx="120" cy="120" r="72" stroke="#2A7A53" strokeOpacity="0.42" strokeWidth="0.9" />
      <polygon points="120,18 208,171 32,171" stroke="#BFC8C1" strokeOpacity="0.2" strokeWidth="0.75" />
      <polygon points="120,222 208,69 32,69" stroke="#BFC8C1" strokeOpacity="0.18" strokeWidth="0.75" />
      <rect x="70" y="70" width="100" height="100" transform="rotate(45 120 120)" stroke="#BFC8C1" strokeOpacity="0.18" strokeWidth="0.75" />
      <line x1="120" y1="6" x2="120" y2="234" stroke="#BFC8C1" strokeOpacity="0.14" strokeWidth="0.6" />
      <line x1="6" y1="120" x2="234" y2="120" stroke="#BFC8C1" strokeOpacity="0.14" strokeWidth="0.6" />
      <circle cx="120" cy="18" r="2.2" fill="#BFC8C1" fillOpacity="0.55" />
      <circle cx="120" cy="222" r="2.2" fill="#BFC8C1" fillOpacity="0.55" />
      <circle cx="18" cy="120" r="2.2" fill="#BFC8C1" fillOpacity="0.55" />
      <circle cx="222" cy="120" r="2.2" fill="#BFC8C1" fillOpacity="0.55" />
    </svg>
  );
}

export function GateSigilDivider() {
  return (
    <div className="flex items-center justify-center gap-4 py-2" aria-hidden="true">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#BFC8C1]/25 to-[#BFC8C1]/40" />
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-[#BFC8C1]/65 shrink-0">
        <path d="M12 2L20 12L12 22L4 12L12 2Z" stroke="currentColor" strokeWidth="1" />
        <circle cx="12" cy="12" r="2" fill="#2A7A53" />
      </svg>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#BFC8C1]/25 to-[#BFC8C1]/40" />
    </div>
  );
}
