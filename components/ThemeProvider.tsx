"use client";

import React, { createContext, useCallback, useContext, useSyncExternalStore } from "react";

export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "trademaster-letters-theme";
const listeners = new Set<() => void>();

function emitChange() {
    for (const listener of listeners) {
        listener();
    }
}

function readDomTheme(): ThemeMode {
    if (typeof document === "undefined") return "light";
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function applyThemeToDom(next: ThemeMode) {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (next === "dark") {
        root.classList.add("dark");
    } else {
        root.classList.remove("dark");
    }
    root.dataset.theme = next;
    try {
        window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
        // Ignore storage write errors in restricted browsing modes
    }
    emitChange();
}

function subscribeTheme(listener: () => void): () => void {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
        if (e.key === STORAGE_KEY && (e.newValue === "light" || e.newValue === "dark")) {
            applyThemeToDom(e.newValue);
        }
    };
    if (typeof window !== "undefined") {
        window.addEventListener("storage", onStorage);
    }
    return () => {
        listeners.delete(listener);
        if (typeof window !== "undefined") {
            window.removeEventListener("storage", onStorage);
        }
    };
}

function getServerTheme(): ThemeMode {
    return "light";
}

interface ThemeContextValue {
    theme: ThemeMode;
    isDark: boolean;
    setTheme: (next: ThemeMode) => void;
    toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
    theme: "light",
    isDark: false,
    setTheme: () => {},
    toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const theme = useSyncExternalStore(
        subscribeTheme,
        readDomTheme,
        getServerTheme
    );

    const setTheme = useCallback((next: ThemeMode) => {
        applyThemeToDom(next);
    }, []);

    const toggleTheme = useCallback(() => {
        const current = readDomTheme();
        applyThemeToDom(current === "dark" ? "light" : "dark");
    }, []);

    return (
        <ThemeContext.Provider
            value={{
                theme,
                isDark: theme === "dark",
                setTheme,
                toggleTheme,
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    return useContext(ThemeContext);
}
