class MobileDetector {
    constructor() {
        this.listeners = new Set();
        this.isMobile = this.checkMobile();
        this.init();
    }

    init() {
        // Escuchar cambios en el tamaño de la ventana
        window.addEventListener('resize', () => {
            const wasMobile = this.isMobile;
            this.isMobile = this.checkMobile();
            
            // Notificar solo si hubo un cambio
            if (wasMobile !== this.isMobile) {
                this.notifyListeners();
            }
        });
    }

    checkMobile() {
        // Podemos usar diferentes métodos para detectar dispositivos móviles
        const methods = {
            // Basado en el ancho de la ventana
            screenWidth: () => window.innerWidth <= 768,
            
            // Basado en User Agent (menos confiable pero útil como respaldo)
            userAgent: () => /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),
            
            // Basado en características táctiles
            touchCapability: () => ('ontouchstart' in window) || (navigator.maxTouchPoints > 0)
        };

        // Combinar métodos para una detección más precisa
        return methods.screenWidth() || (methods.userAgent() && methods.touchCapability());
    }

    subscribe(callback) {
        this.listeners.add(callback);
        // Llamar inmediatamente con el estado actual
        callback(this.isMobile);
        // Retornar función para desuscribirse
        return () => this.listeners.delete(callback);
    }

    notifyListeners() {
        this.listeners.forEach(listener => listener(this.isMobile));
    }

    // Getter para obtener el estado actual
    get mobile() {
        return this.isMobile;
    }
}

// Exportar una única instancia
export const mobileDetector = new MobileDetector();