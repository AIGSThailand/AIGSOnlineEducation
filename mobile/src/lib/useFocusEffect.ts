import { useEffect } from "react";

/**
 * Tiny stand-in for React Navigation's useFocusEffect until we add a navigator.
 * Runs the callback whenever the host screen mounts.
 */
export function useFocusEffect(effect: () => void | (() => void)) {
  useEffect(() => effect(), [effect]);
}
