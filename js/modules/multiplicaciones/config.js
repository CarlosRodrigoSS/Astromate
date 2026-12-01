/**
 * Configuración pedagógica del módulo de Multiplicaciones (Tablas del 0 al 10).
 */

export const MULTIPLICATION_TABLES = [
  { tabla: 0, apodo: 'Estación Cero', objeto: '⭐', plural: 'estrellas', singular: 'estrella', color: '#6366F1' },
  { tabla: 1, apodo: 'Luna Uno', objeto: '🌙', plural: 'lunas', singular: 'luna', color: '#3B82F6' },
  { tabla: 2, apodo: 'Planeta Doble', objeto: '🚀', plural: 'cohetes', singular: 'cohete', color: '#0EA5E9' },
  { tabla: 3, apodo: 'Trío Estelar', objeto: '🪐', plural: 'planetas', singular: 'planeta', color: '#14B8A6' },
  { tabla: 4, apodo: 'Órbita Cuatro', objeto: '💎', plural: 'cristales', singular: 'cristal', color: '#10B981' },
  { tabla: 5, apodo: 'Estrella Cinco', objeto: '⭐', plural: 'estrellas', singular: 'estrella', color: '#F59E0B' },
  { tabla: 6, apodo: 'Cometa Seis', objeto: '☄️', plural: 'cometas', singular: 'cometa', color: '#F97316' },
  { tabla: 7, apodo: 'Galaxia Siete', objeto: '🛸', plural: 'naves', singular: 'nave', color: '#EF4444' },
  { tabla: 8, apodo: 'Anillo Ocho', objeto: '🪐', plural: 'planetas', singular: 'planeta', color: '#EC4899' },
  { tabla: 9, apodo: 'Nebulosa Nueve', objeto: '💎', plural: 'cristales', singular: 'cristal', color: '#A855F7' },
  { tabla: 10, apodo: 'Supernova Diez', objeto: '🌟', plural: 'superestrellas', singular: 'superestrella', color: '#7C3AED' },
];

export const CHALLENGE_CONFIG = {
  PREGUNTAS_POR_SESION: 10,
  OPCIONES_DESAFIO: 4,
  OPCIONES_APRENDE: 3,
};

export function getTableMeta(tabla) {
  const num = Number(tabla);
  return MULTIPLICATION_TABLES.find((t) => t.tabla === num) || MULTIPLICATION_TABLES[0];
}
