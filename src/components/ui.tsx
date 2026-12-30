import { Host, Switch as NativeSwitch } from '@expo/ui';
import { Slider } from '@expo/ui/community/slider';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, Text, TextInput, View, type TextProps, type TextStyle } from 'react-native';

import { snap, type Range } from '@/lib/deal';
import { useTheme, type Theme } from '@/theme';

type AndroidIcon = Extract<NonNullable<Extract<SymbolViewProps['name'], object>['android']>, string>;

const sizes = {
  title: { fontSize: 24, fontWeight: '700' },
  heading: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 16 },
  small: { fontSize: 14 },
} satisfies Record<string, TextStyle>;

export function Txt({
  kind = 'body',
  color = 'ink',
  style,
  ...rest
}: TextProps & { kind?: keyof typeof sizes; color?: keyof Theme }) {
  const theme = useTheme();
  return <Text {...rest} style={[sizes[kind], { color: theme[color] }, style]} />;
}

export function Icon({ name, color = 'ink', size = 24 }: { name: AndroidIcon; color?: keyof Theme; size?: number }) {
  const theme = useTheme();
  return (
    <SymbolView name={{ android: name, web: name }} tintColor={theme[color]} size={size} />
  );
}

export function Card({ children, tone = 'card' }: { children: ReactNode; tone?: 'card' | 'warnSoft' | 'accentSoft' }) {
  const theme = useTheme();
  return (
    <View style={{ backgroundColor: theme[tone], borderRadius: 16, padding: 16, gap: 12 }}>
      {children}
    </View>
  );
}

export function Btn({
  label,
  onPress,
  kind = 'plain',
  icon,
  disabled,
  grow,
}: {
  label: string;
  onPress: () => void;
  kind?: 'main' | 'plain' | 'danger';
  icon?: AndroidIcon;
  disabled?: boolean;
  grow?: boolean;
}) {
  const theme = useTheme();
  const color = kind === 'main' ? 'onAccent' : kind === 'danger' ? 'warn' : 'accent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: theme.line }}
      style={{
        minHeight: 48,
        flexGrow: grow ? 1 : 0,
        flexShrink: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 24,
        overflow: 'hidden',
        opacity: disabled ? 0.45 : 1,
        borderWidth: kind === 'main' ? 0 : 1,
        borderColor: kind === 'danger' ? theme.warn : theme.line,
        backgroundColor: kind === 'main' ? theme.accent : theme.card,
      }}>
      {icon && <Icon name={icon} color={color} size={20} />}
      <Txt color={color} style={{ fontWeight: '600', flexShrink: 1, textAlign: 'center' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** One choice out of several. */
export function Choices<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T | null;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => (
        <Chip key={o.value} role="radio" on={o.value === value} label={o.label} onPress={() => onChange(o.value)} />
      ))}
    </View>
  );
}

export function Chip({
  label,
  on,
  onPress,
  role = 'checkbox',
  disabled,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  role?: 'checkbox' | 'radio';
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked: on, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        opacity: disabled ? 0.45 : 1,
        minHeight: 48,
        minWidth: 48,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 14,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: on ? theme.accent : theme.line,
        backgroundColor: on ? theme.accent : theme.card,
      }}>
      <Txt color={on ? 'onAccent' : 'ink'} style={{ fontWeight: on ? '600' : '400' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChange,
  hint,
  error,
  numeric = true,
  onBlur,
  slider,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  error?: string | null;
  numeric?: boolean;
  onBlur?: () => void;
  /** Adds a slider below. `range` is null while it cannot be used yet. */
  slider?: { range: Range | null; value: number };
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Txt style={{ fontWeight: '600' }}>{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        inputMode={numeric ? 'decimal' : 'text'}
        maxLength={numeric ? 12 : 200}
        style={{
          minHeight: 50,
          fontSize: 18,
          color: theme.ink,
          backgroundColor: theme.card,
          borderWidth: 1,
          borderColor: error ? theme.warn : theme.line,
          borderRadius: 12,
          paddingHorizontal: 14,
        }}
      />
      {slider && (
        // Hidden from screen readers: the field above sets the same number.
        <View importantForAccessibility="no-hide-descendants">
          <Slider
            style={{ width: '100%' }}
            disabled={!slider.range}
            minimumValue={slider.range?.min ?? 0}
            maximumValue={slider.range?.max ?? 1}
            value={slider.range ? slider.value : 0}
            // Rounded here: the Android slider would draw a tick for every step.
            onValueChange={(v) => {
              if (!slider.range) return;
              const next = String(snap(v, slider.range));
              if (next !== value) onChange(next);
            }}
            minimumTrackTintColor={theme.accent}
            maximumTrackTintColor={theme.line}
            thumbTintColor={theme.accent}
          />
        </View>
      )}
      {error ? (
        <Txt kind="small" color="warn" accessibilityLiveRegion="polite">
          {error}
        </Txt>
      ) : hint ? (
        <Txt kind="small" color="muted">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

export function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontWeight: '600' }}>{label}</Txt>
        {hint && (
          <Txt kind="small" color="muted">
            {hint}
          </Txt>
        )}
      </View>
      <View importantForAccessibility="no-hide-descendants">
        <Host matchContents seedColor={theme.accent}>
          <NativeSwitch value={value} onValueChange={onChange} />
        </Host>
      </View>
    </Pressable>
  );
}

/** A label with its value. They wrap onto two lines when the text is large. */
export function Row({ label, value, strong, color = 'ink' }: { label: string; value: string; strong?: boolean; color?: keyof Theme }) {
  return (
    <View accessible style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16 }}>
      <Txt color="muted" style={{ flexShrink: 1 }}>
        {label}
      </Txt>
      <Txt color={color} style={{ fontWeight: strong ? '700' : '500', fontVariant: ['tabular-nums'] }}>
        {value}
      </Txt>
    </View>
  );
}

/** A record in a list that opens when tapped. */
export function ListItem({ title, detail, value, icon, color, onPress }: {
  title: string;
  detail?: string;
  value?: string;
  icon?: AndroidIcon;
  color?: keyof Theme;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      android_ripple={{ color: theme.line }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.line }}>
      {icon && <Icon name={icon} color={color} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontWeight: '600' }}>{title}</Txt>
        {!!detail && (
          <Txt kind="small" color="muted">
            {detail}
          </Txt>
        )}
      </View>
      {value && <Txt style={{ fontWeight: '600', fontVariant: ['tabular-nums'], flexShrink: 1 }}>{value}</Txt>}
      <Icon name="chevron_right" color="muted" size={20} />
    </Pressable>
  );
}

/** A bar with a mark on it, such as the cap or half the price. The text next to it says the same. */
export function Meter({ value, mark, color }: { value: number; mark: number; color: keyof Theme }) {
  const theme = useTheme();
  const percent = (n: number) => `${Math.min(1, Math.max(0, n)) * 100}%` as const;
  return (
    <View importantForAccessibility="no-hide-descendants" style={{ height: 22, justifyContent: 'center' }}>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: theme.line, overflow: 'hidden' }}>
        <View style={{ height: 10, width: percent(value), backgroundColor: theme[color] }} />
      </View>
      <View style={{ position: 'absolute', left: percent(mark), marginLeft: -2, width: 4, height: 22, borderRadius: 2, backgroundColor: theme.ink }} />
    </View>
  );
}
