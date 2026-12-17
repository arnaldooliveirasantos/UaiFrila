import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { Logo } from '../../components/Logo';

// Tela de acesso rápido: aparece na abertura quando a digital/PIN foi
// ativada depois do primeiro login (useAuth().bloqueado). Tenta
// desbloquear sozinha ao abrir (uma vez) e mantém o botão grande para
// tentar de novo. Quem preferir, entra com o código do e-mail — isso
// desativa o acesso rápido neste aparelho (entrarComCodigo).
function mascararEmail(email: string | null): string {
  if (!email || !email.includes('@')) return '';
  const [usuario, dominio] = email.split('@');
  const visivel = usuario.slice(0, 1);
  return `${visivel}${'*'.repeat(Math.max(3, usuario.length - 1))}@${dominio}`;
}

export function TelaBloqueio() {
  const { styles, palette } = useTheme();
  const { emailBloqueio, desbloquear, entrarComCodigo } = useAuth();
  const [erro, setErro] = useState('');
  const [desbloqueando, setDesbloqueando] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const tentouAoAbrir = useRef(false);
  const montada = useRef(true);

  useEffect(() => {
    montada.current = true;
    return () => { montada.current = false; };
  }, []);

  const tentarDesbloquear = useCallback(async () => {
    if (desbloqueando) return;
    setDesbloqueando(true);
    setErro('');
    try {
      await desbloquear();
      // Sucesso: o RootNavigator troca para as abas; esta tela sai.
    } catch (e: any) {
      if (montada.current) {
        setErro(e?.message || 'Não foi possível confirmar sua identidade neste aparelho');
      }
    } finally {
      if (montada.current) setDesbloqueando(false);
    }
  }, [desbloqueando, desbloquear]);

  useEffect(() => {
    if (tentouAoAbrir.current) return;
    tentouAoAbrir.current = true;
    tentarDesbloquear();
    // Só na abertura: tentarDesbloquear muda a cada render e não deve
    // disparar a digital de novo sozinho.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const entrarComEmail = async () => {
    if (saindo) return;
    setSaindo(true);
    setErro('');
    try {
      await entrarComCodigo();
      // O RootNavigator volta para a tela inicial/login.
    } catch (e: any) {
      if (montada.current) setErro(e?.message || 'Não foi possível sair do acesso rápido');
    } finally {
      if (montada.current) setSaindo(false);
    }
  };

  const emailMascarado = mascararEmail(emailBloqueio);

  return (
    <TelaBase>
      <View style={{ alignItems: 'center', marginTop: 24, marginBottom: 16 }}>
        <Logo />
      </View>
      <Text style={[styles.title, { textAlign: 'center' }]}>Bem-vindo de volta</Text>
      <Text style={[styles.subtitle, { textAlign: 'center' }]}>
        Confirme com a digital, o PIN ou o método de desbloqueio deste aparelho
        {emailMascarado ? ` para entrar como ${emailMascarado}.` : ' para entrar.'}
      </Text>
      <ErrorBox msg={erro} />
      <View style={{ alignItems: 'center', marginVertical: 24 }}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Desbloquear com digital ou PIN do aparelho"
          disabled={desbloqueando}
          onPress={tentarDesbloquear}
          style={{
            width: 112, height: 112, borderRadius: 56,
            borderWidth: 3, borderColor: palette.border,
            backgroundColor: palette.accent,
            alignItems: 'center', justifyContent: 'center',
            opacity: desbloqueando ? 0.55 : 1,
          }}>
          <Icone nome="lock" tamanho={48} cor={palette.border} />
        </TouchableOpacity>
        <Text style={[styles.caption, { marginTop: 12 }]}>
          {desbloqueando ? 'Aguardando confirmação do aparelho…' : 'Toque para desbloquear'}
        </Text>
      </View>
      <AppButton
        title={desbloqueando ? 'Aguardando…' : 'Desbloquear'}
        loading={desbloqueando}
        onPress={tentarDesbloquear}
      />
      <TouchableOpacity
        accessibilityRole="button"
        disabled={saindo}
        onPress={entrarComEmail}
        style={{ alignItems: 'center', paddingVertical: 16, opacity: saindo ? 0.55 : 1 }}>
        <Text style={styles.linkText}>
          {saindo ? 'Saindo…' : 'Entrar com código do e-mail'}
        </Text>
      </TouchableOpacity>
      <Text style={[styles.caption, { textAlign: 'center' }]}>
        Entrar com o código do e-mail desativa o acesso rápido neste aparelho.
      </Text>
    </TelaBase>
  );
}
