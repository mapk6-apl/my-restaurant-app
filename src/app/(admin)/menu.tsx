import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../../components/Header';
import { MenuEditor } from '../../components/MenuEditor';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAdminUpdates } from '../../hooks/useAdminUpdates';
import { adminRequest } from '../../services/adminService';
import { imageUrl } from '../../services/api';
import { colors, typography } from '../../theme';
import type { MenuItem } from '../../types/restaurant';
import { rand } from '../../utils/formatters';

export default function MenuManagement() {
  const { data, error, refresh } = useAdminUpdates<MenuItem[]>('/menu', 30000);
  const [editor, setEditor] = useState<MenuItem | 'new'>();
  const [busy, setBusy] = useState('');

  async function toggle(item: MenuItem) {
    setBusy(item.id);
    try {
      await adminRequest('/menu/' + item.id, {
        method: 'PATCH', body: JSON.stringify({ available: !item.available }),
      });
      await refresh();
    } catch (reason) {
      Alert.alert('Could not change availability', reason instanceof Error ? reason.message : 'Try again.');
    } finally {
      setBusy('');
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="Manage menu" showBack />
      <FlatList data={data} keyExtractor={item => item.id} contentContainerStyle={styles.content}
        ListHeaderComponent={error ? <>
          <Text style={typography.caption}>{error}</Text>
          <PrimaryButton title="Try again" onPress={refresh} variant="secondary" />
        </> : <Text style={typography.caption}>Tap a dish to edit. Tap its availability to change it.</Text>}
        ListEmptyComponent={error ? undefined : data ? <Text style={typography.body}>No menu items yet.</Text>
          : <ActivityIndicator color={colors.espresso} />}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${item.name}`}
              disabled={!!busy} onPress={() => setEditor(item)}>
              <Image source={{ uri: imageUrl(item.imageUrl) }} style={styles.photo} />
            </Pressable>
            <View style={{ flex: 1, gap: 6 }}>
              <Pressable accessibilityRole="button" style={styles.info} disabled={!!busy} onPress={() => setEditor(item)}>
                <Text style={[typography.label, { flex: 1 }]}>{item.name}</Text>
                <Text style={typography.label}>{rand(item.priceCents)}</Text>
              </Pressable>
              <Pressable accessibilityRole="switch" accessibilityState={{ checked: item.available }}
                accessibilityLabel={`${item.name} availability`} disabled={!!busy}
                style={[styles.stock, item.available && { backgroundColor: colors.espresso }]}
                onPress={() => toggle(item)}>
                {busy === item.id ? <ActivityIndicator color={item.available ? colors.cream : colors.espresso} /> :
                  <Text style={[typography.label, item.available && { color: colors.cream }]}>
                    {item.available ? 'Available' : 'Sold out'}
                  </Text>}
              </Pressable>
            </View>
          </View>
        )} />
      <View style={{ padding: 18 }}>
        <PrimaryButton title="+ Add menu item" disabled={!!busy} onPress={() => setEditor('new')} />
      </View>
      {editor && <MenuEditor item={editor === 'new' ? undefined : editor}
        close={() => setEditor(undefined)} refresh={refresh} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 18, gap: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photo: { height: 96, width: 96, borderRadius: 16, backgroundColor: colors.oat },
  info: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 12, minHeight: 46,
    backgroundColor: colors.oat, borderRadius: 12 },
  stock: { minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.oat, borderRadius: 22 },
});
