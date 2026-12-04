import { shouldExposeApiDocs } from './swagger';

describe('shouldExposeApiDocs', () => {
  it('exposes Swagger only in development', () => {
    expect(shouldExposeApiDocs('development')).toBe(true);
    expect(shouldExposeApiDocs('test')).toBe(false);
    expect(shouldExposeApiDocs('production')).toBe(false);
  });
});
