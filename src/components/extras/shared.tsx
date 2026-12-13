import { useCallback, useEffect, useRef, useState } from 'react';

export const TRIPOD_TIER_STYLE: Record<1 | 2 | 3, { color: string; bg: string; border: string }> = {
  1: {
    color: 'var(--status-info)',
    bg: 'color-mix(in oklch, var(--status-info) 16%, var(--color-paper))',
    border: 'color-mix(in oklch, var(--status-info) 46%, var(--color-rule))',
  },
  2: {
    color: 'var(--status-success)',
    bg: 'color-mix(in oklch, var(--status-success) 16%, var(--color-paper))',
    border: 'color-mix(in oklch, var(--status-success) 46%, var(--color-rule))',
  },
  3: {
    color: 'var(--color-seal)',
    bg: 'color-mix(in oklch, var(--color-seal) 16%, var(--color-paper))',
    border: 'color-mix(in oklch, var(--color-seal) 46%, var(--color-rule))',
  },
};

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for restricted contexts
    }
  }

  if (typeof document === 'undefined') return false;

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);

  let ok = false;
  try {
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }

  return ok;
}

export function useCopyFeedback(durationMs = 1800) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copy = useCallback(
    async (key: string, value: string, announcement: string) => {
      const ok = await copyTextToClipboard(value);
      if (timerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(timerRef.current);
      }

      if (ok) {
        setCopiedKey(key);
        setStatusMessage(announcement);
        if (typeof window !== 'undefined') {
          timerRef.current = window.setTimeout(() => {
            setCopiedKey((current) => (current === key ? null : current));
            timerRef.current = null;
          }, durationMs);
        }
      } else {
        setStatusMessage('Не удалось скопировать код в буфер обмена');
      }
    },
    [durationMs],
  );

  return { copiedKey, statusMessage, copy };
}

export interface TripodChipsProps {
  code?: string;
  tripodNames?: readonly string[];
  prefix?: string;
}

/**
 * Renders color-coded Lost Ark tripod digits (`3-1-2`) matching the top Build Sheet palette.
 */
export function TripodChips({ code, tripodNames, prefix = 'tripod' }: TripodChipsProps) {
  if (!code) return null;

  const digits = code
    .split('-')
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 3);

  if (digits.length === 0) return null;

  return (
    <span className="inline-flex shrink-0 items-center gap-1" aria-label={`Триподы ${code}`}>
      {digits.map((digit, index) => {
        const tier = (index + 1) as 1 | 2 | 3;
        const tierStyle = TRIPOD_TIER_STYLE[tier];
        const tripodName = tripodNames?.[index];
        return (
          <span
            key={`${prefix}-${tier}-${digit}`}
            title={tripodName ? `Ряд ${tier}: ${tripodName}` : `Ряд ${tier}: слот ${digit}`}
            className="font-tabular inline-flex h-[19px] min-w-[19px] items-center justify-center rounded-[4px] border px-1 text-[11px] font-semibold leading-none"
            style={{
              color: tierStyle.color,
              backgroundColor: tierStyle.bg,
              borderColor: tierStyle.border,
            }}
          >
            {digit}
          </span>
        );
      })}
    </span>
  );
}

export function isNumericToken(value: string): boolean {
  return /^[\d/+-]+$/.test(value.trim());
}
