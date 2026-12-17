import React from 'react';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../context/ThemeContext';

// Icones do app (Feather, fonte embutida em
// android/app/src/main/assets/fonts/Feather.ttf).
export function Icone({ nome, tamanho = 24, cor }: { nome: string; tamanho?: number; cor?: string }) {
  const { palette } = useTheme();
  return <Feather name={nome} size={tamanho} color={cor || palette.text} />;
}
