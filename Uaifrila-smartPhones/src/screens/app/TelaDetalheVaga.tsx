import React, { useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppButton, ErrorBox } from '../../components/AppButton';
import { VagaService } from '../../services/VagaService';
export function TelaDetalheVaga({ route, navigation }: any) {
  const { styles } = useTheme(); const vaga = route?.params?.vaga ?? {};
  const [erro, setErro] = useState(''); const [ok, setOk] = useState(''); const [carregando, setCarregando] = useState(false);
  const candidatar = async () => { setCarregando(true); setErro(''); setOk(''); try { await VagaService.candidatar(Number(vaga.id)); setOk('Candidatura enviada. Acompanhe em Meus Trampos.'); } catch (e: any) { setErro(e.message); } finally { setCarregando(false); } };
  return (<ScrollView contentContainerStyle={styles.scroll}><Text style={styles.title}>{vaga.titulo || vaga.funcao || 'Vaga'}</Text>
    <Text style={styles.subtitle}>{vaga.descricao || ''}</Text>
    {!!vaga.cidade_nome && <Text style={styles.subtitle}>{vaga.cidade_nome}{vaga.estado_sigla ? ` - ${vaga.estado_sigla}` : ''}</Text>}
    {!!(vaga.valor_servico ?? vaga.valor_total) && <Text style={styles.subtitle}>Servico: R$ {Number(vaga.valor_servico ?? vaga.valor_total).toFixed(2).replace('.', ',')}</Text>}
    {!!vaga.valor_transporte && <Text style={styles.subtitle}>Transporte: R$ {Number(vaga.valor_transporte).toFixed(2).replace('.', ',')}</Text>}
    <ErrorBox msg={erro} />{!!ok && <Text style={styles.subtitle}>{ok}</Text>}<View style={{ height: 16 }} />
    <AppButton title="Candidatar-se" onPress={candidatar} loading={carregando} /><View style={{ height: 12 }} />
    <AppButton title="Voltar" variant="secondary" onPress={() => navigation.goBack()} /></ScrollView>);
}
