"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

type SeekHandler = (seconds: number) => void;

type LessonMediaContextValue = {
  currentTime: number;
  duration: number;
  seekable: boolean;
  setPlayback: (state: { currentTime: number; duration: number; seekable: boolean }) => void;
  registerSeekHandler: (handler: SeekHandler | null) => void;
  seekTo: (seconds: number) => void;
};

const LessonMediaContext = createContext<LessonMediaContextValue | null>(null);

export function LessonMediaProvider({ children }: { children: ReactNode }) {
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [seekable, setSeekable] = useState(false);
  const seekRef = useRef<SeekHandler | null>(null);

  const setPlayback = useCallback(
    (state: { currentTime: number; duration: number; seekable: boolean }) => {
      setCurrentTime(state.currentTime);
      setDuration(state.duration);
      setSeekable(state.seekable);
    },
    []
  );

  const registerSeekHandler = useCallback((handler: SeekHandler | null) => {
    seekRef.current = handler;
  }, []);

  const seekTo = useCallback((seconds: number) => {
    seekRef.current?.(seconds);
  }, []);

  const value = useMemo(
    () => ({
      currentTime,
      duration,
      seekable,
      setPlayback,
      registerSeekHandler,
      seekTo,
    }),
    [currentTime, duration, seekable, setPlayback, registerSeekHandler, seekTo]
  );

  return <LessonMediaContext.Provider value={value}>{children}</LessonMediaContext.Provider>;
}

export function useLessonMedia() {
  return useContext(LessonMediaContext);
}
