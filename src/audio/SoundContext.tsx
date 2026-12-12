import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { soundEngine } from './soundEngine';

const SOUND_STORAGE_KEY = 'draeven_sound_enabled';

interface SoundContextValue {
  soundEnabled: boolean;
  toggleSound: () => void;
  playClick: () => void;
  playNav: () => void;
  playRotate: () => void;
  playLock: () => void;
  startCharge: () => void;
  updateCharge: (percent: number) => void;
  stopCharge: () => void;
  playFail: () => void;
  playFeed: (step: number) => void;
  playGateOpen: () => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

export function SoundProvider({ children }: { children: ReactNode }) {
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(SOUND_STORAGE_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, soundEnabled ? '1' : '0');
    } catch {
      // Ignore storage error
    }
  }, [soundEnabled]);

  // Unlock WebAudio on the user's first gesture anywhere in the app
  useEffect(() => {
    const handleFirstGesture = () => {
      if (soundEnabled) {
        soundEngine.unlock();
      }
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, [soundEnabled]);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.unlock();
        soundEngine.playClick();
      }
      return next;
    });
  };

  return (
    <SoundContext.Provider
      value={{
        soundEnabled,
        toggleSound,
        playClick: () => soundEngine.playClick(),
        playNav: () => soundEngine.playNav(),
        playRotate: () => soundEngine.playRotate(),
        playLock: () => soundEngine.playLock(),
        startCharge: () => soundEngine.startCharge(),
        updateCharge: (percent: number) => soundEngine.updateCharge(percent),
        stopCharge: () => soundEngine.stopCharge(),
        playFail: () => soundEngine.playFail(),
        playFeed: (step: number) => soundEngine.playFeed(step),
        playGateOpen: () => soundEngine.playGateOpen(),
      }}
    >
      {children}
    </SoundContext.Provider>
  );
}

export function useSound() {
  const ctx = useContext(SoundContext);
  if (!ctx) {
    throw new Error('useSound must be used within SoundProvider');
  }
  return ctx;
}
