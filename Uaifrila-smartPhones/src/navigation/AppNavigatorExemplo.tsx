// EXEMPLO — como registrar as 6 telas novas do app no navegador.
// Copie os <Stack.Screen> abaixo para dentro do seu RootNavigator
// (src/navigation/RootNavigator.tsx), mantendo os nomes das rotas que
// as telas usam no navigation.navigate(...). Nao substitua o arquivo
// inteiro: o seu RootNavigator atual tem providers e rotas de auth
// que nao estao neste exemplo.
/*
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FeedTrampos } from '../screens/FeedTrampos';
import { DetalheTrampo } from '../screens/DetalheTrampo';
import { PerfilFreela } from '../screens/PerfilFreela';
import { PublicarVagaPassos } from '../screens/PublicarVagaPassos';
import { ChatTrampo } from '../screens/ChatTrampo';
import { Carteira } from '../screens/Carteira';

const Stack = createNativeStackNavigator();
export function TelasNovas() {
  return (<>
    <Stack.Screen name="FeedTrampos" component={FeedTrampos} options={{ title: 'Trampos' }} />
    <Stack.Screen name="DetalheTrampo" component={DetalheTrampo} options={{ title: 'Detalhe do trampo' }} />
    <Stack.Screen name="PerfilFreela" component={PerfilFreela} options={{ title: 'Perfil' }} />
    <Stack.Screen name="PublicarVagaPassos" component={PublicarVagaPassos} options={{ title: 'Publicar vaga' }} />
    <Stack.Screen name="ChatTrampo" component={ChatTrampo} options={{ title: 'Chat' }} />
    <Stack.Screen name="Carteira" component={Carteira} options={{ title: 'Carteira' }} />
  </>);
}
*/
