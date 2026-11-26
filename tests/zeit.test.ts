import { expect, test } from 'bun:test';
import {
    kalenderwoche,
    plusTage,
    startzeiten,
    tagInfo,
    werktag,
    wochentag,
    zeitstand,
} from '../app/utils/zeit';

test('Datum und Uhrzeit in deutscher Zeit, unabhängig von der Server-Zeitzone', () => {
    // Do 08.10.2026 10:20 MESZ
    expect(zeitstand(new Date('2026-10-08T08:20:00Z'))).toEqual({
        heute: '2026-10-08',
        jetzt: 620,
    });
    // 23:30 UTC ist in Berlin schon Freitag 01:30
    expect(zeitstand(new Date('2026-10-08T23:30:00Z'))).toEqual({ heute: '2026-10-09', jetzt: 90 });
    // Winterzeit: 08:20 UTC = 09:20 MEZ
    expect(zeitstand(new Date('2026-12-01T08:20:00Z')).jetzt).toBe(560);
});

test('Wochentage, Wochenende und Monats-/Jahreswechsel', () => {
    expect(wochentag('2026-10-08')).toBe(3);
    expect(werktag('2026-10-10')).toBe('2026-10-12'); // Sa → Mo
    expect(werktag('2026-10-11')).toBe('2026-10-12'); // So → Mo
    expect(werktag('2026-10-09')).toBe('2026-10-09');
    expect(plusTage('2026-12-31', 1)).toBe('2027-01-01');
    expect(tagInfo('2026-10-08')).toEqual({
        kurz: 'Do',
        lang: 'Donnerstag',
        datum: '08.10.',
        jahr: 2026,
    });
});

test('Kalenderwoche, auch über den Jahreswechsel', () => {
    expect(kalenderwoche('2026-10-08')).toBe(41);
    expect(kalenderwoche('2026-12-31')).toBe(53);
    expect(kalenderwoche('2027-01-04')).toBe(1);
    expect(kalenderwoche('2027-01-01')).toBe(53); // Fr 01.01.2027 gehört noch zu KW 53/2026
});

test('Startzeiten im Viertelstunden-Raster bis Tagesende', () => {
    expect(startzeiten(1080, 30)).toEqual([1080, 1095, 1110]); // 18:00–18:30 … 18:30–19:00
    expect(startzeiten(1110, 30)).toEqual([1110]);
    expect(startzeiten(1125, 30)).toEqual([]);
});
