import React from 'react';
import { CarrosselSlidesStories } from '../../components/CarrosselSlidesStories';

// Tela inicial do app = IGUAL A DO SITE (hom.uaifrila.com.br).
// Toda a tela (navbar, progresso, slide, botoes fixos) vive no
// CarrosselSlidesStories; aqui so resolvemos os destinos.
export function TelaInicial({ navigation }: any) {
  // Destino vem da TABELA (slide_acoes_botao.destino_app), formato
  // "Tela" ou "Tela:parametro" — ex.: "Cadastro:FREELA".
  const irParaAcao = (destino: string) => {
    const [tela, param] = destino.split(':');
    if (tela === 'Cadastro') { navigation.navigate('Cadastro', param ? { tipo: param } : undefined); return; }
    if (tela === 'Login') { navigation.navigate('Login'); return; }
    if (destino === 'cadastro-freela') { navigation.navigate('Cadastro', { tipo: 'FREELA' }); return; }
    if (destino === 'cadastro-contratante') { navigation.navigate('Cadastro', { tipo: 'CONTRATANTE' }); return; }
    navigation.navigate('Login');
  };
  return (
    <CarrosselSlidesStories
      onAcao={irParaAcao}
      onCadastro={() => navigation.navigate('Cadastro')}
      onEntrar={() => navigation.navigate('Login')}
    />
  );
}
