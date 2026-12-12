import { motion, useReducedMotion } from 'motion/react';
import type { SpiritId } from '../../../data/magicalGamesData';

export function SpiritEmblemSvg({
  spiritId,
  accentColor,
  isReacting = false,
}: {
  spiritId: SpiritId;
  accentColor: string;
  isReacting?: boolean;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      animate={
        shouldReduceMotion
          ? undefined
          : isReacting
          ? { scale: [1, 1.09, 1], y: [0, -8, 0] }
          : { y: [0, -5, 0] }
      }
      transition={{
        duration: isReacting ? 0.45 : 3.4,
        repeat: isReacting ? 0 : Infinity,
        ease: 'easeInOut',
      }}
      className="relative flex h-44 w-44 items-center justify-center select-none"
    >
      {/* Ambient Halo */}
      <div
        className="absolute inset-4 rounded-full blur-2xl opacity-35"
        style={{ backgroundColor: accentColor }}
      />

      <svg
        viewBox="0 0 180 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 h-full w-full drop-shadow-[0_8px_22px_rgba(0,0,0,0.85)]"
      >
        {/* Outer Ritual Ring */}
        <circle
          cx="90"
          cy="90"
          r="76"
          fill="#09100C"
          stroke={accentColor}
          strokeOpacity="0.65"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
        <circle
          cx="90"
          cy="90"
          r="66"
          stroke="#E7ECE8"
          strokeOpacity="0.24"
          strokeWidth="1.2"
        />

        {spiritId === 'fenrir' && (
          <g>
            {/* Moon halo */}
            <circle cx="84" cy="78" r="36" fill={accentColor} fillOpacity="0.16" />
            {/* Wolf shoulders */}
            <path d="M46 146 L56 96 L124 96 L134 146 Z" fill="#0E1A14" />
            {/* Distinct Wolf Head with pointed ears, cheek tufts & snout */}
            <path
              d="M90 132 L70 120 L50 100 L58 86 L52 40 L76 62 L104 62 L128 40 L122 86 L130 100 L110 120 Z"
              fill={accentColor}
              fillOpacity="0.32"
              stroke="#F0F5F1"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M58 50 L72 64 L63 76 Z" fill="#0A120E" />
            <path d="M122 50 L108 64 L117 76 Z" fill="#0A120E" />
            {/* Snout */}
            <path d="M78 78 L102 78 L106 108 L90 124 L74 108 Z" fill="#F0F5F1" fillOpacity="0.92" />
            <path d="M81 106 L99 106 L90 117 Z" fill="#09100C" />
            {/* Fierce eyes */}
            <polygon points="65,83 78,89 68,94" fill={accentColor} />
            <polygon points="115,83 102,89 112,94" fill={accentColor} />
          </g>
        )}

        {spiritId === 'phoenix' && (
          <g>
            <circle cx="90" cy="84" r="38" fill={accentColor} fillOpacity="0.18" />
            {/* Majestic spread wings */}
            <path
              d="M90 96 Q58 82 34 52 L46 72 L36 80 L54 92 L44 106 Q66 112 90 124 Q114 112 136 106 L126 92 L144 80 L134 72 L146 52 Q122 82 90 96 Z"
              fill={accentColor}
              fillOpacity="0.34"
              stroke="#F0F5F1"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Tail flame */}
            <path d="M90 108 L74 146 L84 134 L90 154 L96 134 L106 146 Z" fill={accentColor} />
            {/* Head crest, beak & torso */}
            <path
              d="M90 122 Q78 102 82 72 L70 52 L84 58 L90 36 L98 56 L110 64 L98 72 Q102 102 90 122 Z"
              fill="#F0F5F1"
            />
            <circle cx="94" cy="64" r="3" fill="#09100C" />
          </g>
        )}

        {spiritId === 'qilin' && (
          <g>
            <circle cx="90" cy="88" r="38" fill={accentColor} fillOpacity="0.18" />
            {/* Flowing celestial mane */}
            <path
              d="M78 74 Q42 80 46 108 L58 106 Q44 126 54 146 L84 138 Z"
              fill={accentColor}
              fillOpacity="0.72"
            />
            {/* Deer-dragon neck & head */}
            <path
              d="M68 148 L74 96 L68 74 L54 62 L78 66 L102 68 L128 84 L122 98 L96 104 L102 148 Z"
              fill="#F0F5F1"
              stroke="#09100C"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Crystal Horn */}
            <path
              d="M86 67 L106 28 L98 69 Z"
              fill={accentColor}
              stroke="#F0F5F1"
              strokeWidth="1.8"
            />
            <ellipse cx="99" cy="81" rx="5" ry="3" fill="#09100C" />
            <circle cx="99" cy="81" r="2" fill={accentColor} />
          </g>
        )}

        {spiritId === 'kitsune' && (
          <g>
            {/* Fanned mystical tails */}
            {[-42, -21, 0, 21, 42].map((deg) => (
              <path
                key={deg}
                d="M90 120 Q76 88 90 54 Q104 88 90 120 Z"
                transform={`rotate(${deg} 90 120)`}
                fill={accentColor}
                fillOpacity="0.38"
                stroke="#F0F5F1"
                strokeWidth="1.6"
              />
            ))}
            {/* Sharp Fox Face */}
            <path
              d="M90 136 L60 106 L54 48 L78 72 L102 72 L126 48 L120 106 Z"
              fill="#F0F5F1"
              stroke="#09100C"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M61 59 L76 74 L65 82 Z" fill={accentColor} />
            <path d="M119 59 L104 74 L115 82 Z" fill={accentColor} />
            <polygon points="90,82 97,92 90,102 83,92" fill={accentColor} />
            <polygon points="68,94 82,99 71,103" fill="#09100C" />
            <polygon points="112,94 98,99 109,103" fill="#09100C" />
            <circle cx="90" cy="123" r="4" fill="#09100C" />
          </g>
        )}

        {spiritId === 'griffin' && (
          <g>
            {/* Wings */}
            <path
              d="M90 106 L34 62 L44 84 L36 96 L56 106 L90 126 L124 106 L144 96 L136 84 L146 62 Z"
              fill={accentColor}
              fillOpacity="0.34"
              stroke="#F0F5F1"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Lion Chest */}
            <path d="M68 148 L74 96 L106 96 L112 148 Z" fill="#0E1813" />
            {/* Eagle Head & Hooked Beak */}
            <path
              d="M72 106 L70 66 L62 48 L84 60 L104 62 L124 76 L116 90 L102 86 L108 106 Z"
              fill="#F0F5F1"
              stroke="#09100C"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="96" cy="74" r="4.2" fill={accentColor} />
            <circle cx="97" cy="74" r="2" fill="#09100C" />
          </g>
        )}

        {spiritId === 'leviathan' && (
          <g>
            {/* Crashing wave crest */}
            <path
              d="M34 118 Q64 98 90 118 Q118 136 146 112 L146 148 L34 148 Z"
              fill={accentColor}
              fillOpacity="0.25"
            />
            {/* Coiled sea-dragon body */}
            <path
              d="M48 130 C44 92, 72 86, 74 112 C76 134, 118 130, 122 96 C125 74, 104 58, 84 68"
              stroke={accentColor}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            {/* Horned Dragon Head */}
            <path
              d="M82 70 L60 44 L84 56 L110 56 L128 70 L112 78 L122 84 L96 84 Z"
              fill="#F0F5F1"
              stroke="#09100C"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="104" cy="66" r="3.6" fill={accentColor} />
          </g>
        )}
      </svg>
    </motion.div>
  );
}
