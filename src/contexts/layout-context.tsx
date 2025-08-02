
"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

interface LayoutContextType {
  isDistractionFree: boolean;
  setIsDistractionFree: (isFree: boolean) => void;
}

const LayoutContext = createContext<LayoutContextType | undefined>(undefined);

export const LayoutProvider = ({ children }: { children: ReactNode }) => {
  const [isDistractionFree, setIsDistractionFree] = useState(false);

  return (
    <LayoutContext.Provider value={{ isDistractionFree, setIsDistractionFree }}>
      {children}
    </LayoutContext.Provider>
  );
};

export const useLayout = () => {
  const context = useContext(LayoutContext);
  if (context === undefined) {
    throw new Error("useLayout must be used within a LayoutProvider");
  }
  return context;
};
