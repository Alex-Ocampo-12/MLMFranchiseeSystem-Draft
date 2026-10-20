import { createContext } from "react";
export const ModalBusyContext = createContext<(busy: boolean) => void>(
  () => { },
);
