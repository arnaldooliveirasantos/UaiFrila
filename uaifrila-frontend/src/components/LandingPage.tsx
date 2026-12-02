import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { useUaiFrilaStyles } from '../styles/uaifrila.styles';
import CarrosselSlides from './CarrosselSlides';

// LANDING MODELO 1 = slide em TELA CHEIA + Cadastrar / Entrar embaixo.
// A barra do topo (logo + nome + sol/lua) vem da NavbarLanding.
export default function LandingPage({ setTelaAtiva }: { setTelaAtiva: (t: string) => void }) {
  const styles = useUaiFrilaStyles();
  const { isDark, pageBackgroundStyle } = useTheme();
  // Fundo da barra = grade do tema SEM o minHeight: '100vh' que vem no
  // pageBackgroundStyle. Com ele, a barra fixa ficava com 100vh e
  // cobria slides + navbar (era o bug de "sumiu tudo").
  const fundoBarra = { ...pageBackgroundStyle, minHeight: undefined };
  return (
    // SEM ROLAGEM: a home inteira (App) ja e h-[100dvh]. Aqui o
    // flex-1 + min-h-0 faz o slide encolher para caber, em vez de
    // empurrar a barra Cadastrar/Entrar para fora da tela.
    // ANTES era min-h-screen aqui tambem: navbar + min-h-screen +
    // min-h-[560px] do slide somavam mais que 100vh e rolava.
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden pt-14">
      <div className="flex-1 min-h-0 flex flex-col">
        <CarrosselSlides setTelaAtiva={setTelaAtiva} />
      </div>
      <div style={fundoBarra} className={`fixed bottom-0 left-0 right-0 z-50 border-t-4 px-4 py-3 sm:py-4 ${isDark ? 'border-white' : 'border-black'}`}>
        <div className="max-w-[1280px] mx-auto grid grid-cols-2 gap-2 sm:gap-3">
          <button onClick={() => setTelaAtiva('cadastro')} className={styles.buttonPrimary()}>Cadastrar</button>
          <button onClick={() => setTelaAtiva('login')} className={styles.buttonSecondary}>Entrar</button>
        </div>
      </div>
    </div>
  );
}
