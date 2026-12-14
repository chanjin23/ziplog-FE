import { useEffect, useState } from 'react';

/** 값이 ms 동안 바뀌지 않으면 따라간다 (동 검색 입력 debounce, API.md 1.3) */
export function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}
