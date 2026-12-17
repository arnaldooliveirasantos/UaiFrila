// Início: saudação, tipo do usuário, resumo (trampos ativos e ganhos,
// mesmas APIs da Navbar web) e atalhos por tipo com ícones.
import React, { useCallback, useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { tipoDoUsuario, useAuth } from '../../context/AuthContext';
import { TelaBase } from '../../components/TelaBase';
import { ErrorBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { apiFetch, formatarReais, listaDaApi } from '../../services/api';

const ROTULO_TIPO: Record<string, string> = {
  FREELA: 'Freela', CONTRATANTE: 'Contratante', DUAL: 'Dual (freela e contratante)', ADMIN: 'Admin',
};

export function TelaHome({ navigation }: any) {
  const { styles, palette } = useTheme();
  const { usuario } = useAuth();
  const tipo = tipoDoUsuario(usuario);
  const nome = String(usuario?.nome_completo || usuario?.nome || '').trim().split(' ')[0];

  const [tramposAtivos, setTramposAtivos] = useState<number | null>(null);
  const [ganhosMes, setGanhosMes] = useState<number | null>(null);
  const [naoLidas, setNaoLidas] = useState<number | null>(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    setCarregando(true); setErro('');
    const falhas: string[] = [];
    // Trampos ativos: vagas (contratante) + candidaturas (freela),
    // mesma contagem da Navbar web.
    const contarAtivos = (lista: any[]) => lista.filter((x: any) => {
      const s = String(x?.status ?? x?.status_chave ?? '').toUpperCase();
      return !['CONCLUIDO', 'CONCLUÍDO', 'CANCELADO', 'REJEITADO', 'FINALIZADO'].includes(s);
    }).length;
    const [rv, rc, rg, rn] = await Promise.allSettled([
      apiFetch('/api/vagas/minhas').then((d) => listaDaApi(d, 'Minhas vagas')),
      apiFetch('/api/candidaturas/minhas').then((d) => listaDaApi(d, 'Minhas candidaturas')),
      apiFetch('/api/ganhos/meus'),
      apiFetch('/api/notificacoes/nao-lidas'),
    ]);
    if (rv.status === 'fulfilled' && rc.status === 'fulfilled') {
      setTramposAtivos(contarAtivos(rv.value) + contarAtivos(rc.value));
    } else {
      if (rv.status === 'rejected') falhas.push(`vagas: ${(rv.reason as any)?.message || 'erro'}`);
      if (rc.status === 'rejected') falhas.push(`candidaturas: ${(rc.reason as any)?.message || 'erro'}`);
    }
    if (rg.status === 'fulfilled') {
      const v = Number(rg.value?.resumo?.total_liquido);
      if (Number.isFinite(v)) setGanhosMes(v);
      else falhas.push('ganhos: resposta da API fora do formato esperado');
    } else falhas.push(`ganhos: ${(rg.reason as any)?.message || 'erro'}`);
    if (rn.status === 'fulfilled') {
      const n = Number(rn.value?.data?.nao_lidas ?? rn.value?.nao_lidas);
      if (Number.isFinite(n)) setNaoLidas(n);
      else falhas.push('notificações: resposta da API fora do formato esperado');
    } else falhas.push(`notificações: ${(rn.reason as any)?.message || 'erro'}`);
    if (falhas.length) setErro(`Não foi possível carregar ${falhas.join(' · ')}`);
    setCarregando(false);
  }, []);

  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => navigation?.addListener?.('focus', () => { carregar(); }), [navigation, carregar]);

  const atalhos: { icone: string; titulo: string; destino: string; params?: any; mostrar: boolean }[] = [
    { icone: 'search', titulo: 'Mural de vagas', destino: 'Mural', mostrar: true },
    { icone: 'plus-circle', titulo: 'Publicar vaga', destino: 'Publicar', mostrar: tipo !== 'FREELA' },
    { icone: 'users', titulo: 'Candidatos', destino: 'Candidatos', mostrar: tipo !== 'FREELA' },
    { icone: 'briefcase', titulo: 'Meus trampos', destino: 'Trampos', mostrar: true },
    { icone: 'dollar-sign', titulo: 'Ganhos', destino: 'Ganhos', mostrar: tipo !== 'CONTRATANTE' },
    { icone: 'repeat', titulo: 'Transações', destino: 'Transacoes', mostrar: true },
    { icone: 'bell', titulo: naoLidas ? `Notificações (${naoLidas})` : 'Notificações', destino: 'Notificacoes', mostrar: true },
    { icone: 'message-circle', titulo: 'Chat', destino: 'Chat', mostrar: true },
  ];

  return (
    <TelaBase titulo={nome ? `Olá, ${nome}!` : 'Olá!'}
      subtitulo={`Você está como ${ROTULO_TIPO[tipo] || tipo}`}
      atualizando={carregando} onAtualizar={carregar}>
      <ErrorBox msg={erro} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <TouchableOpacity style={[styles.cardHighlight, { flex: 1 }]} accessibilityRole="button"
          accessibilityLabel="Meus trampos" onPress={() => navigation.navigate('Trampos')}>
          <Icone nome="briefcase" tamanho={24} cor={palette.text} />
          <Text style={[styles.body, { fontWeight: '900', fontSize: 22, marginTop: 8 }]}>
            {tramposAtivos === null ? '—' : tramposAtivos}
          </Text>
          <Text style={styles.caption}>Trampos ativos</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.card, { flex: 1 }]} accessibilityRole="button"
          accessibilityLabel="Ganhos" onPress={() => navigation.navigate('Ganhos')}>
          <Icone nome="dollar-sign" tamanho={24} cor={palette.link} />
          <Text style={[styles.body, { fontWeight: '900', fontSize: 22, marginTop: 8 }]}>
            {ganhosMes === null ? '—' : formatarReais(ganhosMes)}
          </Text>
          <Text style={styles.caption}>Ganhos (líquido)</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.body, { fontWeight: '900', fontSize: 18, marginTop: 8, marginBottom: 10 }]}>
        Atalhos
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {atalhos.filter((a) => a.mostrar).map((a) => (
          <TouchableOpacity key={a.destino + a.titulo} style={[styles.cardSmall, { width: '47%' }]}
            accessibilityRole="button" accessibilityLabel={a.titulo}
            onPress={() => navigation.navigate(a.destino, a.params)}>
            <Icone nome={a.icone} tamanho={28} cor={palette.link} />
            <Text style={[styles.bodySmall, { fontWeight: '900', marginTop: 8 }]}>{a.titulo}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </TelaBase>
  );
}
