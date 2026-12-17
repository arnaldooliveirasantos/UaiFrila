import { useRef, useState, useCallback } from 'react';
// BOTOES QUE SOBREPOEM SO APARECEM AO ARRASTAR PARA CIMA.
// Regra pedida pelo usuario: a barra inferior fixa e o botao "+" flutuante
// ficam ESCONDIDOS enquanto a lista desce e REAPARECEM ao arrastar para cima.
// No topo da tela (y <= 8) sempre visivel, para o botao nunca sumir sem
// o usuario ter como trazer de volta: basta arrastar um pouco para cima.
// Uso: const { visivel, onScroll } = useMostrarAoArrastar();
// <ScrollView onScroll={onScroll} scrollEventThrottle={16} ...>
// <View style={{ ..., transform: [{ translateY: visivel ? 0 : 140 }], opacity: visivel ? 1 : 0 }} pointerEvents={visivel ? 'auto' : 'none'}>
export function useMostrarAoArrastar() {
  const [visivel, setVisivel] = useState(true);
  const ultimoY = useRef(0);
  const onScroll = useCallback((e: any) => {
    const y = e?.nativeEvent?.contentOffset?.y ?? 0;
    const anterior = ultimoY.current;
    ultimoY.current = y;
    if (y <= 8) { setVisivel(true); return; }
    if (y < anterior - 6) setVisivel(true);      // arrastou para cima -> mostra
    else if (y > anterior + 6) setVisivel(false); // arrastou para baixo -> esconde
  }, []);
  return { visivel, onScroll };
}
