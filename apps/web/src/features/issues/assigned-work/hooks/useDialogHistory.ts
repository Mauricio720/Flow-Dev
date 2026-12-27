import { useCallback, useEffect, useMemo, useRef } from "react";

const DIALOG_ENTRY = "flowDevSessionDialog";

const isDialogEntry = () => Boolean(window.history.state?.[DIALOG_ENTRY]);
const pushEntry = () => window.history.pushState({ [DIALOG_ENTRY]: true }, "");

export function useDialogHistory(onBack: () => void) {
  const wanted = useRef(false);
  const leaving = useRef(false);
  useEffect(() => {
    const handle = () => {
      if (leaving.current) {
        leaving.current = false;
        if (wanted.current) pushEntry();
        return;
      }
      if (!isDialogEntry()) onBack();
    };
    window.addEventListener("popstate", handle);
    return () => window.removeEventListener("popstate", handle);
  }, [onBack]);
  const enter = useCallback(() => {
    wanted.current = true;
    if (!isDialogEntry()) pushEntry();
  }, []);
  const leave = useCallback(() => {
    wanted.current = false;
    if (!isDialogEntry() || leaving.current) return;
    leaving.current = true;
    window.history.back();
  }, []);
  return useMemo(() => ({ enter, leave }), [enter, leave]);
}
