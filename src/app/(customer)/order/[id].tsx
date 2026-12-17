import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../../../components/Header';
import { OrderProgress } from '../../../components/OrderStatus';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { useOrderUpdates } from '../../../hooks/useOrderUpdates';
import { colors, typography } from '../../../theme';
import type { Order } from '../../../types/restaurant';
import { rand } from '../../../utils/formatters';

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Receipt key={id} id={id} />;
}

function Receipt({ id }: { id: string }) {
  const { data: order, error, retry } = useOrderUpdates<Order>('/' + encodeURIComponent(id));
  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="Order details" showBack />
      <ScrollView contentContainerStyle={styles.page}>
        {!!error && <>
          <Text accessibilityRole="alert" style={typography.caption}>{error}</Text>
          <PrimaryButton title="Try again" variant="secondary" onPress={retry} />
        </>}
        {!order && !error && <ActivityIndicator color={colors.espresso} />}
        {order && <>
          <Text style={typography.title}>Order #{order.id.slice(0, 8).toUpperCase()}</Text>
          <Text style={typography.caption}>{new Date(order.createdAt).toLocaleString('en-ZA')}</Text>
          <OrderProgress status={order.status} />
          <Text style={typography.label}>Delivery address</Text>
          <Text style={typography.body}>{order.deliveryAddress}</Text>
          <Text style={typography.title}>Receipt</Text>
          {order.items.map(item => (
            <View key={item.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={typography.body}>{item.quantity} × {item.name}</Text>
                {!!item.options && <Text style={typography.caption}>{item.options}</Text>}
              </View>
              <Text style={typography.label}>{rand(item.totalCents)}</Text>
            </View>
          ))}
          <View style={styles.row}>
            <Text style={typography.caption}>Subtotal</Text>
            <Text style={typography.body}>{rand(order.subtotalCents)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={typography.caption}>Delivery</Text>
            <Text style={typography.body}>{rand(order.deliveryFeeCents)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={typography.label}>Total paid</Text>
            <Text style={typography.title}>{rand(order.totalCents)}</Text>
          </View>
        </>}
        <PrimaryButton title="Back to menu" onPress={() => router.dismissTo('/(customer)/categories')} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  page: { padding: 22, gap: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
});
