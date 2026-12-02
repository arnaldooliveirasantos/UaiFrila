import React from 'react';
import { useTheme } from '../context/ThemeContext';
import LogoIcone from './LogoIcone';

// Navbar da landing: FIXA no topo (fixed), TRANSPARENTE para o plano de
// fundo do tema (grade) continuar aparecendo atras dela. SO logo + nome
// do site + botao sol/lua. O texto se adapta ao tema via isDark.
// Sem menus, sem links, sem sino, sem botoes de login/cadastro.
// O botao sol/lua tem fundo TRANSPARENTE (sem bg branco).
// A navbar em si tambem e transparente: o fundo do tema (grade)
// continua aparecendo atras dela.
export default function NavbarLanding() {
  const { toggleTheme, isDark } = useTheme();
  return (
    <header className={`fixed top-0 left-0 right-0 z-50 h-14 flex items-center justify-between px-4 bg-transparent ${isDark ? 'text-white' : 'text-black'}`}>
      <span className="flex items-center gap-2">
        <LogoIcone size={36} />
        <span className="text-xl font-black uppercase tracking-tighter">Uai Frila</span>
      </span>
      <button type="button" onClick={toggleTheme} aria-label="Alternar tema claro/escuro" title={isDark ? 'Mudar para tema claro' : 'Mudar para tema escuro'} className="text-2xl leading-none bg-transparent border-0 p-1 cursor-pointer">
        {isDark ? '☀️' : '🌙'}
      </button>
    </header>
  );
}
