import { useMemo, useState, type ReactNode, type Ref } from 'react';
import Animated, { cubicBezier, useReducedMotion, type CSSStyle } from 'react-native-reanimated';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, type TextInputProps, type TextInputInstance, type ViewStyle, type StyleProp, RefreshControl } from 'react-native';
import { Text, TextInput } from '@/components/Text';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '@/lib/theme';
import { drop, pop, rise } from '@/lib/motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Press feedback: shrinks a little the moment a finger lands (not when it lifts),
// in 120ms, so every tap feels physical. A CSS transition; no per-frame JS.
function usePressScale(scale = 0.97) {
  const [pressed, setPressed] = useState(false);
  return {
    handlers: { onPressIn: () => setPressed(true), onPressOut: () => setPressed(false), pressRetentionOffset: 16 },
    style: [pressStyles.base, pressed && { transform: [{ scale }] }],
  };
}

const pressStyles: { base: CSSStyle<ViewStyle> } = {
  base: {
    transform: [{ scale: 1 }],
    transitionProperty: ['transform', 'backgroundColor', 'borderColor'],
    transitionDuration: '120ms',
    transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
  },
};

/** Fades and rises its children into place when it first mounts; `index` staggers siblings. */
export function Appear({ children, index = 0, delay = 0, style }: { children: ReactNode; index?: number; delay?: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const motion = useMemo(() => (reduced ? null : rise(index, delay)), [reduced, index, delay]);
  return (
    <Animated.View style={[style, motion]}>
      {children}
    </Animated.View>
  );
}

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  refreshing,
  onRefresh,
  padded = true,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  refreshing?: boolean;
  onRefresh?: () => void;
  padded?: boolean;
}) {
  return (
    <SafeAreaView style={getStyles().screen} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[padded && getStyles().padded, { paddingBottom: 40 }]}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.textMuted} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, padded && getStyles().padded]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Title({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={getStyles().title}>{children}</Text>
      {sub ? <Text style={getStyles().subtitle}>{sub}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View style={getStyles().sectionRow}>
      <Text style={getStyles().section}>{children}</Text>
      {action}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const press = usePressScale(0.98);
  if (onPress)
    return (
      <AnimatedPressable onPress={onPress} {...press.handlers} style={[getStyles().card, style, ...press.style]}>
        {children}
      </AnimatedPressable>
    );
  return <View style={[getStyles().card, style]}>{children}</View>;
}

type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
};

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style, small }: ButtonProps) {
  const bg = { primary: colors.primary, secondary: colors.surfaceAlt, ghost: 'transparent', danger: 'transparent' }[variant];
  const fg = { primary: '#fff', secondary: colors.text, ghost: colors.primary, danger: colors.danger }[variant];
  const press = usePressScale();
  return (
    <AnimatedPressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      {...press.handlers}
      style={[
        getStyles().button,
        small && getStyles().buttonSmall,
        { backgroundColor: bg, opacity: disabled ? 0.45 : 1 },
        variant === 'danger' && { borderWidth: 1, borderColor: colors.danger + '66' },
        variant === 'secondary' && { borderWidth: 1, borderColor: colors.border },
        style,
        ...press.style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={fg} style={{ marginRight: 8 }} /> : null}
          <Text style={[getStyles().buttonText, small && { fontSize: 14 }, { color: fg }]}>{title}</Text>
        </>
      )}
    </AnimatedPressable>
  );
}

/** A round icon button with the same press feedback as Button. */
export function IconButton({ icon, onPress, label, size = 46 }: { icon: keyof typeof Ionicons.glyphMap; onPress: () => void; label: string; size?: number }) {
  const press = usePressScale(0.92);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      {...press.handlers}
      style={[{ width: size, height: size, borderRadius: size / 2.9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, ...press.style]}
    >
      <Ionicons name={icon} size={size * 0.48} color="#fff" />
    </AnimatedPressable>
  );
}

export function Field({
  label,
  hint,
  error,
  ref,
  ...props
}: TextInputProps & { label?: string; hint?: string; error?: string; ref?: Ref<TextInputInstance> }) {
  // Password fields get an eye button to show or hide what was typed.
  const isPassword = !!props.secureTextEntry;
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ marginBottom: 16 }}>
      {label ? <Text style={getStyles().label}>{label}</Text> : null}
      <View>
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textFaint}
          {...props}
          secureTextEntry={isPassword && !visible}
          style={[
            getStyles().input,
            props.multiline && { minHeight: 110, textAlignVertical: 'top' },
            isPassword && { paddingRight: 52 },
            error ? { borderColor: colors.danger } : null,
            props.style,
          ]}
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            onPress={() => setVisible((v) => !v)}
            hitSlop={6}
            style={{ position: 'absolute', right: 4, top: 0, bottom: 0, width: 46, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={21} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={[getStyles().hint, { color: colors.danger }]}>{error}</Text> : hint ? <Text style={getStyles().hint}>{hint}</Text> : null}
    </View>
  );
}

