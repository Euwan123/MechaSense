import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const LogContext = createContext(null);

function formatTime(d) {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function LogProvider({ children }) {
  const [entries, setEntries] = useState([]);

  const addLog = useCallback((msg, type = 'info') => {
    setEntries((prev) =>
      [{ ts: Date.now(), timeLabel: formatTime(new Date()), msg, type }, ...prev].slice(0, 200)
    );
  }, []);

  const clearLog = useCallback(() => {
    setEntries([]);
  }, []);

  const value = useMemo(() => ({ entries, addLog, clearLog }), [entries, addLog, clearLog]);

  return <LogContext.Provider value={value}>{children}</LogContext.Provider>;
}

export function useLog() {
  const ctx = useContext(LogContext);
  if (!ctx) {
    throw new Error('useLog must be used inside LogProvider');
  }
  return ctx;
}
