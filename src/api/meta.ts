import { useQuery } from '@tanstack/react-query';
import { metaQuery } from './queries';
import type { Meta } from './types';

/**
 * 설정값·라벨·기준일. MetaGate 안에서만 부른다 (MetaGate 가 meta 를 받은 뒤에 자식을 그린다, TRD §1.3).
 */
export function useMeta(): Meta {
  const { data } = useQuery(metaQuery);
  if (!data) throw new Error('useMeta 는 MetaGate 안에서만 쓸 수 있습니다.');
  return data;
}

/** 코드 → 한글 라벨. 모르는 코드는 코드 그대로 */
export function labelOf(list: readonly { code: string; label: string }[], code: string): string {
  return list.find((x) => x.code === code)?.label ?? code;
}
