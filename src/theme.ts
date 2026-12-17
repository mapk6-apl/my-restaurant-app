import { Platform, StyleSheet } from 'react-native';

export const colors = {
  espresso: '#38261D',
  cream: '#FFFCF6',
  oat: '#F3ECE2',
  mocha: '#736457',
  latte: '#DCC9B6',
  error: '#A32D26',
};

export const typography = StyleSheet.create({
  brand: {
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
    fontStyle: 'italic',
    fontSize: 38,
    color: colors.espresso,
  },
  headline: { fontSize: 32, lineHeight: 38, fontWeight: '600', color: colors.espresso },
  title: { fontSize: 24, fontWeight: '600', color: colors.espresso },
  body: { fontSize: 16, lineHeight: 23, color: colors.espresso },
  label: { fontSize: 14, fontWeight: '600', color: colors.espresso },
  caption: { fontSize: 14, lineHeight: 20, color: colors.mocha },
});
