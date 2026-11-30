"use client";

import { useEffect, useRef, useState } from "react";

type Loaded<T> = { key: string; value: T | null; failed: boolean };

export function useKeyedFetch<T>(key: string | null, load: () => Promise<T>): { value: T | null; failed: boolean } {
  const [loaded, setLoaded] = useState<Loaded<T> | null>(null);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });
  useEffect(() => {
    if (key === null) return;
    let active = true;
    const settle = (next: Loaded<T>) => {
      if (active) setLoaded(next);
    };
    loader.current().then((value) => settle({ key, value, failed: false }), () => settle({ key, value: null, failed: true }));
    return () => {
      active = false;
    };
  }, [key]);
  if (key === null || loaded?.key !== key) return { value: null, failed: false };
  return { value: loaded.value, failed: loaded.failed };
}
