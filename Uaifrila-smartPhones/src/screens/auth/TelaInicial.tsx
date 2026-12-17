import React from 'react';
import { CarrosselSlidesStories } from '../../components/CarrosselSlidesStories';

// Tela inicial do app = landing do frontend web. O destino do botão do
// slide vem da tabela slide_acoes_botao (destino_app), formato "Tela" ou
// "Tela:parametro" — ex.: "Cadastro:FREELA", "Login". Destino que não
// existe no app vira erro visível no carrossel; nunca assume uma rota.
const TIPOS_CADASTRO = ['FREELA', 'CONTRATANTE', 'DUAL'];

export function TelaInicial({ navigation }: any) {
  const irParaAcao = (destino: string): string | null => {
    const [tela, param] = String(destino || '').split(':');
    if (tela === 'Cadastro') {
      if (!param) { navigation.navigate('Cadastro'); return null; }
      const tipo = param.toUpperCase();
      if (!TIPOS_CADASTRO.includes(tipo)) {
        return `Tipo de cadastro não reconhecido no destino do slide: ${destino}`;
      }
      navigation.navigate('Cadastro', { tipo });
      return null;
    }
    if (tela === 'Login') { navigation.navigate('Login'); return null; }
    return `Destino de slide não reconhecido: ${destino || '(vazio)'}`;
  };

  return (
    <CarrosselSlidesStories
      onAcao={irParaAcao}
      onCadastro={() => navigation.navigate('Cadastro')}
      onEntrar={() => navigation.navigate('Login')}
    />
  );
}
