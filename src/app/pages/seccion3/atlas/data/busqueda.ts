/**
 * Búsqueda de destinos del catálogo oficial (Fase 1: búsqueda).
 *
 * Función pura sobre `DESTINOS`: sin estado, sin servicios externos y sin
 * estructura duplicada del catálogo. Normaliza mayúsculas, minúsculas,
 * tildes y espacios sobrantes para admitir coincidencias razonables y
 * parciales por nombre del destino o por país. El orden premia primero el
 * nombre exacto, luego el nombre que empieza por el texto, luego cualquier
 * coincidencia en el nombre y por último la coincidencia solo en el país;
 * dentro de cada grupo se conserva el orden del catálogo. Precomputa las
 * claves normalizadas una sola vez al cargar el módulo: buscar no recorre
 * ni transforma el catálogo en cada pulsación.
 */
import type { Destino } from '../core/destino';
import { DESTINOS } from './destinos.data';

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

interface Entrada {
  destino: Destino;
  nombre: string;
  pais: string;
  completo: string;
}

const INDICE: readonly Entrada[] = DESTINOS.map((d) => {
  const nombre = normalizar(d.nombre);
  const pais = normalizar(d.pais);
  return { destino: d, nombre, pais, completo: `${nombre} ${pais}` };
});

/**
 * Busca destinos por nombre o país con coincidencias parciales.
 * `query` vacío o solo espacios devuelve todos los destinos en su orden.
 * A lo sumo `max` resultados (50 por defecto: todo el catálogo).
 */
export function buscarDestinos(query: string, max = 50): Destino[] {
  const q = normalizar(query ?? '');
  const limite = Math.max(0, Math.floor(max) || 0);
  if (limite === 0) return [];
  if (!q) return DESTINOS.slice(0, limite).map((d) => d);
  const tokens = q.split(' ');
  const encontrados: { destino: Destino; grupo: number; orden: number }[] = [];
  for (let i = 0; i < INDICE.length; i++) {
    const e = INDICE[i];
    let coincide = true;
    for (const token of tokens) {
      if (!e.completo.includes(token)) {
        coincide = false;
        break;
      }
    }
    if (!coincide) continue;
    let grupo: number;
    if (e.nombre === q || e.pais === q) grupo = 0;
    else if (e.nombre.startsWith(q) || e.pais.startsWith(q)) grupo = 1;
    else if (e.nombre.includes(q)) grupo = 2;
    else grupo = 3;
    encontrados.push({ destino: e.destino, grupo, orden: i });
  }
  encontrados.sort((a, b) => a.grupo - b.grupo || a.orden - b.orden);
  return encontrados.slice(0, limite).map((x) => x.destino);
}

/** Normalización compartida con las pruebas (tildes y mayúsculas fuera). */
export const normalizarBusqueda = normalizar;
