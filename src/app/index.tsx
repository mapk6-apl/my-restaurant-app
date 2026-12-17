import { AccountLink } from '../components/AccountLink';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, typography } from '../theme';

export default function WelcomeScreen() {
  const router = useRouter();
  const start = () => router.push('/(auth)/register');

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.copy}>
          <Text style={typography.brand}>sombr</Text>
          <Text style={typography.headline}>{'A slower start\nto your day.'}</Text>
          <Text style={typography.body}>Fresh coffee. Warm pastries.</Text>
        </View>
        <Image
          source={require('../../assets/images/iced-latte.png')}
          contentFit="cover"
          accessibilityLabel="Iced latte"
          style={styles.photo}
        />
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton title="Get started   ›" onPress={start} />
        <PrimaryButton title="Browse menu" variant="secondary" onPress={() => router.push('/(customer)/categories')} />
        <AccountLink fromWelcome />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { flexGrow: 1, justifyContent: 'space-evenly', gap: 20, padding: 14 },
  copy: { gap: 16, paddingHorizontal: 10 },
  photo: { width: '100%', maxWidth: 480, aspectRatio: 1, alignSelf: 'center', borderRadius: 16 },
  footer: { gap: 10, width: '100%', maxWidth: 500, alignSelf: 'center', padding: 20 },
});
