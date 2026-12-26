-- La sesión deja de depender de la rutina: guarda el nombre y el día como texto, y se conserva aunque la rutina se elimine.
-- Las dos columnas son NULL en una sesión sin rutina.
CREATE TABLE entrenamientos_nuevos (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    fecha       TEXT NOT NULL,
    rutina      TEXT,
    dia_semana  TEXT,
    creado_en   TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK ((rutina IS NULL) = (dia_semana IS NULL))
);

INSERT INTO entrenamientos_nuevos (id, fecha, rutina, dia_semana, creado_en)
SELECT e.id, e.fecha, r.nombre, d.dia_semana, e.creado_en
FROM entrenamientos e
JOIN rutina_dias d ON d.id = e.rutina_dia_id
JOIN rutinas r ON r.id = d.rutina_id;

-- series también se copia: borrar entrenamientos con la tabla vieja apuntándole eliminaría las series en cascada.
CREATE TABLE series_nuevas (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    entrenamiento_id  INTEGER NOT NULL REFERENCES entrenamientos_nuevos(id) ON DELETE CASCADE,
    ejercicio_id      INTEGER NOT NULL REFERENCES ejercicios(id) ON DELETE RESTRICT,
    numero_serie      INTEGER NOT NULL,
    peso_kg           REAL NOT NULL CHECK (peso_kg >= 0),
    repeticiones      INTEGER NOT NULL CHECK (repeticiones >= 0),
    creado_en         TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO series_nuevas (id, entrenamiento_id, ejercicio_id, numero_serie, peso_kg, repeticiones, creado_en)
SELECT id, entrenamiento_id, ejercicio_id, numero_serie, peso_kg, repeticiones, creado_en FROM series;

DROP TABLE series;
DROP TABLE entrenamientos;
-- Al renombrar, la referencia de series pasa sola al nombre definitivo.
ALTER TABLE entrenamientos_nuevos RENAME TO entrenamientos;
ALTER TABLE series_nuevas RENAME TO series;

CREATE INDEX idx_series_ejercicio ON series(ejercicio_id);
CREATE INDEX idx_series_entrenamiento ON series(entrenamiento_id);
CREATE INDEX idx_entrenamientos_fecha ON entrenamientos(fecha);
