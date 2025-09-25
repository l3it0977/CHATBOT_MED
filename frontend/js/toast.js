// Toast types y su configuración
const TOAST_TYPES = {
    success: {
        icon: 'fas fa-check-circle',
        className: 'toast-success'
    },
    error: {
        icon: 'fas fa-exclamation-circle',
        className: 'toast-error'
    },
    warning: {
        icon: 'fas fa-exclamation-triangle',
        className: 'toast-warning'
    },
    info: {
        icon: 'fas fa-info-circle',
        className: 'toast-info'
    }
};

class ToastManager {
    constructor() {
        this.container = null;
        this.toasts = new Set();
        this.init();
    }

    init() {
        // Crear el contenedor de toasts si no existe
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.className = 'toast-container';
            document.body.appendChild(this.container);
        }
    }

    show(message, options = {}) {
        const {
            type = 'info',
            duration = 5000,
            position = 'bottom-right',
            dismissible = true
        } = options;

        const toastConfig = TOAST_TYPES[type] || TOAST_TYPES.info;
        
        // Crear el elemento toast
        const toast = document.createElement('div');
        toast.className = `toast ${toastConfig.className}`;
        toast.setAttribute('role', 'alert');
        
        // Contenido del toast
        toast.innerHTML = `
            <div class="toast-content">
                <i class="${toastConfig.icon}"></i>
                <span class="toast-message">${message}</span>
                ${dismissible ? '<button class="toast-dismiss"><i class="fas fa-times"></i></button>' : ''}
            </div>
        `;

        // Posicionamiento
        this.container.className = `toast-container toast-${position}`;
        
        // Agregar el toast al contenedor
        this.container.appendChild(toast);
        this.toasts.add(toast);

        // Animación de entrada
        requestAnimationFrame(() => {
            toast.classList.add('show');
        });

        // Configurar el botón de cerrar
        if (dismissible) {
            const dismissBtn = toast.querySelector('.toast-dismiss');
            dismissBtn.addEventListener('click', () => this.dismiss(toast));
        }

        // Auto dismiss después del tiempo especificado
        if (duration > 0) {
            setTimeout(() => {
                this.dismiss(toast);
            }, duration);
        }

        return {
            dismiss: () => this.dismiss(toast)
        };
    }

    dismiss(toast) {
        if (!toast || !this.toasts.has(toast)) return;

        toast.classList.remove('show');
        toast.addEventListener('transitionend', () => {
            toast.remove();
            this.toasts.delete(toast);
        });
    }

    success(message, options = {}) {
        return this.show(message, { ...options, type: 'success' });
    }

    error(message, options = {}) {
        return this.show(message, { ...options, type: 'error' });
    }

    warning(message, options = {}) {
        return this.show(message, { ...options, type: 'warning' });
    }

    info(message, options = {}) {
        return this.show(message, { ...options, type: 'info' });
    }
}

// Exportar una única instancia
export const toast = new ToastManager();