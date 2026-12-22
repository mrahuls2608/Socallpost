import { createElement } from 'react';
import { View } from 'react-native';
import { colors, isLight } from '@/lib/theme';
import { toLocalInput } from '@/lib/format';

// Browser fallback: the native picker is not available on web.
export function DateTimeField({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  return (
    <View>
      {createElement('input', {
        type: 'datetime-local',
        value: toLocalInput(value),
        min: toLocalInput(new Date()),
        onChange: (e: { target: { value: string } }) => {
          const d = new Date(e.target.value);
          if (!Number.isNaN(d.getTime())) onChange(d);
        },
        style: {
          background: colors.surface,
          color: colors.text,
          border: `1px solid ${colors.border}`,
          borderRadius: 12,
          padding: '13px 14px',
          fontSize: 16,
          colorScheme: isLight() ? 'light' : 'dark',
          fontFamily: 'inherit',
        },
      })}
    </View>
  );
}
