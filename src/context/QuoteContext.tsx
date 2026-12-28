import React, { createContext, useContext, useState, ReactNode } from 'react';

interface QuoteContextType {
  isQuoteOpen: boolean;
  openQuote: () => void;
  closeQuote: () => void;
}

const QuoteContext = createContext<QuoteContextType | undefined>(undefined);

export function QuoteProvider({ children }: { children: ReactNode }) {
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);

  const openQuote = () => {
    // Close the AI concierge overlay first: it renders after this modal in the
    // DOM at the same z-index and would otherwise intercept every click.
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('close-ai-booking'));
    }
    setIsQuoteOpen(true);
  };
  const closeQuote = () => setIsQuoteOpen(false);

  return (
    <QuoteContext.Provider value={{ isQuoteOpen, openQuote, closeQuote }}>
      {children}
    </QuoteContext.Provider>
  );
}

export function useQuote() {
  const context = useContext(QuoteContext);
  if (context === undefined) {
    throw new Error('useQuote must be used within a QuoteProvider');
  }
  return context;
}
