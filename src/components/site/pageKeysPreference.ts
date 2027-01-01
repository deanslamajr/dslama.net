const STORAGE_KEY = 'pageKeys';

// Without storage, for example in a private window, the choice lasts until the
// page reloads.
let isOnWithoutStorage = true;

export const arePageKeysOn = (): boolean => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch (error) {
    return isOnWithoutStorage;
  }
};

export const storePageKeys = (isOn: boolean): void => {
  isOnWithoutStorage = isOn;
  try {
    window.localStorage.setItem(STORAGE_KEY, isOn ? 'on' : 'off');
  } catch (error) {
    // See above.
  }
};
