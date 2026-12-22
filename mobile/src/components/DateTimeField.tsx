import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { colors, isLight } from '@/lib/theme';
import { formatWhen } from '@/lib/format';
import { getStyles } from './ui';

// Native date + time picker. Android shows the date dialog, then the time dialog.
export function DateTimeField({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const [mode, setMode] = useState<'date' | 'time' | null>(null);

  const handle = (e: DateTimePickerEvent, picked?: Date) => {
    if (e.type === 'dismissed' || !picked) return setMode(null);
    const next = new Date(value);
    if (mode === 'date') next.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
    else next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
    onChange(next);
    setMode(Platform.OS === 'android' && mode === 'date' ? 'time' : Platform.OS === 'ios' ? mode : null);
  };

  return (
    <View>
      <Pressable onPress={() => setMode('date')} style={[getStyles().input, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
        <Ionicons name="calendar-outline" size={18} color={colors.primary} />
        <Text style={{ color: colors.text, fontSize: 16 }}>{formatWhen(value.toISOString())}</Text>
      </Pressable>
      {mode ? (
        <DateTimePicker value={value} mode={mode} minimumDate={mode === 'date' ? new Date() : undefined} onChange={handle} themeVariant={isLight() ? 'light' : 'dark'} />
      ) : null}
      {Platform.OS === 'ios' && mode ? (
        <Pressable onPress={() => setMode(mode === 'date' ? 'time' : null)} style={{ alignSelf: 'flex-end', padding: 8 }}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{mode === 'date' ? 'Next: time' : 'Done'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
