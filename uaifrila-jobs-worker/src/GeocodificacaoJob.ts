// GeocodificacaoJob.ts - NOVO - integra uaifrila-geocodificacao-worker no jobs-worker
// Usa Geocodificacao.ts (intacto) - Nominatim 1 req/seg, timeout 6s, retorna motivo
// Atualiza enderecos sem coordenadas (lat/lng ou latitude/longitude null)
// Nao cria endereco, nao apaga, so preenche coordenadas faltantes
import { Pool } from 'pg';
import { WorkerLogger } from './Logger';
import { geocodificar } from './Geocodificacao';

const BATCH = Number(process.env.GEOCODIFICACAO_BATCH || 10);
const ESPERA_MS = 1100; // Nominatim: 1 req/segundo

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

export async function processarGeocodificacao(pool: Pool, log: WorkerLogger) {
  // Descobre quais colunas de coordenada existem (lat/lng ou latitude/longitude)
  const colsRes = await pool.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'enderecos'`);
  const cols = new Set(colsRes.rows.map((r: any) => r.column_name as string));
  const colLat = cols.has('latitude') ? 'latitude' : cols.has('lat') ? 'lat' : null;
  const colLng = cols.has('longitude') ? 'longitude' : cols.has('lng') ? 'lng' : null;
  if (!colLat || !colLng) { await log.warn('geocodificacao: tabela enderecos sem coluna de coordenada', { colunas: [...cols].join(', ') }); return; }
  // Colunas de endereco - tenta os nomes mais comuns
  const pick = (...nomes: string[]) => nomes.find(n => cols.has(n)) || null;
  const cLog = pick('logradouro', 'rua', 'endereco');
  const cNum = pick('numero', 'numero_endereco');
  const cBairro = pick('bairro');
  const cCidade = pick('cidade', 'cidade_nome');
  const cEstado = pick('estado', 'uf', 'estado_sigla');
  const cCep = pick('cep');

  const { rows } = await pool.query(
    `SELECT id, ${cLog ? `"${cLog}" AS logradouro` : 'NULL AS logradouro'}, ${cNum ? `"${cNum}" AS numero` : 'NULL AS numero'}, ${cBairro ? `"${cBairro}" AS bairro` : 'NULL AS bairro'}, ${cCidade ? `"${cCidade}" AS cidade` : 'NULL AS cidade'}, ${cEstado ? `"${cEstado}" AS estado` : 'NULL AS estado'}, ${cCep ? `"${cCep}" AS cep` : 'NULL AS cep'}
     FROM enderecos WHERE "${colLat}" IS NULL OR "${colLng}" IS NULL ORDER BY id ASC LIMIT $1`,
    [BATCH]
  );
  if (!rows.length) { await log.info('geocodificacao: nenhum endereco sem coordenada', {}); return; }
  await log.info('geocodificacao: enderecos sem coordenada', { qtd: rows.length });

  for (const end of rows) {
    const r = await geocodificar({
      logradouro: end.logradouro || undefined,
      numero: end.numero || undefined,
      bairro: end.bairro || undefined,
      cidade: end.cidade || undefined,
      estado: end.estado || undefined,
      cep: end.cep || undefined,
    });
    if (r.coords) {
      await pool.query(`UPDATE enderecos SET "${colLat}" = $2, "${colLng}" = $3, atualizado_em = NOW() WHERE id = $1`, [end.id, r.coords.latitude, r.coords.longitude]);
      await log.info('geocodificacao ok', { endereco_id: end.id, latitude: r.coords.latitude, longitude: r.coords.longitude });
    } else {
      // Nao apaga, nao marca como falho definitivo - deixa para proximo tick, so loga o motivo
      await log.warn('geocodificacao sem resultado', { endereco_id: end.id, motivo: r.motivo });
    }
    await sleep(ESPERA_MS); // 1 req/segundo - regra do Nominatim
  }
}
