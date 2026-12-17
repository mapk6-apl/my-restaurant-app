import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Dashboard } from '../services/adminService';
import { colors, typography } from '../theme';
import { rand } from '../utils/formatters';

export function SalesChart({ days }: Pick<Dashboard, 'days'>) {
  const [metric, setMetric] = useState<'salesCents' | 'orders'>('salesCents');
  const [date, setDate] = useState('');
  const selected = days.find(day => day.date === date) ?? days[days.length - 1];
  const max = Math.max(1, ...days.map(day => day[metric]));
  const total = days.reduce((sum, day) => sum + day[metric], 0);
  const format = (value: number) => metric === 'salesCents' ? rand(value) : String(value);

  return (
    <View style={styles.chart}>
      <Text style={typography.label}>Last 7 days</Text>
      <View style={styles.row}>
        {(['salesCents', 'orders'] as const).map(key => (
          <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: metric === key }}
            onPress={() => setMetric(key)} style={[styles.tab, metric === key && styles.active]}>
            <Text style={[typography.label, metric === key && styles.light]}>
              {key === 'salesCents' ? 'Sales' : 'Orders'}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={typography.title}>{format(total)}</Text>
      <View style={styles.row}>
        {days.map(day => {
          const weekday = new Date(day.date + 'T12:00:00').toLocaleDateString('en-ZA', { weekday: 'short' });
          const chosen = selected.date === day.date;
          return (
            <Pressable key={day.date} style={styles.column} onPress={() => setDate(day.date)}
              accessibilityRole="button" accessibilityState={{ selected: chosen }}
              accessibilityLabel={`${day.date}, ${format(day[metric])}`}>
              <View style={styles.track}>
                <View style={[styles.bar, { height: 100 * day[metric] / max }, chosen && styles.active]} />
              </View>
              <Text style={chosen ? typography.label : typography.caption}>{weekday}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text accessibilityLiveRegion="polite" style={typography.body}>
        {selected.date} · {format(selected[metric])}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { gap: 14, backgroundColor: colors.oat, borderRadius: 18, padding: 16 },
  row: { flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 22 },
  column: { flex: 1, alignItems: 'center', gap: 8 },
  track: { height: 100, width: '58%', justifyContent: 'flex-end', backgroundColor: colors.cream,
    borderRadius: 8, overflow: 'hidden' },
  bar: { backgroundColor: colors.latte, borderRadius: 8 },
  active: { backgroundColor: colors.espresso },
  light: { color: colors.cream },
});
