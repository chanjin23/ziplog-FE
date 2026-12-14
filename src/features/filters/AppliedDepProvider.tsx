import { useMemo, useState, type ReactNode } from 'react';
import { AppliedDepContext } from './appliedDep';

export function AppliedDepProvider({ children }: { children: ReactNode }) {
  const [dep, setDep] = useState<string | null>(null);
  const value = useMemo(() => ({ dep, setDep }), [dep]);
  return <AppliedDepContext value={value}>{children}</AppliedDepContext>;
}
