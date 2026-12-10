import { useCallback, useState } from "react";
export function useModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [key, setKey] = useState(0);
  const openModal = useCallback(() => setIsOpen(true), []);
  const closeModal = useCallback(() => {
    setIsOpen(false);
    setKey((k) => k + 1);
  }, []);
  return { isOpen, key, openModal, closeModal };
}
