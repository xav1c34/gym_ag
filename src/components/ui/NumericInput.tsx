import * as React from 'react';
import { parseLocalizedNumber } from '@/utils/validation';
import { Input } from './Input';

interface NumericInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'value' | 'onChange' | 'type' | 'inputMode'
  > {
  value: number;
  onCommit: (nextValue: number) => void;
  min?: number;
  max?: number;
  integer?: boolean;
  fallbackValue?: number;
  allowDecimal?: boolean;
}

/**
 * Controlled numeric text input that preserves an empty/partial string draft while
 * the user is actively editing, preventing stuck digits on mobile Backspace.
 */
export function NumericInput({
  value,
  onCommit,
  min = 0,
  max = 10000,
  integer = false,
  fallbackValue,
  allowDecimal,
  onFocus,
  onBlur,
  onKeyDown,
  ...rest
}: NumericInputProps) {
  const isDecimal = allowDecimal ?? !integer;
  const [draft, setDraft] = React.useState(() => String(value));
  const [focused, setFocused] = React.useState(false);

  React.useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const clampAndRound = (num: number): number => {
    const bounded = Math.min(max, Math.max(min, num));
    return integer ? Math.round(bounded) : Math.round(bounded * 100) / 100;
  };

  const commitDraft = (rawText: string) => {
    const parsed = parseLocalizedNumber(rawText);
    if (parsed === null) {
      const resetVal = fallbackValue !== undefined ? clampAndRound(fallbackValue) : value;
      setDraft(String(resetVal));
      if (resetVal !== value) {
        onCommit(resetVal);
      }
      return;
    }
    const next = clampAndRound(parsed);
    setDraft(String(next));
    if (next !== value) {
      onCommit(next);
    }
  };

  return (
    <Input
      {...rest}
      type="text"
      inputMode={isDecimal ? 'decimal' : 'numeric'}
      value={draft}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onChange={(e) => {
        const raw = e.target.value;
        // Allow free clearing and intermediate decimal typing (e.g. "", "62,", "0.")
        const pattern = isDecimal ? /^-?\d*[.,]?\d*$/ : /^\d*$/;
        if (!pattern.test(raw.replace(/\s+/g, ''))) {
          return;
        }
        setDraft(raw);
        const parsed = parseLocalizedNumber(raw);
        if (parsed !== null && parsed >= min && parsed <= max) {
          const next = integer ? Math.round(parsed) : Math.round(parsed * 100) / 100;
          if (next !== value) {
            onCommit(next);
          }
        }
      }}
      onBlur={(e) => {
        setFocused(false);
        commitDraft(draft);
        onBlur?.(e);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commitDraft(draft);
        }
        onKeyDown?.(e);
      }}
    />
  );
}
