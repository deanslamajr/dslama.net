import React from 'react';

// The markup sets only the custom properties of the skin contract. React's
// style type does not know custom properties.
export const cssVars = (vars: {
  '--i'?: number;
  '--n'?: number;
  '--picture'?: string;
}): React.CSSProperties => vars as React.CSSProperties;
