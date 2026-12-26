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

-- Grupos musculares en jerarquía. Los porcentajes se asignan solo a hojas (grupos sin hijos).
-- Que sean hojas y que sumen 100 por ejercicio se valida en Rust.
CREATE TABLE grupos_musculares (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre    TEXT NOT NULL UNIQUE,
    padre_id  INTEGER REFERENCES grupos_musculares(id) ON DELETE RESTRICT
);

INSERT INTO grupos_musculares (nombre) VALUES
    ('pecho'),
    ('isquiotibiales'),
    ('espalda'),
    ('hombros'),
    ('bíceps'),
    ('tríceps'),
    ('antebrazos'),
    ('core'),
    ('glúteos'),
    ('cuádriceps'),
    ('gemelos');

INSERT INTO grupos_musculares (nombre, padre_id) VALUES
    ('dorsal ancho',           (SELECT id FROM grupos_musculares WHERE nombre = 'espalda')),
    ('trapecio',               (SELECT id FROM grupos_musculares WHERE nombre = 'espalda')),
    ('romboides',              (SELECT id FROM grupos_musculares WHERE nombre = 'espalda')),
    ('erectores espinales',    (SELECT id FROM grupos_musculares WHERE nombre = 'espalda')),
    ('deltoides anterior',     (SELECT id FROM grupos_musculares WHERE nombre = 'hombros')),
    ('deltoides lateral',      (SELECT id FROM grupos_musculares WHERE nombre = 'hombros')),
    ('deltoides posterior',    (SELECT id FROM grupos_musculares WHERE nombre = 'hombros')),
    ('bíceps cabeza larga',    (SELECT id FROM grupos_musculares WHERE nombre = 'bíceps')),
    ('bíceps cabeza corta',    (SELECT id FROM grupos_musculares WHERE nombre = 'bíceps')),
    ('braquial',               (SELECT id FROM grupos_musculares WHERE nombre = 'bíceps')),
    ('tríceps cabeza larga',   (SELECT id FROM grupos_musculares WHERE nombre = 'tríceps')),
    ('tríceps cabeza lateral', (SELECT id FROM grupos_musculares WHERE nombre = 'tríceps')),
    ('tríceps cabeza medial',  (SELECT id FROM grupos_musculares WHERE nombre = 'tríceps')),
    ('antebrazo flexores',     (SELECT id FROM grupos_musculares WHERE nombre = 'antebrazos')),
    ('antebrazo extensores',   (SELECT id FROM grupos_musculares WHERE nombre = 'antebrazos')),
    ('recto abdominal',        (SELECT id FROM grupos_musculares WHERE nombre = 'core')),
    ('oblicuos',               (SELECT id FROM grupos_musculares WHERE nombre = 'core')),
    ('glúteo mayor',           (SELECT id FROM grupos_musculares WHERE nombre = 'glúteos')),
    ('glúteo medio',           (SELECT id FROM grupos_musculares WHERE nombre = 'glúteos')),
    ('recto femoral',          (SELECT id FROM grupos_musculares WHERE nombre = 'cuádriceps')),
    ('vastos',                 (SELECT id FROM grupos_musculares WHERE nombre = 'cuádriceps')),
    ('gastrocnemio',           (SELECT id FROM grupos_musculares WHERE nombre = 'gemelos')),
    ('sóleo',                  (SELECT id FROM grupos_musculares WHERE nombre = 'gemelos'));

-- Catálogo de nombres de ejercicio. 'base' viene con la app; 'usuario' lo crea la persona.
-- clave = nombre normalizado (minúsculas, sin acentos, espacios simples). Evita duplicados.
CREATE TABLE nombres_ejercicio (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre  TEXT NOT NULL,
    clave   TEXT NOT NULL UNIQUE,
    origen  TEXT NOT NULL DEFAULT 'base' CHECK (origen IN ('base', 'usuario'))
);

INSERT INTO nombres_ejercicio (nombre, clave) VALUES
    ('Press banca', 'press banca'),
    ('Press inclinado', 'press inclinado'),
    ('Mariposa', 'mariposa'),
    ('Flexiones', 'flexiones'),
    ('Fondos', 'fondos'),
    ('Cruce de poleas', 'cruce de poleas'),
    ('Dominadas', 'dominadas'),
    ('Jalón al pecho (agarre abierto)', 'jalon al pecho (agarre abierto)'),
    ('Jalón al pecho (agarre cerrado)', 'jalon al pecho (agarre cerrado)'),
    ('Remo', 'remo'),
    ('Peso muerto', 'peso muerto'),
    ('Press militar', 'press militar'),
    ('Vuelos laterales', 'vuelos laterales'),
    ('Face pulls', 'face pulls'),
    ('Curl de bíceps', 'curl de biceps'),
    ('Curl de martillo', 'curl de martillo'),
    ('Press francés', 'press frances'),
    ('Extensiones por encima de la cabeza', 'extensiones por encima de la cabeza'),
    ('Plancha', 'plancha'),
    ('Abdominales', 'abdominales'),
    ('Puente de glúteos', 'puente de gluteos'),
    ('Sentadilla', 'sentadilla'),
    ('Prensa', 'prensa'),
    ('Elevaciones de talones', 'elevaciones de talones');

