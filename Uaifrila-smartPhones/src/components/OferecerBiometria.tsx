import React, { useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { AppButton, ErrorBox } from './AppButton';
import { Icone } from './Icone';

// Oferta de acesso rápido depois do primeiro login por código: aparece
// quando useAuth().oferecerBiometria está ativo. Ativar guarda a sessão
// no cofre do aparelho, liberada só com digital/PIN/método de
// desbloqueio; "Agora não" só fecha a oferta nesta sessão.
export function OferecerBiometria() {
  const { styles, palette } = useTheme();
  const { oferecerBiometria, ativarAcessoRapido, recusarAcessoRapido } = useAuth();
  const [erro, setErro] = useState('');
  const [ativando, setAtivando] = useState(false);

  const ativar = async () => {
    if (ativando) return;
    setAtivando(true);
    setErro('');
    try {
      await ativarAcessoRapido();
      // Sucesso: oferecerBiometria desliga e o modal fecha sozinho.
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível ativar o acesso rápido neste aparelho');
    } finally {
      setAtivando(false);
    }
  };

  return (
    <Modal
      visible={oferecerBiometria}
      transparent
      animationType="slide"
      onRequestClose={recusarAcessoRapido}>
      <View style={{
        flex: 1, justifyContent: 'flex-end',
        paddingHorizontal: 20, paddingBottom: 24,
      }}>
        <View pointerEvents="none" style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: palette.bg, opacity: 0.85,
        }} />
        <View style={[styles.card, { marginBottom: 0 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <View style={{
              width: 56, height: 56, borderRadius: 28,
              borderWidth: 2, borderColor: palette.border,
              backgroundColor: palette.accent,
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Icone nome="smartphone" tamanho={28} cor={palette.border} />
            </View>
            <Text style={[styles.title, { flex: 1, marginBottom: 0 }]}>Ativar acesso rápido?</Text>
          </View>
          <Text style={[styles.body, { marginBottom: 12 }]}>
            Da próxima vez, você entra confirmando com a digital, o PIN ou o
            método de desbloqueio deste aparelho, sem esperar o código do e-mail.
            Sua sessão fica guardada no cofre do aparelho e só sai com essa confirmação.
          </Text>
          <ErrorBox msg={erro} />
          <View style={{ gap: 12 }}>
            <AppButton
              title={ativando ? 'Ativando…' : 'Ativar acesso rápido'}
              loading={ativando}
              onPress={ativar}
            />
            <AppButton
              title="Agora não"
              variant="secondary"
              disabled={ativando}
              onPress={recusarAcessoRapido}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
