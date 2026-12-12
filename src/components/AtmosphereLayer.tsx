const PARTICLES = [
  { left: '12%', top: '72%', delay: '0s', size: 2 },
  { left: '24%', top: '85%', delay: '2.4s', size: 2.5 },
  { left: '38%', top: '66%', delay: '4.1s', size: 1.8 },
  { left: '53%', top: '79%', delay: '1.3s', size: 2.2 },
  { left: '68%', top: '62%', delay: '5.5s', size: 2 },
  { left: '81%', top: '76%', delay: '3.2s', size: 2.5 },
  { left: '90%', top: '58%', delay: '6.8s', size: 1.8 },
];

export function AtmosphereLayer({ subtle = false }: { subtle?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className={`animate-mist-slow absolute -inset-x-12 -top-12 h-[70%] bg-[radial-gradient(ellipse_at_top,rgba(29,86,58,0.16),transparent_65%)] ${
          subtle ? 'opacity-60' : 'opacity-90'
        }`}
      />
      <div
        className={`animate-mist-reverse absolute -inset-x-16 bottom-0 h-[55%] bg-[radial-gradient(ellipse_at_bottom,rgba(16,37,27,0.45),transparent_70%)] ${
          subtle ? 'opacity-50' : 'opacity-80'
        }`}
      />
      {!subtle &&
        PARTICLES.map((p, idx) => (
          <span
            key={idx}
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
            }}
            className="animate-particle absolute rounded-full bg-[#BFC8C1]/45"
          />
        ))}
    </div>
  );
}
