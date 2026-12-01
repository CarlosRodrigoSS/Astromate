/**
 * Registro central de módulos educativos de AstroMate.
 * Para activar un nuevo módulo en fases futuras (Sumas, Restas, Divisiones, Fracciones),
 * basta con crear su carpeta en js/modules/<id>/ y marcar activo: true aquí.
 */
export const MODULES_REGISTRY = [
  {
    id: 'multiplicaciones',
    titulo: 'Galaxia Multiplicación',
    nombreCorto: 'Multiplicaciones',
    descripcion: 'Domina las tablas del 0 al 10 con grupos visuales y desafíos.',
    icono: '✖️',
    planetaEmoji: '🪐',
    activo: true,
    totalEstrellasPosibles: 33, // 11 tablas (0..10) × 3 estrellas
    ruta: '#modulo/multiplicaciones',
  },
  {
    id: 'sumas',
    titulo: 'Planeta Suma',
    nombreCorto: 'Sumas',
    descripcion: 'Suma estrellas y cohetes a toda velocidad.',
    icono: '➕',
    planetaEmoji: '🌍',
    activo: false,
    totalEstrellasPosibles: 30,
    ruta: '#modulo/sumas',
  },
  {
    id: 'restas',
    titulo: 'Planeta Resta',
    nombreCorto: 'Restas',
    descripcion: 'Resuelve misiones restando meteoritos.',
    icono: '➖',
    planetaEmoji: '🌕',
    activo: false,
    totalEstrellasPosibles: 30,
    ruta: '#modulo/restas',
  },
  {
    id: 'divisiones',
    titulo: 'Nebulosa División',
    nombreCorto: 'Divisiones',
    descripcion: 'Reparte tesoros espaciales en partes iguales.',
    icono: '➗',
    planetaEmoji: '🌌',
    activo: false,
    totalEstrellasPosibles: 30,
    ruta: '#modulo/divisiones',
  },
  {
    id: 'fracciones',
    titulo: 'Cometa Fracciones',
    nombreCorto: 'Fracciones',
    descripcion: 'Divide pizzas cósmicas en mitades y cuartos.',
    icono: '🍕',
    planetaEmoji: '☄️',
    activo: false,
    totalEstrellasPosibles: 30,
    ruta: '#modulo/fracciones',
  },
];

export function getModuleById(id) {
  return MODULES_REGISTRY.find((m) => m.id === id) || null;
}
