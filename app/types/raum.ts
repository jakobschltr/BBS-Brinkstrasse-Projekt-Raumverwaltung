import type { Datum } from '~/utils/zeit';

export type Gebaeude = 'A' | 'B';

export type Raum = {
    id: number;
    name: string;
    code: string;
    gebaeude: Gebaeude;
    etage: string;
    kapazitaet: number;
    ausstattung: string[];
    aktiv: boolean;
    hinweis: string;
};

export type Reservierung = {
    id: number;
    raumId: Raum['id'];
    datum: Datum;
    /** Minuten seit 00:00 */
    start: number;
    ende: number;
    personen: number;
    titel: string;
    beschreibung: string;
    /** Anzeigename der buchenden Person */
    von: string;
    userId: string;
};
