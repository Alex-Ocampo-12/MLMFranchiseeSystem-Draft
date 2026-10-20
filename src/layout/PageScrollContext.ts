import { createContext, useContext } from "react";
export const PageScrollContext = createContext({ scrollToTop: () => { } });
export const usePageScroll = () => useContext(PageScrollContext);
