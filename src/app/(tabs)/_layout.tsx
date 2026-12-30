import { NativeTabs } from 'expo-router/native-tabs';

import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';

export default function TabsLayout() {
  const theme = useTheme();
  const { t } = useStore();
  return (
    <NativeTabs
      backgroundColor={theme.card}
      indicatorColor={theme.accentSoft}
      iconColor={{ default: theme.muted, selected: theme.accent }}
      labelStyle={{ default: { color: theme.muted }, selected: { color: theme.ink } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t.tabCheck}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="percent" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="deals">
        <NativeTabs.Trigger.Label>{t.tabDeals}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="receipt_long" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="rights">
        <NativeTabs.Trigger.Label>{t.tabRights}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="gavel" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>{t.tabSettings}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
