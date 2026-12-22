import { forwardRef } from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput, type TextInputInstance, type TextInputProps, type TextProps, type TextStyle } from 'react-native';

// Inter, the app's typeface. Android can't pick a weight from one custom
// font family, so each weight is its own family and we choose it here from
// the style's fontWeight.
export const FONT = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
};

const BY_WEIGHT: Record<string, string> = {
  '100': FONT.regular,
  '200': FONT.regular,
  '300': FONT.regular,
  '400': FONT.regular,
  normal: FONT.regular,
  '500': FONT.medium,
  '600': FONT.semibold,
  '700': FONT.bold,
  bold: FONT.bold,
  '800': FONT.extrabold,
  '900': FONT.extrabold,
};

export function fontFor(style: TextStyle | null | undefined) {
  if (style?.fontFamily) return null;
  return { fontFamily: BY_WEIGHT[String(style?.fontWeight ?? '400')] ?? FONT.regular, fontWeight: 'normal' as const };
}

export function Text({ style, ...props }: TextProps) {
  return <RNText {...props} style={[style, fontFor(StyleSheet.flatten(style))]} />;
}

export const TextInput = forwardRef<TextInputInstance, TextInputProps>(function TextInput({ style, ...props }, ref) {
  return <RNTextInput ref={ref} {...props} style={[style, fontFor(StyleSheet.flatten(style))]} />;
});
