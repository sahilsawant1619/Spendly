import { createContext, useContext } from 'react';

export const DiscreetModeContext = createContext<boolean>(false);

export function useDiscreetMode(): boolean {
  return useContext(DiscreetModeContext);
}
