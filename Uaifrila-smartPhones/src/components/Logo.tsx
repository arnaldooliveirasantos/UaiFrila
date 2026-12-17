import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Colors } from '../theme/colors';
export function Logo({ size = 56 }: { size?: number }) {
  const { palette } = useTheme();
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={[s.box, { width: size, height: size, backgroundColor: palette.text }]}>
        <Text style={[s.f, { fontSize: size * 0.55 }]}>f</Text>
        <Text style={[s.dot, { fontSize: size * 0.35 }]}>•</Text>
      </View>
      <Text style={[s.word, { color: palette.text }]}>uai<Text style={{ color: Colors.accent }}>frila</Text></Text>
    </View>
  );
}
const s = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  f: { color: Colors.accent, fontWeight: '900' },
  dot: { color: Colors.danger, fontWeight: '900' },
  word: { fontWeight: '900', textTransform: 'uppercase', fontSize: 18, marginTop: 6 },
});