-- Configuración predeterminada de porcentajes por nombre (plantilla).
CREATE TABLE porcentajes_predeterminados (
    nombre_ejercicio_id  INTEGER NOT NULL REFERENCES nombres_ejercicio(id) ON DELETE CASCADE,
    grupo_muscular_id    INTEGER NOT NULL REFERENCES grupos_musculares(id) ON DELETE RESTRICT,
    porcentaje           INTEGER NOT NULL CHECK (porcentaje BETWEEN 1 AND 100),
    PRIMARY KEY (nombre_ejercicio_id, grupo_muscular_id)
);

WITH datos(nombre_ejercicio, grupo_muscular, porcentaje) AS (VALUES
    ('Press banca', 'pecho', 60), ('Press banca', 'tríceps cabeza lateral', 10), ('Press banca', 'tríceps cabeza medial', 10), ('Press banca', 'tríceps cabeza larga', 5), ('Press banca', 'deltoides anterior', 15),
    ('Press inclinado', 'pecho', 55), ('Press inclinado', 'deltoides anterior', 30), ('Press inclinado', 'tríceps cabeza lateral', 5), ('Press inclinado', 'tríceps cabeza medial', 5), ('Press inclinado', 'tríceps cabeza larga', 5),
    ('Mariposa', 'pecho', 80), ('Mariposa', 'deltoides anterior', 20),
    ('Flexiones', 'pecho', 55), ('Flexiones', 'tríceps cabeza lateral', 10), ('Flexiones', 'tríceps cabeza medial', 10), ('Flexiones', 'tríceps cabeza larga', 5), ('Flexiones', 'recto abdominal', 5), ('Flexiones', 'oblicuos', 5), ('Flexiones', 'deltoides anterior', 10),
    ('Fondos', 'pecho', 50), ('Fondos', 'tríceps cabeza lateral', 15), ('Fondos', 'tríceps cabeza medial', 15), ('Fondos', 'tríceps cabeza larga', 10), ('Fondos', 'deltoides anterior', 10),
    ('Cruce de poleas', 'pecho', 90), ('Cruce de poleas', 'deltoides anterior', 10),
    ('Dominadas', 'dorsal ancho', 40), ('Dominadas', 'romboides', 10), ('Dominadas', 'trapecio', 10), ('Dominadas', 'bíceps cabeza larga', 15), ('Dominadas', 'bíceps cabeza corta', 10), ('Dominadas', 'braquial', 5), ('Dominadas', 'recto abdominal', 5), ('Dominadas', 'oblicuos', 5),
    ('Jalón al pecho (agarre abierto)', 'dorsal ancho', 45), ('Jalón al pecho (agarre abierto)', 'trapecio', 10), ('Jalón al pecho (agarre abierto)', 'romboides', 10), ('Jalón al pecho (agarre abierto)', 'erectores espinales', 5), ('Jalón al pecho (agarre abierto)', 'bíceps cabeza larga', 10), ('Jalón al pecho (agarre abierto)', 'bíceps cabeza corta', 5), ('Jalón al pecho (agarre abierto)', 'braquial', 5), ('Jalón al pecho (agarre abierto)', 'deltoides posterior', 10),
    ('Jalón al pecho (agarre cerrado)', 'dorsal ancho', 45), ('Jalón al pecho (agarre cerrado)', 'trapecio', 5), ('Jalón al pecho (agarre cerrado)', 'romboides', 5), ('Jalón al pecho (agarre cerrado)', 'erectores espinales', 5), ('Jalón al pecho (agarre cerrado)', 'bíceps cabeza larga', 15), ('Jalón al pecho (agarre cerrado)', 'bíceps cabeza corta', 15), ('Jalón al pecho (agarre cerrado)', 'braquial', 5), ('Jalón al pecho (agarre cerrado)', 'deltoides posterior', 5),
    ('Remo', 'dorsal ancho', 30), ('Remo', 'romboides', 15), ('Remo', 'trapecio', 15), ('Remo', 'erectores espinales', 10), ('Remo', 'bíceps cabeza larga', 10), ('Remo', 'bíceps cabeza corta', 5), ('Remo', 'braquial', 5), ('Remo', 'deltoides posterior', 10),
    ('Peso muerto', 'erectores espinales', 20), ('Peso muerto', 'dorsal ancho', 5), ('Peso muerto', 'trapecio', 10), ('Peso muerto', 'glúteo mayor', 20), ('Peso muerto', 'glúteo medio', 5), ('Peso muerto', 'isquiotibiales', 30), ('Peso muerto', 'recto abdominal', 5), ('Peso muerto', 'oblicuos', 5),
    ('Press militar', 'deltoides anterior', 40), ('Press militar', 'deltoides lateral', 30), ('Press militar', 'tríceps cabeza lateral', 10), ('Press militar', 'tríceps cabeza medial', 10), ('Press militar', 'tríceps cabeza larga', 10),
    ('Vuelos laterales', 'deltoides lateral', 90), ('Vuelos laterales', 'trapecio', 10),
    ('Face pulls', 'deltoides posterior', 40), ('Face pulls', 'deltoides lateral', 20), ('Face pulls', 'romboides', 20), ('Face pulls', 'trapecio', 20),
    ('Curl de bíceps', 'bíceps cabeza larga', 40), ('Curl de bíceps', 'bíceps cabeza corta', 30), ('Curl de bíceps', 'braquial', 20), ('Curl de bíceps', 'deltoides anterior', 10),
    ('Curl de martillo', 'bíceps cabeza larga', 30), ('Curl de martillo', 'bíceps cabeza corta', 20), ('Curl de martillo', 'braquial', 20), ('Curl de martillo', 'antebrazo flexores', 20), ('Curl de martillo', 'deltoides anterior', 10),
    ('Press francés', 'tríceps cabeza larga', 50), ('Press francés', 'tríceps cabeza medial', 20), ('Press francés', 'tríceps cabeza lateral', 20), ('Press francés', 'pecho', 10),
    ('Extensiones por encima de la cabeza', 'tríceps cabeza larga', 60), ('Extensiones por encima de la cabeza', 'tríceps cabeza lateral', 20), ('Extensiones por encima de la cabeza', 'tríceps cabeza medial', 20),
    ('Plancha', 'recto abdominal', 40), ('Plancha', 'oblicuos', 40), ('Plancha', 'deltoides anterior', 10), ('Plancha', 'glúteo mayor', 10),
    ('Abdominales', 'recto abdominal', 70), ('Abdominales', 'oblicuos', 30),
    ('Puente de glúteos', 'glúteo mayor', 45), ('Puente de glúteos', 'glúteo medio', 15), ('Puente de glúteos', 'isquiotibiales', 30), ('Puente de glúteos', 'recto abdominal', 5), ('Puente de glúteos', 'oblicuos', 5),
    ('Sentadilla', 'recto femoral', 15), ('Sentadilla', 'vastos', 30), ('Sentadilla', 'glúteo mayor', 20), ('Sentadilla', 'glúteo medio', 10), ('Sentadilla', 'isquiotibiales', 15), ('Sentadilla', 'recto abdominal', 5), ('Sentadilla', 'oblicuos', 5),
    ('Prensa', 'recto femoral', 15), ('Prensa', 'vastos', 45), ('Prensa', 'glúteo mayor', 15), ('Prensa', 'glúteo medio', 10), ('Prensa', 'isquiotibiales', 15),
    ('Elevaciones de talones', 'gastrocnemio', 70), ('Elevaciones de talones', 'sóleo', 30)
)
INSERT INTO porcentajes_predeterminados (nombre_ejercicio_id, grupo_muscular_id, porcentaje)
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

