import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function useDebouncedSave(
  remoteValue: string,
  onSave: (value: string) => Promise<void>,
  delayMs = 800,
) {
  const [value, setLocalValue] = useState(remoteValue);
  const [status, setStatus] = useState<SaveStatus>('idle');
  const isDirtyRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const lastSavedRef = useRef(remoteValue);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  useEffect(() => {
    if (!isDirtyRef.current && remoteValue !== lastSavedRef.current) {
      setLocalValue(remoteValue);
      lastSavedRef.current = remoteValue;
    }
  }, [remoteValue]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const setValue = useCallback(
    (next: string) => {
      setLocalValue(next);
      isDirtyRef.current = true;
      setStatus('saving');

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }

      timerRef.current = window.setTimeout(async () => {
        try {
          await onSaveRef.current(next);
          lastSavedRef.current = next;
          isDirtyRef.current = false;
          setStatus('saved');
        } catch {
          setStatus('error');
        }
      }, delayMs);
    },
    [delayMs],
  );

  return { value, setValue, status };
}
