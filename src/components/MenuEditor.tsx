import { Image } from 'expo-image';
import * as Picker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { adminRequest } from '../services/adminService';
import { imageUrl } from '../services/api';
import { colors, typography } from '../theme';
import type { MenuItem } from '../types/restaurant';
import { rand } from '../utils/formatters';
import { CustomInput } from './CustomInput';
import { PrimaryButton } from './PrimaryButton';

type Props = { item?: MenuItem; close: () => void; refresh: () => void };

export function MenuEditor({ item, close, refresh }: Props) {
  const [name, setName] = useState(item?.name ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [category, setCategory] = useState(item?.category ?? 'Coffee');
  const [price, setPrice] = useState(item ? (item.basePriceCents / 100).toFixed(2) : '');
  const [available, setAvailable] = useState(item?.available ?? true);
  const [photo, setPhoto] = useState<Picker.ImagePickerAsset>();
  const [busy, setBusy] = useState(false);
  const preview = photo?.uri ?? (item && imageUrl(item.imageUrl));
  const amount = price.trim().replace(',', '.');
  const cents = Math.round(Number(amount) * 100);
  const valid = /^\d{1,6}(\.\d{1,2})?$/.test(amount) && cents > 0;

  async function pick(camera: boolean) {
    try {
      if (camera && !(await Picker.requestCameraPermissionsAsync()).granted) {
        Alert.alert('Camera access needed', 'Allow camera access in Settings or choose a photo.');
        return;
      }
      const options: Picker.ImagePickerOptions = {
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.55, base64: true,
      };
      const result = camera ? await Picker.launchCameraAsync(options) : await Picker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset.base64 || asset.base64.length > 2796204) {
        Alert.alert('Choose a smaller photo', 'Crop the photo or choose an image under 2 MB.');
        return;
      }
      setPhoto(asset);
    } catch {
      Alert.alert('Photo unavailable', 'Check your permissions or choose another photo.');
    }
  }

  async function submit(remove = false) {
    if (busy) return;
    if (!remove && (!name.trim() || !description.trim() || !valid || !preview)) {
      Alert.alert('Check the item', 'Include a photo, name, description and a positive price with up to two decimals.');
      return;
    }
    setBusy(true);
    try {
      await adminRequest(item ? '/menu/' + item.id : '/menu', {
        method: remove ? 'DELETE' : item ? 'PUT' : 'POST',
        body: remove ? undefined : JSON.stringify({
          name, description, category, available, basePriceCents: cents, photo: photo?.base64,
        }),
      });
      refresh();
      close();
    } catch (error) {
      Alert.alert('Menu update failed', error instanceof Error ? error.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={() => { if (!busy) close(); }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
        <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 20 }}>
          <View style={styles.row}>
            <Text style={typography.title}>{item ? 'Edit item' : 'Add item'}</Text>
            <Pressable disabled={busy} onPress={close} accessibilityRole="button">
              <Text style={[typography.label, { lineHeight: 44 }]}>Cancel</Text>
            </Pressable>
          </View>
          {preview && <Image source={{ uri: preview }} style={{ height: 188, borderRadius: 16 }} />}
          <View style={styles.row}>
            {['Choose photo', 'Camera'].map((title, index) => (
              <PrimaryButton key={title} variant="secondary" title={title} style={{ flex: 1 }}
                disabled={busy} onPress={() => pick(index === 1)} />
            ))}
          </View>
          <CustomInput label="Item name" value={name} onChangeText={setName} editable={!busy} />
          <CustomInput label="Description" multiline value={description} onChangeText={setDescription} editable={!busy} />
          {item ? <Text style={[typography.caption, { marginBottom: 12 }]}>Category · {category}</Text> :
            <View style={styles.row}>
              {['Coffee', 'Food'].map(value => (
                <PrimaryButton key={value} title={value} variant={category === value ? 'primary' : 'secondary'}
                  style={{ flex: 1 }} disabled={busy} onPress={() => setCategory(value)} />
              ))}
            </View>}
          <CustomInput label={category === 'Coffee' ? 'Small price (R)' : 'Price (R)'} value={price}
            onChangeText={setPrice} keyboardType="decimal-pad" editable={!busy} />
          {category === 'Coffee' && valid && <Text style={typography.caption}>
            Medium {rand(cents + 500)} · Large {rand(cents + 1500)}
          </Text>}
          <View style={styles.row}>
            <Text style={typography.body}>Available</Text>
            <Switch accessibilityLabel="Available" value={available} onValueChange={setAvailable} disabled={busy} />
          </View>
          <PrimaryButton title="Save item" isLoading={busy} onPress={() => submit()} />
          {item && <PrimaryButton title="Delete item" variant="danger" disabled={busy} style={{ marginTop: 12 }}
            onPress={() => Alert.alert(`Delete ${item.name}?`, 'Past receipts will keep this item.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => submit(true) },
            ])} />}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginVertical: 14 },
});
