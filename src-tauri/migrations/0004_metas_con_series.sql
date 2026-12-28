-- Una meta pasa a ser series × repeticiones con un peso, por ejemplo 4 × 10 con 80 kg. El peso puede ser 0: son las de propio peso.
-- Las que ya existían eran solo un peso, así que quedan como una repetición.
CREATE TABLE metas_nuevas (
    ejercicio_id  INTEGER PRIMARY KEY REFERENCES ejercicios(id) ON DELETE CASCADE,
    series        INTEGER NOT NULL CHECK (series >= 1),
    repeticiones  INTEGER NOT NULL CHECK (repeticiones >= 1),
    peso_kg       REAL NOT NULL CHECK (peso_kg >= 0)
);
INSERT INTO metas_nuevas (ejercicio_id, series, repeticiones, peso_kg)
SELECT ejercicio_id, 1, 1, peso_kg FROM metas;
DROP TABLE metas;
ALTER TABLE metas_nuevas RENAME TO metas;
