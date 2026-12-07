-- Catálogo de equipamiento. Un equipamiento puede ser subtipo de otro (polea es un tipo de máquina).
CREATE TABLE equipamientos (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre    TEXT NOT NULL UNIQUE,
    padre_id  INTEGER REFERENCES equipamientos(id) ON DELETE RESTRICT
);

INSERT INTO equipamientos (nombre) VALUES
    ('propio peso'),
    ('barra'),
    ('mancuerna'),
    ('máquina');

INSERT INTO equipamientos (nombre, padre_id) VALUES
    ('polea', (SELECT id FROM equipamientos WHERE nombre = 'máquina'));

-- Catálogo de grupos musculares.
CREATE TABLE grupos_musculares (
    id     INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE
);

INSERT INTO grupos_musculares (nombre) VALUES
    ('pecho'),
    ('espalda'),
    ('hombros'),
    ('bíceps'),
    ('tríceps'),
    ('core'),
    ('glúteos'),
    ('isquiotibiales'),
    ('cuádriceps'),
    ('gemelos');

-- Catálogo cerrado de nombres de ejercicio. Lo mantiene la app: el usuario elige, no crea.
CREATE TABLE nombres_ejercicio (
    id     INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE
);

INSERT INTO nombres_ejercicio (nombre) VALUES
    ('Press banca'),
    ('Press inclinado'),
    ('Mariposa'),
    ('Flexiones'),
    ('Fondos'),
    ('Cruce de poleas'),
    ('Dominadas'),
    ('Jalón al pecho (agarre abierto)'),
    ('Jalón al pecho (agarre cerrado)'),
    ('Remo'),
    ('Peso muerto'),
    ('Press militar'),
    ('Vuelos laterales'),
    ('Face pulls'),
    ('Curl de bíceps'),
    ('Curl de martillo'),
    ('Press francés'),
    ('Extensiones por encima de la cabeza'),
    ('Plancha'),
    ('Abdominales'),
    ('Puente de glúteos'),
    ('Sentadilla'),
    ('Prensa'),
    ('Elevaciones de talones');

-- Grupos musculares que afecta cada nombre, con porcentaje. Que sumen 100 por nombre se valida en Rust.
WITH datos(nombre_ejercicio, grupo_muscular, porcentaje) AS (VALUES
    ('Press banca', 'pecho', 60), ('Press banca', 'tríceps', 25), ('Press banca', 'hombros', 15),
    ('Press inclinado', 'pecho', 55), ('Press inclinado', 'hombros', 30), ('Press inclinado', 'tríceps', 15),
    ('Mariposa', 'pecho', 80), ('Mariposa', 'hombros', 20),
    ('Flexiones', 'pecho', 55), ('Flexiones', 'tríceps', 25), ('Flexiones', 'core', 10), ('Flexiones', 'hombros', 10),
    ('Fondos', 'pecho', 50), ('Fondos', 'tríceps', 40), ('Fondos', 'hombros', 10),
    ('Cruce de poleas', 'pecho', 90), ('Cruce de poleas', 'hombros', 10),
    ('Dominadas', 'espalda', 60), ('Dominadas', 'bíceps', 30), ('Dominadas', 'core', 10),
    ('Jalón al pecho (agarre abierto)', 'espalda', 70), ('Jalón al pecho (agarre abierto)', 'bíceps', 20), ('Jalón al pecho (agarre abierto)', 'hombros', 10),
    ('Jalón al pecho (agarre cerrado)', 'espalda', 60), ('Jalón al pecho (agarre cerrado)', 'bíceps', 35), ('Jalón al pecho (agarre cerrado)', 'hombros', 5),
    ('Remo', 'espalda', 70), ('Remo', 'bíceps', 20), ('Remo', 'hombros', 10),
    ('Peso muerto', 'espalda', 35), ('Peso muerto', 'glúteos', 25), ('Peso muerto', 'isquiotibiales', 30), ('Peso muerto', 'core', 10),
    ('Press militar', 'hombros', 70), ('Press militar', 'tríceps', 30),
    ('Vuelos laterales', 'hombros', 90), ('Vuelos laterales', 'espalda', 10),
    ('Face pulls', 'hombros', 60), ('Face pulls', 'espalda', 40),
    ('Curl de bíceps', 'bíceps', 90), ('Curl de bíceps', 'hombros', 10),
    ('Curl de martillo', 'bíceps', 90), ('Curl de martillo', 'hombros', 10),
    ('Press francés', 'tríceps', 90), ('Press francés', 'pecho', 10),
    ('Extensiones por encima de la cabeza', 'tríceps', 100),
    ('Plancha', 'core', 80), ('Plancha', 'hombros', 10), ('Plancha', 'glúteos', 10),
    ('Abdominales', 'core', 100),
    ('Puente de glúteos', 'glúteos', 60), ('Puente de glúteos', 'isquiotibiales', 30), ('Puente de glúteos', 'core', 10),
    ('Sentadilla', 'cuádriceps', 45), ('Sentadilla', 'glúteos', 30), ('Sentadilla', 'isquiotibiales', 15), ('Sentadilla', 'core', 10),
    ('Prensa', 'cuádriceps', 60), ('Prensa', 'glúteos', 25), ('Prensa', 'isquiotibiales', 15),
    ('Elevaciones de talones', 'gemelos', 100)
)
INSERT INTO nombre_ejercicio_grupos_musculares (nombre_ejercicio_id, grupo_muscular_id, porcentaje)
SELECT n.id, g.id, d.porcentaje
FROM datos d
JOIN nombres_ejercicio n ON n.nombre = d.nombre_ejercicio
JOIN grupos_musculares g ON g.nombre = d.grupo_muscular;

