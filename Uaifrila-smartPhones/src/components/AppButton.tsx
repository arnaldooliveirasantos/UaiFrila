import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export function AppButton({ title, onPress, loading, disabled, variant = 'primary', accessibilityLabel }: {
  title: string; onPress: () => void; loading?: boolean; disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'warning' | 'danger'; accessibilityLabel?: string;
}) {
  const { styles } = useTheme();
  const caixa = variant === 'primary' ? styles.buttonPrimary
    : variant === 'warning' ? styles.buttonWarning
    : variant === 'danger' ? styles.buttonDanger
    : styles.buttonSecondary;
  const texto = variant === 'primary' ? styles.buttonPrimaryText
    : variant === 'warning' ? styles.buttonWarningText
    : variant === 'danger' ? styles.buttonDangerText
    : styles.buttonSecondaryText;
  const inativo = loading || disabled;
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={accessibilityLabel || title}
      onPress={onPress} disabled={inativo} style={[caixa, inativo ? { opacity: 0.55 } : null]}>
      {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={texto}>{title}</Text>}
    </TouchableOpacity>
  );
}

export function ErrorBox({ msg }: { msg?: string }) {
  const { styles } = useTheme();
  return msg ? <View style={styles.errorBox}><Text style={styles.errorText}>{msg}</Text></View> : null;
}

export function SuccessBox({ msg }: { msg?: string }) {
  const { styles } = useTheme();
  return msg ? <View style={styles.successBox}><Text style={styles.successText}>{msg}</Text></View> : null;
}
