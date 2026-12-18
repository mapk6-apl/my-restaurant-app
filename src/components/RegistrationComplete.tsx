import { useRouter } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography } from '../theme';
import { Header } from './Header';
import { PaymentCards } from './PaymentCards';
import { PrimaryButton } from './PrimaryButton';

export function RegistrationComplete({ guestCart }: { guestCart?: string }) {
  const router = useRouter();

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.cream }}>
      <Header title="Account created" />
      <ScrollView contentContainerStyle={{ padding: 24 }}>
        <Text style={typography.title}>Add a payment method</Text>
        <Text style={typography.caption}>Optional. You can skip this step and add a card later in My profile.</Text>
        <PaymentCards />
        <PrimaryButton title={guestCart === '1' ? 'Continue to checkout' : 'Continue to menu'}
          onPress={() => router.replace(guestCart === '1'
            ? { pathname: '/(customer)/checkout', params: { guestCart } }
            : '/(customer)/categories')} />
      </ScrollView>
    </SafeAreaView>
  );
}
