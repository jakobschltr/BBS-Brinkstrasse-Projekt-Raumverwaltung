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
    /** Wochentag der angezeigten Woche (0 = Montag), siehe useZeit */
    tag: number;
    /** Minuten seit 00:00 */
    start: number;
    ende: number;
    von: string;
    titel: string;
}
