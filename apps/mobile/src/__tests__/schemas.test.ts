import {
  checkinSchema,
  looksLikeEmail,
  mealSchema,
  setSchema,
  trimTrailingSlashes,
} from '@sumo/shared';

describe('mealSchema', () => {
  const base = {name: 'Yogur', amount: '1', unit: 'porción' as const};

  it('parses decimal commas and drops empty macros', () => {
    const r = mealSchema.parse({...base, protein: '12,5', calories: ''});
    expect(r.protein).toBe(12.5);
    expect(r.calories).toBeUndefined();
    expect(r.amount).toBe(1);
  });

  it('needs at least one nutrient', () => {
    const r = mealSchema.safeParse(base);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe('Completá al menos un valor nutricional.');
  });

  it('matches the server limits', () => {
    expect(mealSchema.safeParse({...base, protein: '2001'}).success).toBe(false);
    expect(mealSchema.safeParse({...base, protein: '5', amount: '0'}).success).toBe(false);
    expect(mealSchema.safeParse({...base, protein: '5', name: ' '}).success).toBe(false);
  });
});

describe('setSchema', () => {
  it('requires whole repetitions', () => {
    expect(setSchema('reps').safeParse({load: '22', quantity: '8'}).success).toBe(true);
    expect(setSchema('reps').safeParse({load: '22', quantity: '8,5'}).success).toBe(false);
  });

  it('allows decimals for distance and time', () => {
    expect(setSchema('m').parse({load: '0', quantity: '12,5'}).quantity).toBe(12.5);
    expect(setSchema('min').safeParse({load: '-1', quantity: '10'}).success).toBe(false);
  });
});

describe('checkinSchema', () => {
  it('accepts a knee-only check-in and rejects an empty one', () => {
    expect(checkinSchema.safeParse({knee: 'mejor'}).success).toBe(true);
    expect(checkinSchema.safeParse({weight: '', waist: ''}).success).toBe(false);
  });

  it('enforces weight and waist ranges', () => {
    expect(checkinSchema.safeParse({weight: '29'}).success).toBe(false);
    expect(checkinSchema.safeParse({waist: '80,5'}).success).toBe(true);
  });
});

describe('text helpers', () => {
  it('trims trailing slashes without touching the rest', () => {
    expect(trimTrailingSlashes('https://api.example//')).toBe('https://api.example');
    expect(trimTrailingSlashes('https://a/b')).toBe('https://a/b');
  });

  it('checks email shape', () => {
    expect(looksLikeEmail('ana@example.com')).toBe(true);
    for (const bad of ['ana', 'ana@', '@x.com', 'a@@x.com', 'a b@x.com', 'a@x.']) {
      expect(looksLikeEmail(bad)).toBe(false);
    }
  });
});
