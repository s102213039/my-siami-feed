import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const config = JSON.parse(readFileSync(new URL('../../.lighthouserc.json', import.meta.url), 'utf8')) as {
  ci: { assert: { assertions: Record<string, unknown> } };
};

describe('lighthouse budget', () => {
  it('fails when performance, accessibility, or script size slip', () => {
    const assertions = config.ci.assert.assertions;

    expect(assertions['categories:performance']).toEqual(['error', { minScore: 0.75 }]);
    expect(assertions['categories:accessibility']).toEqual(['error', { minScore: 0.9 }]);
    expect(assertions['resource-summary:script:size']).toEqual(['error', { maxNumericValue: 900000 }]);
  });
});
