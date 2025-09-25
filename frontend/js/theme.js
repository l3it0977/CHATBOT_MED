// Theme management
const THEME_KEY = 'app-theme';
const DARK_THEME = 'dark';
const LIGHT_THEME = 'light';
const SYSTEM_THEME = 'system';

class ThemeManager {
    constructor() {
        this.theme = localStorage.getItem(THEME_KEY) || SYSTEM_THEME;
        this.listeners = new Set();
        
        // Observar cambios en el tema del sistema
        if (window.matchMedia) {
            this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            this.mediaQuery.addEventListener('change', () => this.updateTheme());
        }
        
        this.updateTheme();
    }

    getTheme() {
        return this.theme;
    }

    setTheme(newTheme) {
        this.theme = newTheme;
        localStorage.setItem(THEME_KEY, newTheme);
        this.updateTheme();
    }

    getResolvedTheme() {
        if (this.theme === SYSTEM_THEME) {
            return this.getSystemTheme();
        }
        return this.theme;
    }

    getSystemTheme() {
        if (this.mediaQuery) {
            return this.mediaQuery.matches ? DARK_THEME : LIGHT_THEME;
        }
        return LIGHT_THEME;
    }

    toggleTheme() {
        const currentTheme = this.getResolvedTheme();
        this.setTheme(currentTheme === DARK_THEME ? LIGHT_THEME : DARK_THEME);
    }

    updateTheme() {
        const resolvedTheme = this.getResolvedTheme();
        document.documentElement.setAttribute('data-theme', resolvedTheme);
        this.notifyListeners();
    }

    subscribe(callback) {
        this.listeners.add(callback);
        // Llamar inmediatamente con el estado actual
        callback({
            theme: this.theme,
            resolvedTheme: this.getResolvedTheme(),
            isDark: this.getResolvedTheme() === DARK_THEME,
            isLight: this.getResolvedTheme() === LIGHT_THEME,
            isSystem: this.theme === SYSTEM_THEME
        });
        // Retornar función para desuscribirse
        return () => this.listeners.delete(callback);
    }

    notifyListeners() {
        const state = {
            theme: this.theme,
            resolvedTheme: this.getResolvedTheme(),
            isDark: this.getResolvedTheme() === DARK_THEME,
            isLight: this.getResolvedTheme() === LIGHT_THEME,
            isSystem: this.theme === SYSTEM_THEME
        };
        this.listeners.forEach(listener => listener(state));
    }
}

// Exportar una única instancia
export const themeManager = new ThemeManager();