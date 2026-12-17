// Seletores visuais de data (calendário mensal) e hora (24h, passos de
// 5 min), sem dependência nativa nova. Valor interno continua
// 'AAAA-MM-DD' e 'HH:MM', igual ao que a validação/payload já usam.
import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { Icone } from './Icone';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const dois = (n: number) => String(n).padStart(2, '0');
const hojeISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
};
export function dataBR(iso: string): string {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

function Moldura({ visivel, titulo, fechar, children }: {
  visivel: boolean; titulo: string; fechar: () => void; children: React.ReactNode;
}) {
  const { styles, palette } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visivel} transparent animationType="slide" onRequestClose={fechar}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' }}>
        <View style={{
          backgroundColor: palette.card, borderTopWidth: 2, borderTopColor: palette.border,
          paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 + insets.bottom,
          maxHeight: '88%',
        }}>
          <View style={[styles.linha, { justifyContent: 'space-between', marginBottom: 12 }]}>
            <Text style={[styles.body, { fontWeight: '900', fontSize: 16 }]}>{titulo}</Text>
            <TouchableOpacity onPress={fechar} accessibilityRole="button" accessibilityLabel="Fechar seletor"
              style={{ padding: 6 }}>
              <Icone nome="x" tamanho={22} />
            </TouchableOpacity>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

export function CampoData({ label, valor, onChange, permitirPassado, opcional }: {
  label: string; valor: string; onChange: (v: string) => void;
  permitirPassado?: boolean; opcional?: boolean;
}) {
  const { styles, palette } = useTheme();
  const [aberto, setAberto] = useState(false);
  const base = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : hojeISO();
  const [ano, setAno] = useState(Number(base.slice(0, 4)));
  const [mes, setMes] = useState(Number(base.slice(5, 7)) - 1);

  const abrir = () => {
    const b = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : hojeISO();
    setAno(Number(b.slice(0, 4))); setMes(Number(b.slice(5, 7)) - 1);
    setAberto(true);
  };
  const navegar = (delta: number) => {
    const d = new Date(ano, mes + delta, 1);
    setAno(d.getFullYear()); setMes(d.getMonth());
  };
  const celulas = useMemo(() => {
    const primeiroDia = new Date(ano, mes, 1).getDay();
    const totalDias = new Date(ano, mes + 1, 0).getDate();
    const lista: (string | null)[] = Array(primeiroDia).fill(null);
    for (let dia = 1; dia <= totalDias; dia++) lista.push(`${ano}-${dois(mes + 1)}-${dois(dia)}`);
    return lista;
  }, [ano, mes]);
  const hoje = hojeISO();

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity onPress={abrir} accessibilityRole="button"
        accessibilityLabel={`${label}: ${valor ? dataBR(valor) : 'não selecionada'}. Toque para abrir o calendário`}
        style={[styles.input, styles.linha, { justifyContent: 'space-between' }]}>
        <Text style={{ color: valor ? palette.inputText : palette.placeholder, fontSize: 14 }}>
          {valor ? dataBR(valor) : 'Selecione a data'}
        </Text>
        <Icone nome="calendar" tamanho={20} />
      </TouchableOpacity>
      <Moldura visivel={aberto} titulo={label} fechar={() => setAberto(false)}>
        <View style={[styles.linha, { justifyContent: 'space-between', marginBottom: 10 }]}>
          <TouchableOpacity onPress={() => navegar(-1)} accessibilityRole="button"
            accessibilityLabel="Mês anterior" style={{ padding: 8 }}>
            <Icone nome="chevron-left" tamanho={24} />
          </TouchableOpacity>
          <Text style={[styles.body, { fontWeight: '900', textTransform: 'capitalize' }]}>
            {MESES[mes]} de {ano}
          </Text>
          <TouchableOpacity onPress={() => navegar(1)} accessibilityRole="button"
            accessibilityLabel="Próximo mês" style={{ padding: 8 }}>
            <Icone nome="chevron-right" tamanho={24} />
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {DIAS_SEMANA.map((d, i) => (
            <Text key={i} style={[styles.caption, { flex: 1, textAlign: 'center', marginBottom: 6 }]}>{d}</Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {celulas.map((iso, i) => {
            if (!iso) return <View key={`v${i}`} style={{ width: '14.28%', aspectRatio: 1 }} />;
            const passado = !permitirPassado && iso < hoje;
            const selecionado = iso === valor;
            return (
              <TouchableOpacity key={iso} disabled={passado}
                accessibilityRole="button" accessibilityState={{ selected: selecionado, disabled: passado }}
                accessibilityLabel={`Dia ${dataBR(iso)}${iso === hoje ? ', hoje' : ''}`}
                onPress={() => { onChange(iso); setAberto(false); }}
                style={{
                  width: '14.28%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center',
                  borderWidth: selecionado || iso === hoje ? 2 : 0,
                  borderColor: selecionado ? palette.border : palette.accent,
                  backgroundColor: selecionado ? palette.accent : 'transparent',
                  opacity: passado ? 0.3 : 1,
                }}>
                <Text style={{
                  color: selecionado ? '#000000' : palette.text,
                  fontWeight: selecionado || iso === hoje ? '900' : '500', fontSize: 15,
                }}>{Number(iso.slice(8, 10))}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {opcional && valor ? (
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Limpar data"
            onPress={() => { onChange(''); setAberto(false); }}
            style={{ alignSelf: 'center', marginTop: 12, padding: 8 }}>
            <Text style={styles.linkText}>Limpar data</Text>
          </TouchableOpacity>
        ) : null}
      </Moldura>
    </View>
  );
}

export function CampoHora({ label, valor, onChange }: {
  label: string; valor: string; onChange: (v: string) => void;
}) {
  const { styles, palette } = useTheme();
  const [aberto, setAberto] = useState(false);
  const [hora, setHora] = useState(18);
  const [minuto, setMinuto] = useState(0);

  const abrir = () => {
    const m = String(valor || '').match(/^(\d{2}):(\d{2})$/);
    setHora(m ? Number(m[1]) : 18);
    setMinuto(m ? Math.round(Number(m[2]) / 5) * 5 % 60 : 0);
    setAberto(true);
  };
  const chip = (texto: string, ativo: boolean, onPress: () => void, rotulo: string) => (
    <TouchableOpacity key={texto} onPress={onPress} accessibilityRole="button"
      accessibilityState={{ selected: ativo }} accessibilityLabel={rotulo}
      style={ativo ? styles.chipAtivo : styles.chip}>
      <Text style={ativo ? styles.chipTextAtivo : styles.chipText}>{texto}</Text>
    </TouchableOpacity>
  );

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity onPress={abrir} accessibilityRole="button"
        accessibilityLabel={`${label}: ${valor || 'não selecionada'}. Toque para escolher a hora`}
        style={[styles.input, styles.linha, { justifyContent: 'space-between' }]}>
        <Text style={{ color: valor ? palette.inputText : palette.placeholder, fontSize: 14 }}>
          {valor || 'Selecione'}
        </Text>
        <Icone nome="clock" tamanho={20} />
      </TouchableOpacity>
      <Moldura visivel={aberto} titulo={label} fechar={() => setAberto(false)}>
        <Text style={[styles.body, { fontWeight: '900', fontSize: 28, textAlign: 'center', marginBottom: 12 }]}>
          {dois(hora)}:{dois(minuto)}
        </Text>
        <ScrollView style={{ maxHeight: 320 }}>
          <Text style={styles.label}>Hora</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {Array.from({ length: 24 }, (_, h) =>
              chip(dois(h), h === hora, () => setHora(h), `Hora ${dois(h)}`))}
          </View>
          <Text style={styles.label}>Minutos</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
            {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) =>
              chip(dois(m), m === minuto, () => setMinuto(m), `Minutos ${dois(m)}`))}
          </View>
        </ScrollView>
        <TouchableOpacity accessibilityRole="button"
          accessibilityLabel={`Confirmar ${dois(hora)}:${dois(minuto)}`}
          onPress={() => { onChange(`${dois(hora)}:${dois(minuto)}`); setAberto(false); }}
          style={{
            marginTop: 14, borderWidth: 2, borderColor: palette.border,
            backgroundColor: palette.primary, paddingVertical: 14, alignItems: 'center',
          }}>
          <Text style={{ color: palette.primaryText, fontWeight: '900', textTransform: 'uppercase' }}>
            Confirmar {dois(hora)}:{dois(minuto)}
          </Text>
        </TouchableOpacity>
      </Moldura>
    </View>
  );
}
