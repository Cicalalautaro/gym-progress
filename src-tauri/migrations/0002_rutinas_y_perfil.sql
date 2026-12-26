-- La rutina favorita es la activa: la que se abre primero y la que usan las sesiones y las estadísticas.
ALTER TABLE rutinas ADD COLUMN favorita INTEGER NOT NULL DEFAULT 0 CHECK (favorita IN (0, 1));
UPDATE rutinas SET favorita = 1 WHERE id = (SELECT MIN(id) FROM rutinas);
CREATE UNIQUE INDEX idx_rutinas_favorita ON rutinas(favorita) WHERE favorita = 1;

-- Una sola fila: cada persona usa su propia instalación. Se guarda el nacimiento y no la edad, para que no quede vieja.
CREATE TABLE perfil (
    id                     INTEGER PRIMARY KEY CHECK (id = 1),
    nombre                 TEXT NOT NULL,
    fecha_nacimiento       TEXT NOT NULL,
    sexo                   TEXT NOT NULL CHECK (sexo IN ('mujer', 'hombre')),
    peso_kg                REAL CHECK (peso_kg > 0),
    altura_cm              INTEGER CHECK (altura_cm > 0),
    ejercicio_favorito_id  INTEGER REFERENCES ejercicios(id) ON DELETE SET NULL
);

-- El peso al que se quiere llegar en un ejercicio. No es el peso objetivo de la rutina, que es con el que se entrena.
CREATE TABLE metas (
    ejercicio_id  INTEGER PRIMARY KEY REFERENCES ejercicios(id) ON DELETE CASCADE,
    peso_kg       REAL NOT NULL CHECK (peso_kg > 0)
);
