import { expect, test } from 'bun:test';
import { kalenderwoche, wochentage, zeitstand } from '../app/utils/zeit';

test('Wochentag und Uhrzeit in deutscher Zeit, unabhängig von der Server-Zeitzone', () => {
    // Do 08.10.2026 10:20 MESZ
    expect(zeitstand(new Date('2026-10-08T08:20:00Z'))).toEqual({
        montag: '2026-10-05',
        heute: 3,
        jetzt: 620,
    });
    // 23:30 UTC ist in Berlin schon Freitag 01:30
    expect(zeitstand(new Date('2026-10-08T23:30:00Z'))).toMatchObject({ heute: 4, jetzt: 90 });
});

test('am Wochenende wird die nächste Woche angezeigt', () => {
    expect(zeitstand(new Date('2026-10-10T12:00:00Z'))).toMatchObject({
        montag: '2026-10-12',
        heute: -1,
    });
});

test('Wochentage und Kalenderwoche, auch über den Jahreswechsel', () => {
    expect(wochentage('2026-12-28').map((t) => t.datum)).toEqual([
        '28.12.',
        '29.12.',
        '30.12.',
        '31.12.',
        '01.01.',
    ]);
    expect(kalenderwoche('2026-10-05')).toBe(41);
    expect(kalenderwoche('2026-12-28')).toBe(53);
    expect(kalenderwoche('2027-01-04')).toBe(1);
});
