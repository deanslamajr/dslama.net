import fs from 'fs';
import path from 'path';
import AxeBuilder from '@axe-core/playwright';
import { Page } from '@playwright/test';

// Writes all violations to the file. Returns the serious and critical ones.
export const findAxeProblems = async (
  page: Page,
  file: string
): Promise<string[]> => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(violations, null, 2));
  return violations
    .filter(({ impact }) => impact === 'serious' || impact === 'critical')
    .map(
      ({ id, impact, nodes }) =>
        `axe: ${impact} ${id} (${nodes.length}), first at ${nodes[0].target}`
    );
};
