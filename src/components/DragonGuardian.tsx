import { motion, useReducedMotion } from 'motion/react';

export type DragonMood = 'hungry' | 'eating' | 'hurt' | 'awakened';

interface DragonGuardianProps {
  mood: DragonMood;
  energyCount: number;
  maxEnergy: number;
}

export function DragonGuardian({ mood, energyCount, maxEnergy }: DragonGuardianProps) {
  const shouldReduceMotion = useReducedMotion();
  const ratio = Math.min(1, energyCount / maxEnergy);

  return (
    <div className="relative flex items-center justify-center w-64 h-48 sm:w-76 sm:h-54 select-none pointer-events-none">
      {/* Emerald Aura Behind Dragon */}
      <motion.div
        animate={{
          scale: mood === 'awakened' ? 1.28 : mood === 'eating' ? 1.14 : 0.96 + ratio * 0.16,
          opacity: mood === 'hurt' ? 0.3 : 0.28 + ratio * 0.52,
        }}
        transition={{ duration: 0.35 }}
        className={`absolute h-40 w-40 rounded-full blur-2xl ${
          mood === 'hurt'
            ? 'bg-[radial-gradient(circle,rgba(245,158,11,0.55),transparent_70%)]'
            : 'bg-[radial-gradient(circle,rgba(52,211,153,0.55),rgba(29,86,58,0.4),transparent_70%)]'
        }`}
      />

      {/* Dragon SVG */}
      <motion.svg
        viewBox="0 0 280 210"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        animate={
          shouldReduceMotion
            ? undefined
            : mood === 'hurt'
            ? { x: [-5, 5, -4, 4, 0], y: [0, 2, 0] }
            : mood === 'eating'
            ? { y: [0, -6, 0], scale: [1, 1.05, 1] }
            : mood === 'awakened'
            ? { y: [0, -10, -4], scale: [1, 1.08, 1.04] }
            : { y: [0, -4, 0] }
        }
        transition={{
          duration: mood === 'hungry' ? 3.2 : 0.45,
          repeat: mood === 'hungry' ? Infinity : 0,
          ease: 'easeInOut',
        }}
        className="relative z-10 h-full w-full drop-shadow-[0_10px_22px_rgba(0,0,0,0.75)]"
      >
        <defs>
          <linearGradient id="silverPlate" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E7ECE8" />
            <stop offset="50%" stopColor="#9AA69E" />
            <stop offset="100%" stopColor="#46524B" />
          </linearGradient>
          <linearGradient id="emeraldCore" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="55%" stopColor="#2A7A53" />
            <stop offset="100%" stopColor="#10251B" />
          </linearGradient>
          <linearGradient id="wingMembrane" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#173827" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#080B09" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* Left Wing */}
        <motion.g
          style={{ originX: '126px', originY: '112px' }}
          animate={
            shouldReduceMotion
              ? undefined
              : mood === 'awakened'
              ? { rotate: [-14, 10, -8] }
              : mood === 'eating'
              ? { rotate: [0, -12, 0] }
              : { rotate: [0, -5, 0] }
          }
          transition={{
            duration: mood === 'hungry' ? 3.2 : 0.55,
            repeat: mood === 'hungry' ? Infinity : 0,
            ease: 'easeInOut',
          }}
        >
          <path
            d="M126 112 L52 46 L22 72 L46 92 L28 118 L66 118 L52 140 L114 134 Z"
            fill="url(#wingMembrane)"
            stroke="url(#silverPlate)"
            strokeWidth="1.5"
          />
          <path d="M122 114 L52 46 M118 118 L46 92 M114 124 L66 118" stroke="#BFC8C1" strokeOpacity="0.4" strokeWidth="1" />
        </motion.g>

        {/* Right Wing */}
        <motion.g
          style={{ originX: '154px', originY: '112px' }}
          animate={
            shouldReduceMotion
              ? undefined
              : mood === 'awakened'
              ? { rotate: [14, -10, 8] }
              : mood === 'eating'
              ? { rotate: [0, 12, 0] }
              : { rotate: [0, 5, 0] }
          }
          transition={{
            duration: mood === 'hungry' ? 3.2 : 0.55,
            repeat: mood === 'hungry' ? Infinity : 0,
            ease: 'easeInOut',
          }}
        >
          <path
            d="M154 112 L228 46 L258 72 L234 92 L252 118 L214 118 L228 140 L166 134 Z"
            fill="url(#wingMembrane)"
            stroke="url(#silverPlate)"
            strokeWidth="1.5"
          />
          <path d="M158 114 L228 46 M162 118 L234 92 M166 124 L214 118" stroke="#BFC8C1" strokeOpacity="0.4" strokeWidth="1" />
        </motion.g>

        {/* Torso & Coiled Tail */}
        <path
          d="M120 118 C114 148, 118 178, 140 192 C164 178, 166 148, 160 118 Z"
          fill="#0B130F"
          stroke="url(#silverPlate)"
          strokeWidth="1.6"
        />
        <path
          d="M140 186 C168 194, 198 182, 206 164 C194 170, 174 174, 158 170"
          fill="none"
          stroke="url(#silverPlate)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Emerald Chest Resonance Core (fills brightness as fed) */}
        <motion.polygon
          points="140,122 152,140 140,158 128,140"
          fill="url(#emeraldCore)"
          stroke="#BFC8C1"
          strokeWidth="1.1"
          animate={{
            opacity: 0.35 + ratio * 0.65,
            scale: mood === 'eating' || mood === 'awakened' ? [1, 1.25, 1.05] : 1,
          }}
          style={{ originX: '140px', originY: '140px' }}
          transition={{ duration: 0.4 }}
        />

        {/* Neck & Armor Plates */}
        <path
          d="M126 122 L128 84 L152 84 L154 122 Z"
          fill="#0D1612"
          stroke="url(#silverPlate)"
          strokeWidth="1.4"
        />

        {/* Swept Silver Horns */}
        <path
          d="M126 58 C112 42, 102 28, 96 14 C112 24, 122 36, 132 50 Z"
          fill="url(#silverPlate)"
        />
        <path
          d="M154 58 C168 42, 178 28, 184 14 C168 24, 158 36, 148 50 Z"
          fill="url(#silverPlate)"
        />

        {/* Upper Head / Snout */}
        <path
          d="M118 62 L140 42 L162 62 L156 82 L140 90 L124 82 Z"
          fill="#0F1B15"
          stroke="url(#silverPlate)"
          strokeWidth="1.6"
        />

        {/* Glowing Eyes */}
        <motion.polygon
          points="126,66 135,70 128,74"
          fill={mood === 'hurt' ? '#F59E0B' : '#6EE7B7'}
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 1.8, repeat: Infinity }}
        />
        <motion.polygon
          points="154,66 145,70 152,74"
          fill={mood === 'hurt' ? '#F59E0B' : '#6EE7B7'}
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 1.8, repeat: Infinity }}
        />

        {/* Animated Lower Jaw (opens when eating or breathing green flame!) */}
        <motion.path
          d="M128 84 L140 96 L152 84 L140 88 Z"
          fill="#0A120E"
          stroke="url(#silverPlate)"
          strokeWidth="1.3"
          animate={{
            y: mood === 'eating' ? 7 : mood === 'awakened' ? 9 : 0,
          }}
          transition={{ duration: 0.18 }}
        />

        {/* Green Flame Breath Burst when Awakened or Eating */}
        {(mood === 'eating' || mood === 'awakened') && (
          <motion.g
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{
              opacity: mood === 'awakened' ? [0.6, 1, 0.7] : [0, 0.9, 0],
              scale: mood === 'awakened' ? [0.95, 1.25, 1.05] : [0.6, 1.1, 0.8],
            }}
            transition={{ duration: 0.45, repeat: mood === 'awakened' ? Infinity : 0 }}
            style={{ originX: '140px', originY: '92px' }}
          >
            <path
              d="M140 90 C122 118, 118 148, 140 174 C162 148, 158 118, 140 90 Z"
              fill="#34D399"
              fillOpacity="0.45"
            />
            <path
              d="M140 92 C130 112, 128 134, 140 154 C152 134, 150 112, 140 92 Z"
              fill="#6EE7B7"
              fillOpacity="0.65"
            />
          </motion.g>
        )}
      </motion.svg>
    </div>
  );
}