/** A live checklist under a new password, so people see what's missing while typing. */
export function PasswordRules({ password }: { password: string }) {
  const rules = [
    { ok: password.length >= 8, label: '8+ characters' },
    { ok: /[a-zA-Z]/.test(password), label: 'A letter' },
    { ok: /\d/.test(password), label: 'A number' },
  ];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: -6, marginBottom: 18 }}>
      {rules.map((r) => (
        <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Ionicons name={r.ok ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={r.ok ? colors.success : colors.textFaint} />
          <Text style={{ color: r.ok ? colors.text : colors.textFaint, fontSize: 13 }}>{r.label}</Text>
        </View>
      ))}
    </View>
  );
}

export const passwordOk = (p: string) => p.length >= 8 && /[a-zA-Z]/.test(p) && /\d/.test(p);
export const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

export function Badge({ label, color = colors.textMuted }: { label: string; color?: string }) {
  return (
    <View style={[getStyles().badge, { backgroundColor: color + '22', borderColor: color + '55' }]}>
      <Text style={[getStyles().badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function Empty({ icon, title, text, action }: { icon: keyof typeof Ionicons.glyphMap; title: string; text?: string; action?: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <Appear style={getStyles().empty}>
      <Animated.View style={[getStyles().emptyIcon, reduced ? null : pop()]}>
        {/* A slow float, only on empty states, so the screen doesn't look frozen. */}
        <Animated.View style={reduced ? null : floatStyle.float}>
          <Ionicons name={icon} size={28} color={colors.primary} />
        </Animated.View>
      </Animated.View>
      <Text style={getStyles().emptyTitle}>{title}</Text>
      {text ? <Text style={getStyles().emptyText}>{text}</Text> : null}
      {action ? <View style={{ marginTop: 16, alignSelf: 'stretch' }}>{action}</View> : null}
    </Appear>
  );
}

const floatStyle: { float: CSSStyle<ViewStyle> } = {
  float: {
    animationName: { '0%': { transform: [{ translateY: 0 }] }, '50%': { transform: [{ translateY: -4 }] }, '100%': { transform: [{ translateY: 0 }] } },
    animationDuration: '3200ms',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-in-out',
  },
};

export function ErrorBanner({ message }: { message?: string | null }) {
  const reduced = useReducedMotion();
  if (!message) return null;
  return (
    <Animated.View style={[getStyles().error, reduced ? null : drop()]}>
      <Ionicons name="alert-circle" size={18} color={colors.danger} />
      <Text style={getStyles().errorText}>{message}</Text>
    </Animated.View>
  );
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, backgroundColor: colors.bg }}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

export function Chip({ label, selected, onPress, color = colors.primary, icon }: { label: string; selected?: boolean; onPress?: () => void; color?: string; icon?: ReactNode }) {
  const press = usePressScale(0.95);
  return (
    <AnimatedPressable onPress={onPress} {...press.handlers} style={[getStyles().chip, selected && { backgroundColor: color + '26', borderColor: color }, ...press.style]}>
      {icon}
      <Text style={[getStyles().chipText, selected && { color: colors.text }]}>{label}</Text>
    </AnimatedPressable>
  );
}

export function PageDot({ color, name, size = 40 }: { color: string; name: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.42 }}>{name.trim().charAt(0).toUpperCase() || '?'}</Text>
    </View>
  );
}

function makeStyles() {
  return StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  padded: { paddingHorizontal: 20, paddingTop: 12 },
  title: { color: colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: colors.textMuted, fontSize: 15, marginTop: 4, lineHeight: 21 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 10 },
  section: { color: colors.textMuted, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border },
  button: { height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', paddingHorizontal: 18 },
  buttonSmall: { height: 38, paddingHorizontal: 14, borderRadius: 10 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 13, color: colors.text, fontSize: 16 },
  hint: { color: colors.textFaint, fontSize: 12, marginTop: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  empty: { alignItems: 'center', padding: 28, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed' },
  emptyIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: colors.primary + '1F', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  emptyText: { color: colors.textMuted, fontSize: 14, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  error: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: colors.danger + '1A', borderColor: colors.danger + '55', borderWidth: 1, borderRadius: radius.md, padding: 12, marginBottom: 16 },
  errorText: { color: colors.text, flex: 1, fontSize: 14, lineHeight: 20 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  chipText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  });
}

// Rebuilt when the palette changes (Light/Dark), cached otherwise.
let cache: { bg: string; styles: ReturnType<typeof makeStyles> } | null = null;
export function getStyles() {
  if (!cache || cache.bg !== colors.bg) cache = { bg: colors.bg, styles: makeStyles() };
  return cache.styles;
}