-- Ejercicio = nombre del catálogo + equipamiento. Es la unidad que usan rutinas y series.
CREATE TABLE ejercicios (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre_ejercicio_id INTEGER NOT NULL REFERENCES nombres_ejercicio(id) ON DELETE RESTRICT,
    equipamiento_id     INTEGER NOT NULL REFERENCES equipamientos(id) ON DELETE RESTRICT,
    creado_en           TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (nombre_ejercicio_id, equipamiento_id)
);

CREATE TABLE rutinas (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre     TEXT NOT NULL,
    creado_en  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Cada día de la rutina es una columna de la tabla.
CREATE TABLE rutina_dias (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    rutina_id   INTEGER NOT NULL REFERENCES rutinas(id) ON DELETE CASCADE,
    dia_semana  TEXT NOT NULL CHECK (dia_semana IN
                ('lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo')),
    UNIQUE (rutina_id, dia_semana)
);

-- Cada celda de la tabla: un ejercicio dentro de un día.
CREATE TABLE rutina_ejercicios (
    id                     INTEGER PRIMARY KEY AUTOINCREMENT,
    rutina_dia_id          INTEGER NOT NULL REFERENCES rutina_dias(id) ON DELETE CASCADE,
    ejercicio_id           INTEGER NOT NULL REFERENCES ejercicios(id) ON DELETE RESTRICT,
    posicion               INTEGER NOT NULL,
    series_objetivo        INTEGER,
    repeticiones_objetivo  INTEGER,
    peso_objetivo_kg       REAL,
    UNIQUE (rutina_dia_id, posicion)
);

-- Una sesión es la ejecución de un día de rutina en una fecha.
-- La fecha la elige el usuario (por defecto hoy, nunca futura). Puede haber varias sesiones del mismo día en la misma fecha.
-- Un día con sesiones registradas no se puede borrar (RESTRICT), para no perder historial.
CREATE TABLE entrenamientos (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    rutina_dia_id   INTEGER NOT NULL REFERENCES rutina_dias(id) ON DELETE RESTRICT,
    fecha           TEXT NOT NULL,
    creado_en       TEXT NOT NULL DEFAULT (datetime('now'))
);

-- peso_kg es la carga total (una mancuerna de 5 kg usada en par = 10 kg).
CREATE TABLE series (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    entrenamiento_id  INTEGER NOT NULL REFERENCES entrenamientos(id) ON DELETE CASCADE,
    ejercicio_id      INTEGER NOT NULL REFERENCES ejercicios(id) ON DELETE RESTRICT,
    numero_serie      INTEGER NOT NULL,
    peso_kg           REAL CHECK (peso_kg IS NULL OR peso_kg >= 0),
    repeticiones      INTEGER NOT NULL CHECK (repeticiones >= 0),
    creado_en         TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_series_ejercicio ON series(ejercicio_id);
CREATE INDEX idx_entrenamientos_dia_fecha ON entrenamientos(rutina_dia_id, fecha);
