import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { useMostrarAoArrastar } from '../../hooks/useMostrarAoArrastar';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { ErrorBox } from '../../components/AppButton';
import { VagaService } from '../../services/VagaService';
import { useFiltroMural } from '../../hooks/useFiltroMural';
function valor(v: any) { const n = Number(v); return Number.isFinite(n) ? `R$ ${n.toFixed(2).replace('.', ',')}` : ''; }
// Mural NOVO MODELO: cards COMPACTOS e inteiros tocaveis — sem botao
// "Ver detalhes" gigante dentro do card (era ele que comia a tela).
// Rodape do card: preco total + seta. Filtros em chips, FAB "+" pequeno.
export function TelaMural({ navigation }: any) {
  const { styles, theme } = useTheme();
  const { visivel, onScroll } = useMostrarAoArrastar();
  const { usuario } = useAuth();
  const tipo = (usuario?.tipo_chave || 'FREELA').toString().toUpperCase();
  const [lista, setLista] = useState<any[]>([]); const [erro, setErro] = useState(''); const [carregando, setCarregando] = useState(false);
  const [ordem, setOrdem] = useState<'recentes' | 'maior' | 'menor'>('recentes');
  const { filtro, salvar } = useFiltroMural();
  const carregar = async () => { setCarregando(true); setErro(''); try { const r = await VagaService.mural(filtro); setLista(r.lista); } catch (e: any) { setErro(e.message); } finally { setCarregando(false); } };
  useEffect(() => { carregar(); }, [filtro]);
  const ordenada = [...lista].sort((a, b) => {
    const va = Number(a.valor_servico ?? a.valor_total ?? 0), vb = Number(b.valor_servico ?? b.valor_total ?? 0);
    if (ordem === 'maior') return vb - va;
    if (ordem === 'menor') return va - vb;
    return 0;
  });
  const chips: { k: typeof ordem; label: string }[] = [{ k: 'recentes', label: 'Recentes' }, { k: 'maior', label: 'Maior valor' }, { k: 'menor', label: 'Menor valor' }];
  return (
    <View style={{ flex: 1 }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: 180 }]}>
        <Text style={styles.title}>Mural</Text>
        <ErrorBox msg={erro} />
        <TextInput style={styles.input} value={filtro.q || ''} onChangeText={(v) => salvar({ ...filtro, q: v })} placeholder='Buscar por funcao ou cidade' accessibilityLabel='Filtrar mural' />
        <View style={{ flexDirection: 'row', gap: 8, marginVertical: 8 }}>
          {chips.map((c) => (
            <TouchableOpacity key={c.k} onPress={() => setOrdem(c.k)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: ordem === c.k ? '#FFC700' : theme.border, backgroundColor: ordem === c.k ? '#FFC700' : 'transparent' }}>
              <Text style={{ fontWeight: '900', fontSize: 12, color: ordem === c.k ? '#000' : theme.text }}>{c.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity onPress={carregar} style={{ alignSelf: 'flex-start', marginBottom: 8 }}><Text style={styles.linkText}>{carregando ? 'Carregando...' : 'Recarregar'}</Text></TouchableOpacity>
        {ordenada.length === 0
          ? <Text style={styles.subtitle}>Nenhuma vaga. A API nao retornou dados — sem dados inventados.</Text>
          : ordenada.map((item: any, i: number) => {
            const total = Number(item.valor_servico ?? item.valor_total ?? 0) + Number(item.valor_transporte ?? 0);
            return (
              <TouchableOpacity key={String(item.id ?? i)} onPress={() => navigation?.navigate?.('DetalheVaga', { vaga: item })} style={styles.card} accessibilityRole='button' accessibilityLabel={`Ver detalhes de ${item.titulo || item.funcao || 'vaga'}`}>
                <Text style={styles.label}>{item.funcao_nome || item.funcao || item.titulo || 'Vaga'}</Text>
                <Text style={[styles.title, { fontSize: 16 }]} numberOfLines={1}>{item.titulo || item.descricao || ''}</Text>
                {!!item.cidade_nome && <Text style={styles.subtitle} numberOfLines={1}>{item.cidade_nome}{item.estado_sigla ? ` - ${item.estado_sigla}` : ''}</Text>}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                  <Text style={{ fontWeight: '900', fontSize: 15, color: theme.text }}>{valor(total)} total</Text>
                  <Text style={{ fontWeight: '900', fontSize: 16, color: '#FFC700' }}>›</Text>
                </View>
              </TouchableOpacity>);
          })}
      </ScrollView>
      {tipo !== 'FREELA' && (
        <TouchableOpacity onPress={() => navigation?.navigate?.('PublicarVagaPassos')} style={{ position: 'absolute', right: 16, bottom: 16, width: 56, height: 56, borderRadius: 28, backgroundColor: '#FFC700', alignItems: 'center', justifyContent: 'center', elevation: 6, opacity: visivel ? 1 : 0 }} accessibilityLabel='Publicar vaga' pointerEvents={visivel ? 'auto' : 'none'}>
          <Text style={{ fontSize: 28, fontWeight: '900', color: '#000' }}>+</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
