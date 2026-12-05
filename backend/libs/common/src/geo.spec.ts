import { classifyLocation, distanceM, Place, roundCoord } from './geo';

const home: Place = { kind: 'HOME', name: 'Home', latitude: -6.595, longitude: 106.816, radiusM: 100 }; // Bogor
const office: Place = { kind: 'OFFICE', name: 'Dexa Group HQ', latitude: -6.2735, longitude: 106.7192, radiusM: 150 }; // Bintaro
// Moves a point north by n metres (1 degree of latitude is about 111,195 m).
const north = (p: { latitude: number; longitude: number }, m: number) => ({ latitude: p.latitude + m / 111_195, longitude: p.longitude });

describe('distanceM', () => {
  it('matches known distances', () => {
    expect(distanceM(home, home)).toBe(0);
    expect(distanceM(home, north(home, 100))).toBeCloseTo(100, 0);
    // Bogor to Bintaro is about 37 km in a straight line.
    expect(distanceM(home, office) / 1000).toBeCloseTo(37.3, 0);
  });
});

describe('classifyLocation', () => {
  const places = [home, office];
  it('WFH inside the home radius', () => {
    expect(classifyLocation({ ...north(home, 40), accuracyM: 15 }, places)).toMatchObject({ mode: 'WFH', place: 'Home', distanceM: 40 });
  });
  it('gives the benefit of the doubt within the GPS accuracy, and no more', () => {
    expect(classifyLocation({ ...north(home, 130), accuracyM: 35 }, places).mode).toBe('WFH'); // 130 - 35 = 95 <= 100
    expect(classifyLocation({ ...north(home, 130), accuracyM: 25 }, places).mode).toBe('OUTSIDE'); // 105 > 100
  });
  it('WFO at an office', () => {
    expect(classifyLocation({ ...north(office, 60), accuracyM: 20 }, places)).toMatchObject({ mode: 'WFO', place: 'Dexa Group HQ' });
  });
  it('OUTSIDE reports the nearest registered place and its distance', () => {
    const r = classifyLocation({ ...north(home, 2500), accuracyM: 10 }, places);
    expect(r).toMatchObject({ mode: 'OUTSIDE', place: 'Home' });
    expect(r.distanceM).toBeCloseTo(2500, -1);
  });
  it('UNVERIFIED when the fix is too imprecise to tell', () => {
    expect(classifyLocation({ ...home, accuracyM: 201 }, places).mode).toBe('UNVERIFIED');
    expect(classifyLocation({ ...home, accuracyM: 200 }, places).mode).toBe('WFH');
  });
  it('works without a home location (office only)', () => {
    expect(classifyLocation({ ...home, accuracyM: 10 }, [office]).mode).toBe('OUTSIDE');
    expect(classifyLocation({ ...home, accuracyM: 10 }, []).mode).toBe('OUTSIDE');
  });
  it('when home and office overlap, the place the fix is most clearly inside wins', () => {
    const nearHome: Place = { ...office, latitude: north(home, 150).latitude, longitude: home.longitude };
    expect(classifyLocation({ ...north(home, 10), accuracyM: 5 }, [home, nearHome]).mode).toBe('WFH');
    expect(classifyLocation({ ...north(home, 140), accuracyM: 5 }, [home, nearHome]).mode).toBe('WFO');
  });
  it('rounds stored coordinates to about 11 m', () => {
    expect(roundCoord(-6.5951234)).toBe(-6.5951);
    expect(roundCoord(106.81678)).toBe(106.8168);
  });
});
