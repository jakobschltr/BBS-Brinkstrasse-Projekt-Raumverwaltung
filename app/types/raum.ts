export type Gebaeude = 'A' | 'B';

export interface Raum {
    id: number;
    name: string;
    code: string;
    gebaeude: Gebaeude;
    etage: string;
    kapazitaet: number;
    ausstattung: string[];
    aktiv: boolean;
    hinweis: string;
}

export interface Reservierung {
    id: number;
    raumId: number;
    /** YYYY-MM-DD */
    datum: string;
    /** Minuten seit 00:00 */
    start: number;
    ende: number;
    personen: number;
    titel: string;
    beschreibung: string;
    /** Anzeigename der buchenden Person */
    von: string;
    userId: string;
}