-- Porcentajes propios de cada ejercicio. Se copian de porcentajes_predeterminados al crearlo y después son editables.
CREATE TABLE ejercicio_porcentajes (
    ejercicio_id       INTEGER NOT NULL REFERENCES ejercicios(id) ON DELETE CASCADE,
    grupo_muscular_id  INTEGER NOT NULL REFERENCES grupos_musculares(id) ON DELETE RESTRICT,
    porcentaje         INTEGER NOT NULL CHECK (porcentaje BETWEEN 1 AND 100),
    PRIMARY KEY (ejercicio_id, grupo_muscular_id)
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

-- peso_kg es la carga total (una mancuerna de 5 kg usada en par = 10 kg). Obligatorio; en ejercicios de peso corporal se carga el peso que el usuario quiera contar (0 es válido).
CREATE TABLE series (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    entrenamiento_id  INTEGER NOT NULL REFERENCES entrenamientos(id) ON DELETE CASCADE,
    ejercicio_id      INTEGER NOT NULL REFERENCES ejercicios(id) ON DELETE RESTRICT,
    numero_serie      INTEGER NOT NULL,
    peso_kg           REAL NOT NULL CHECK (peso_kg >= 0),
    repeticiones      INTEGER NOT NULL CHECK (repeticiones >= 0),
    creado_en         TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_series_ejercicio ON series(ejercicio_id);
CREATE INDEX idx_entrenamientos_dia_fecha ON entrenamientos(rutina_dia_id, fecha);
