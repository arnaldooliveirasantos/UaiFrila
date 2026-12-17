import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { TelaBase } from '../../components/TelaBase';
import { Icone } from '../../components/Icone';

// Mesmo conteúdo institucional do CodigoFreela do frontend web.
const SECOES = [
  {
    icone: 'briefcase',
    titulo: '1. Autônomo Art 442-B CLT',
    texto: 'Você é autônomo, sem vínculo CLT. Emite nota como MEI ou recebe como autônomo. Não há horário fixo, só trampo por diária.',
  },
  {
    icone: 'shield',
    titulo: '2. LGPD',
    texto: 'Seus dados (CPF, e-mail, bairro) são usados só para conectar você ao trampo. CPF bloqueado para edição por segurança.',
  },
  {
    icone: 'file-text',
    titulo: '3. MEI R$1500',
    texto: 'Limite de R$1500 por contratante por mês para não caracterizar vínculo. Acima disso, plataforma pausa novos trampos com mesmo contratante.',
  },
  {
    icone: 'x-circle',
    titulo: '4. Cancelamento R$40',
    texto: 'Cancelamento em menos de 12h antes do trampo gera taxa de R$40 para compensar contratante e freela reserva.',
  },
  {
    icone: 'percent',
    titulo: '5. Intermediação',
    texto: 'Taxa de intermediação de 15% sobre valor da diária. Freela recebe 85%, plataforma 15% para operação, suporte e garantia.',
  },
];

export function TelaCodigoFreela({ navigation }: any) {
  const { styles, palette } = useTheme();
  return (
    <TelaBase titulo="Código Freela UAI FRILA" subtitulo="Transparência total para freelas e contratantes." navigation={navigation} voltar>
      {SECOES.map((secao) => (
        <View key={secao.titulo} style={styles.card}>
          <View style={[styles.linha, { alignItems: 'flex-start' }]}>
            <Icone nome={secao.icone} tamanho={24} cor={palette.link} />
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={[styles.body, { fontWeight: '900' }]}>{secao.titulo}</Text>
              <Text style={styles.bodySmall}>{secao.texto}</Text>
            </View>
          </View>
        </View>
      ))}
      <View style={styles.cardHighlight}>
        <Text style={[styles.body, styles.chipTextAtivo, { fontWeight: '900', marginBottom: 8 }]}>Modo DUAL - Regra importante</Text>
        <Text style={[styles.bodySmall, styles.chipTextAtivo]}>
          Você pode ser Freela e Contratante ao mesmo tempo (DUAL). Uma vez que vira DUAL, não pode voltar para modo simples por segurança contratual. No cadastro você escolhe, na edição pode evoluir para DUAL mas não voltar.
        </Text>
      </View>
    </TelaBase>
  );
}

export default TelaCodigoFreela;
