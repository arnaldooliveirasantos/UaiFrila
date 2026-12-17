// Login por digital / PIN / metodo de desbloqueio do aparelho.
//
// Como funciona: depois do primeiro login por codigo de e-mail, o app
// oferece ativar. O token da sessao e guardado no cofre do aparelho
// (Keychain/Keystore via react-native-keychain) com
// BIOMETRY_ANY_OR_DEVICE_PASSCODE: o sistema so entrega o token depois
// que a pessoa confirma a digital/rosto OU o PIN/padrao/senha que ela
// ja usa para desbloquear o celular. O app nunca ve nem guarda o PIN.
//
// O prompt usa react-native-biometrics com allowDeviceCredentials,
// entao o botao de fallback do sistema ("usar PIN") aparece sempre.
import ReactNativeBiometrics from 'react-native-biometrics';
import * as Keychain from 'react-native-keychain';
import AsyncStorage from '@react-native-async-storage/async-storage';

// v2: a v1 gravou chave RSA com este alias e o AES nao reutiliza a
// mesma chave (Could not encrypt data with alias). Nome novo = chave nova.
const SERVICO = 'uaifrila-sessao-biometria-v2';
const SERVICO_ANTIGO = 'uaifrila-sessao-biometria';
const CHAVE_ATIVA = 'uaifrila:biometria-ativa';
const CHAVE_EMAIL = 'uaifrila:biometria-email';

const rnBiometrics = new ReactNativeBiometrics({ allowDeviceCredentials: true });

export async function biometriaDisponivel(): Promise<{ disponivel: boolean; tipo?: string }> {
  try {
    const r = await rnBiometrics.isSensorAvailable();
    return { disponivel: !!r.available, tipo: r.biometryType };
  } catch {
    return { disponivel: false };
  }
}

export async function biometriaAtiva(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(CHAVE_ATIVA)) === '1';
  } catch {
    return false;
  }
}

export async function emailBiometria(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(CHAVE_EMAIL);
  } catch {
    return null;
  }
}

// Ativa: confirma a identidade no aparelho e guarda o token no cofre.
export async function ativarBiometria(email: string, token: string): Promise<void> {
  const { success, error } = await rnBiometrics.simplePrompt({
    promptMessage: 'Confirme para ativar o acesso rápido',
    fallbackPromptMessage: 'Usar PIN do aparelho',
    cancelButtonText: 'Cancelar',
  });
  if (!success) throw new Error(error || 'Confirmação cancelada');
  // Limpa qualquer chave antiga (RSA) antes de gravar a nova (AES).
  try { await Keychain.resetGenericPassword({ service: SERVICO_ANTIGO }); } catch { /* nada antigo */ }
  try { await Keychain.resetGenericPassword({ service: SERVICO }); } catch { /* primeira vez */ }
  const gravado = await Keychain.setGenericPassword(email, token, {
    service: SERVICO,
    accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
    accessible: Keychain.ACCESSIBLE.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
    authenticationType: Keychain.AUTHENTICATION_TYPE.DEVICE_PASSCODE_OR_BIOMETRICS,
    // AES obrigatorio: o cofre RSA padrao do Android aceita no maximo
    // 256 bytes e o token JWT passa disso (IllegalBlockSizeException).
    storage: Keychain.STORAGE_TYPE.AES,
  });
  if (!gravado) throw new Error('Não foi possível guardar a sessão no aparelho');
  await AsyncStorage.setItem(CHAVE_ATIVA, '1');
  await AsyncStorage.setItem(CHAVE_EMAIL, email);
}

// Desbloqueia: pede digital/PIN e devolve o token guardado.
export async function desbloquearComBiometria(): Promise<{ email: string; token: string }> {
  const { success, error } = await rnBiometrics.simplePrompt({
    promptMessage: 'Entre no UaiFrila',
    fallbackPromptMessage: 'Usar PIN do aparelho',
    cancelButtonText: 'Cancelar',
  });
  if (!success) throw new Error(error || 'Confirmação cancelada');
  const cred = await Keychain.getGenericPassword({
    service: SERVICO,
    authenticationPrompt: { title: 'Entre no UaiFrila', cancel: 'Cancelar' },
  });
  if (!cred) throw new Error('Sessão rápida não encontrada neste aparelho');
  return { email: cred.username, token: cred.password };
}

export async function desativarBiometria(): Promise<void> {
  try { await Keychain.resetGenericPassword({ service: SERVICO }); } catch { /* ja removido */ }
  try { await Keychain.resetGenericPassword({ service: SERVICO_ANTIGO }); } catch { /* ja removido */ }
  await AsyncStorage.removeItem(CHAVE_ATIVA);
  await AsyncStorage.removeItem(CHAVE_EMAIL);
}
