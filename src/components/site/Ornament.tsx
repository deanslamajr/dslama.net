import React from 'react';

type OrnamentProps = {
  slot:
    | 'site-top'
    | 'head'
    | 'foot'
    | 'site-bottom'
    | 'page-top'
    | 'page-bottom'
    | 'item-top'
    | 'item-bottom'
    | 'status'
    | 'busy';
  title?: string;
};

// An empty decorative slot that a skin can draw on.
export const Ornament: React.FC<OrnamentProps> = ({ slot, title }) => (
  <span
    className={`ornament ornament--${slot}`}
    aria-hidden="true"
    data-title={title}
  />
);
