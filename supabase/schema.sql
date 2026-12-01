-- ============================================================================
-- AstroMate - Esquema de Base de Datos (Supabase / PostgreSQL)
-- Diseñado modularmente para Multiplicaciones (Fase 1) y futuros módulos
-- (Sumas, Restas, Divisiones, Fracciones).
-- ============================================================================

-- 1. Tabla de jugadores únicos
CREATE TABLE IF NOT EXISTS public.jugadores (
  id UUID PRIMARY KEY,
  nombre TEXT NOT NULL CHECK (char_length(trim(nombre)) BETWEEN 1 AND 30),
  avatar TEXT NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  ultima_actividad TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Tabla de sesiones de juego (modular por columna "modulo")
CREATE TABLE IF NOT EXISTS public.sesiones_juego (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  jugador_id UUID NOT NULL REFERENCES public.jugadores(id) ON DELETE CASCADE,
  nombre_jugador TEXT NOT NULL,
  avatar_jugador TEXT NOT NULL,
  modulo TEXT NOT NULL DEFAULT 'multiplicaciones'
    CHECK (modulo IN ('multiplicaciones', 'sumas', 'restas', 'divisiones', 'fracciones')),
  modo TEXT NOT NULL
    CHECK (modo IN ('aprende', 'desafio')),
  tabla_o_nivel TEXT NOT NULL, -- Ej: '0'..'10' en multiplicaciones; niveles en futuros módulos
  aciertos INTEGER NOT NULL DEFAULT 0 CHECK (aciertos >= 0),
  errores INTEGER NOT NULL DEFAULT 0 CHECK (errores >= 0),
  racha_max INTEGER NOT NULL DEFAULT 0 CHECK (racha_max >= 0),
  estrellas INTEGER NOT NULL DEFAULT 0 CHECK (estrellas BETWEEN 0 AND 3),
  duracion_seg INTEGER NOT NULL DEFAULT 0 CHECK (duracion_seg >= 0),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Índices para consultas rápidas desde el panel #admin
CREATE INDEX IF NOT EXISTS idx_jugadores_ultima_actividad
  ON public.jugadores (ultima_actividad DESC);

CREATE INDEX IF NOT EXISTS idx_sesiones_jugador_id
  ON public.sesiones_juego (jugador_id);

CREATE INDEX IF NOT EXISTS idx_sesiones_modulo_fecha
  ON public.sesiones_juego (modulo, creado_en DESC);

-- 4. Permisos de tabla para el rol anon y Seguridad a nivel de filas (RLS)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.jugadores TO anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.sesiones_juego TO anon, authenticated;

ALTER TABLE public.jugadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sesiones_juego ENABLE ROW LEVEL SECURITY;

-- Permitir registrar, actualizar última actividad y consultar desde la app con anon key
DROP POLICY IF EXISTS "Permitir lectura publica de jugadores" ON public.jugadores;
CREATE POLICY "Permitir lectura publica de jugadores"
  ON public.jugadores FOR SELECT
  TO anon
  USING (true);

DROP POLICY IF EXISTS "Permitir insertar jugadores" ON public.jugadores;
CREATE POLICY "Permitir insertar jugadores"
  ON public.jugadores FOR INSERT
  TO anon
  WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir actualizar actividad de jugadores" ON public.jugadores;
CREATE POLICY "Permitir actualizar actividad de jugadores"
  ON public.jugadores FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir lectura publica de sesiones" ON public.sesiones_juego;
CREATE POLICY "Permitir lectura publica de sesiones"
  ON public.sesiones_juego FOR SELECT
  TO anon
  USING (true);

DROP POLICY IF EXISTS "Permitir insertar sesiones" ON public.sesiones_juego;
CREATE POLICY "Permitir insertar sesiones"
  ON public.sesiones_juego FOR INSERT
  TO anon
  WITH CHECK (true);
