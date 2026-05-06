import { create } from "zustand";

interface HelloState {
  message: string;
  setMessage: (m: string) => void;
}

export const useHelloStore = create<HelloState>((set) => ({
  message: "",
  setMessage: (message) => set({ message }),
}));
