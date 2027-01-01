import React, { useEffect, useState } from 'react';

import { arePageKeysOn, storePageKeys } from './pageKeysPreference';

// Turns the keys 1 to 4 off, which WCAG 2.1.4 asks for: a visitor who controls
// the browser by voice can type a digit by accident.
export const PageKeysSwitch: React.FC = () => {
  const [isOn, setIsOn] = useState(true);

  // The server renders "on". Only the browser knows the choice.
  useEffect(() => setIsOn(arePageKeysOn()), []);

  return (
    <button
      type="button"
      className="page-keys-switch"
      onClick={() => {
        storePageKeys(!isOn);
        setIsOn(!isOn);
      }}>
      keys 1 to 4 open the pages: {isOn ? 'on' : 'off'}
    </button>
  );
};
