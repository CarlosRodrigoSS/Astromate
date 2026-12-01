/**
 * Motor Pedagógico de Multiplicaciones (Modo Aprende y Modo Desafío)
 */
import { CHALLENGE_CONFIG, getTableMeta } from './config.js';

function barajar(array) {
  const copia = [...array];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Genera opciones múltiples con distractores inteligentes, positivos y únicos.
 */
export function generarOpciones(tabla, factor, cantidadOpciones = 4) {
  const respuesta = tabla * factor;
  const opciones = new Set([respuesta]);

  const candidatos = [];

  if (tabla === 0 || factor === 0) {
    // En multiplicaciones por 0, los errores típicos son confundir con el otro número o sumar 1
    candidatos.push(
      tabla === 0 ? factor : tabla,
      Math.max(1, tabla + factor),
      1,
      2,
      3,
      Math.max(2, factor + 1),
      10
    );
  } else {
    // Múltiplos adyacentes de la misma tabla y desviaciones cercanas realistas
    candidatos.push(
      tabla * (factor + 1),
      tabla * Math.max(0, factor - 1),
      tabla * (factor + 2),
      respuesta + 1,
      respuesta - 1,
      respuesta + 2,
      respuesta - 2,
      tabla + factor,
      (tabla + 1) * factor
    );
  }

  for (const c of barajar(candidatos)) {
    if (opciones.size >= cantidadOpciones) break;
    if (Number.isInteger(c) && c >= 0 && c !== respuesta) {
      opciones.add(c);
    }
  }

  // Relleno de seguridad si aún faltan opciones
  let offset = 1;
  while (opciones.size < cantidadOpciones) {
    const extra = respuesta + offset;
    if (!opciones.has(extra)) opciones.add(extra);
    offset += 1;
  }

  return barajar([...opciones]);
}

/**
 * Construye una frase de suma repetida clara para un niño de 7 años.
 * Ej: grupos = 3, porGrupo = 4 -> "4 + 4 + 4"
 */
export function construirSumaRepetida(grupos, porGrupo) {
  if (grupos === 0) {
    return '¡No hay ninguna cápsula!';
  }
  if (porGrupo === 0) {
    return Array.from({ length: grupos }, () => '0').join(' + ');
  }
  if (grupos === 1) {
    return `Solo 1 cápsula con ${porGrupo}`;
  }
  return Array.from({ length: grupos }, () => String(porGrupo)).join(' + ');
}

/**
 * Genera una lección visual guiada de 6 pasos para el Modo Aprende.
 */
export function generarLeccionVisual(tablaRaw) {
  const tabla = Number(tablaRaw);
  const meta = getTableMeta(tabla);

  // Secuencia progresiva pensada para comprender el patrón de la tabla
  const factores =
    tabla === 0
      ? [1, 2, 3, 5, 7, 10]
      : tabla <= 2
        ? [0, 1, 2, 3, 5, 8]
        : [0, 1, 2, 3, 4, 6];

  return factores.map((factor, index) => {
    const respuesta = tabla * factor;
    const grupos = tabla;
    const porGrupo = factor;
    const etiquetaObjeto = porGrupo === 1 ? meta.singular : meta.plural;

    let explicacionHtml = '';
    if (tabla === 0) {
      explicacionHtml = `<strong>0 cápsulas</strong> de ${porGrupo} ${etiquetaObjeto}`;
    } else if (factor === 0) {
      explicacionHtml = `<strong>${grupos} ${grupos === 1 ? 'cápsula vacía' : 'cápsulas vacías'}</strong> (0 ${meta.plural})`;
    } else {
      explicacionHtml = `<strong>${grupos} ${grupos === 1 ? 'cápsula' : 'cápsulas'}</strong> con <strong>${porGrupo}</strong> ${etiquetaObjeto} cada una`;
    }

    return {
      paso: index + 1,
      totalPasos: factores.length,
      tabla,
      factor,
      grupos,
      porGrupo,
      objeto: meta.objeto,
      respuesta,
      explicacionHtml,
      sumaRepetida: construirSumaRepetida(grupos, porGrupo),
      opciones: generarOpciones(tabla, factor, CHALLENGE_CONFIG.OPCIONES_APRENDE),
    };
  });
}

/**
 * Genera una sesión dinámica de preguntas para el Modo Desafío (factores 0..10).
 */
export function generarSesionDesafio(tablaRaw, cantidad = CHALLENGE_CONFIG.PREGUNTAS_POR_SESION) {
  const tabla = Number(tablaRaw);
  const todosLosFactores = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const seleccionados = barajar(todosLosFactores).slice(0, cantidad);

  return seleccionados.map((factor, index) => ({
    indice: index + 1,
    total: seleccionados.length,
    tabla,
    factor,
    respuesta: tabla * factor,
    opciones: generarOpciones(tabla, factor, CHALLENGE_CONFIG.OPCIONES_DESAFIO),
  }));
}

/**
 * Calcula las estrellas ganadas (0 a 3) según precisión.
 */
export function calcularEstrellas(aciertos, total) {
  if (!total || total <= 0) return 0;
  const ratio = aciertos / total;
  if (ratio >= 1) return 3;
  if (ratio >= 0.8) return 2;
  if (ratio >= 0.6) return 1;
  return 0;
}

/**
 * Mensajes positivos para el cierre de sesión.
 */
export function mensajeCelebracion(estrellas, modo) {
  if (modo === 'aprende') {
    return {
      trofeo: '🔭',
      titulo: '¡Misión descubierta!',
      subtitulo: 'Ya entiendes cómo funciona esta tabla. ¡Ahora prueba el Modo Desafío!',
    };
  }
  if (estrellas === 3) {
    return {
      trofeo: '🏆',
      titulo: '¡Súper Astronauta!',
      subtitulo: '¡Puntaje perfecto! Dominaste esta tabla por completo.',
    };
  }
  if (estrellas === 2) {
    return {
      trofeo: '🚀',
      titulo: '¡Excelente vuelo!',
      subtitulo: '¡Casi perfecto! Un poquito más y consigues las 3 estrellas.',
    };
  }
  if (estrellas === 1) {
    return {
      trofeo: '🌟',
      titulo: '¡Buen trabajo!',
      subtitulo: 'Ganaste tu estrella. ¡Vuelve a jugar para mejorar tu récord!',
    };
  }
  return {
    trofeo: '💪',
    titulo: '¡Gran entrenamiento!',
    subtitulo: 'Cada intento hace tu mente más fuerte. Prueba el Modo Aprende o inténtalo otra vez.',
  };
}
