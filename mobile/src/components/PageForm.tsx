import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, pageColors } from '@/lib/theme';
import type { Page } from '@/lib/types';
import { Button, ErrorBanner, Field, PageDot, SectionTitle } from './ui';

export type PageInput = { name: string; description: string; category: string; color: string };

export function PageForm({ initial, submitLabel, onSubmit }: { initial?: Page; submitLabel: string; onSubmit: (v: PageInput) => Promise<void> }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [category, setCategory] = useState(initial?.category ?? '');
  const [color, setColor] = useState(initial?.color ?? pageColors[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ name: name.trim(), description: description.trim(), category: category.trim(), color });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <View>
      <View style={{ alignItems: 'center', marginBottom: 20 }}>
        <PageDot color={color} name={name || 'P'} size={72} />
      </View>
      <ErrorBanner message={error} />
      <Field label="Page name" value={name} onChangeText={setName} placeholder="e.g. Bloom Bakery" maxLength={80} />
      <Field label="Category (optional)" value={category} onChangeText={setCategory} placeholder="e.g. Food, Tech, Personal brand" maxLength={40} />
      <Field label="About (optional)" value={description} onChangeText={setDescription} placeholder="What this page is about. Claude uses it to match your voice." multiline maxLength={500} />
      <SectionTitle>Color</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        {pageColors.map((c) => (
          <Pressable key={c} onPress={() => setColor(c)} accessibilityLabel={`Color ${c}`} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c, alignItems: 'center', justifyContent: 'center', borderWidth: color === c ? 3 : 0, borderColor: colors.text }}>
            {color === c ? <Ionicons name="checkmark" size={20} color="#fff" /> : null}
          </Pressable>
        ))}
      </View>
      <Button title={submitLabel} onPress={submit} loading={busy} disabled={!name.trim()} />
    </View>
  );
}
