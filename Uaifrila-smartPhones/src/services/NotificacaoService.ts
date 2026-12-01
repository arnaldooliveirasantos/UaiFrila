import notifee, { AndroidImportance } from '@notifee/react-native';
export class NotificacaoService {
  static async pedirPermissao() { await notifee.requestPermission(); await notifee.createChannel({ id: 'uaifrila', name: 'UaiFrila', importance: AndroidImportance.HIGH }); }
  static async exibir(titulo: string, corpo: string) {
    await notifee.createChannel({ id: 'uaifrila', name: 'UaiFrila', importance: AndroidImportance.HIGH });
    await notifee.displayNotification({ title: titulo, body: corpo, android: { channelId: 'uaifrila' } });
  }
}
