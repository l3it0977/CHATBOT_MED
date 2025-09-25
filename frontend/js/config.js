// Configuración de la aplicación
const CONFIG = {
  // URL del backend
  API_BASE_URL: "http://127.0.0.1:5000/api",

  // Configuración de la aplicación
  APP_NAME: "ROBOTECH",
  APP_VERSION: "1.0.0",

  // Configuración del chat
  MAX_MESSAGE_LENGTH: 2000,
  TYPING_DELAY: 1000,
  AUTO_SCROLL_DELAY: 100,

  // Configuración de archivos
  MAX_FILE_SIZE: 16 * 1024 * 1024, // 16MB
  ALLOWED_FILE_TYPES: ["application/pdf"],

  // Configuración de UI
  TOAST_DURATION: 5000,
  ANIMATION_DURATION: 300,

  // Temas
  THEMES: {
    LIGHT: "light",
    DARK: "dark",
  },

  // Estados de conexión
  CONNECTION_STATUS: {
    ONLINE: "online",
    OFFLINE: "offline",
    CONNECTING: "connecting",
  },

  // Tipos de mensaje
  MESSAGE_TYPES: {
    USER: "user",
    ASSISTANT: "assistant",
    SYSTEM: "system",
  },

  // Intenciones del chat
  INTENTS: {
    NEUROANATOMY: "neuroanatomy",
    ANATOMY: "anatomy",
    DOCUMENT_QUERY: "document_query",
    GENERAL: "general",
    GREETING: "greeting",
  },

  // Sugerencias predefinidas
  SUGGESTIONS: [
    "¿Qué es el sistema límbico?",
    "Explica la corteza cerebral",
    "¿Cómo funciona la sinapsis?",
    "Describe el sistema nervioso central",
    "¿Qué son las neuronas motoras?",
  ],

  // Configuración de localStorage
  STORAGE_KEYS: {
    THEME: "robotech_theme",
    SESSION_ID: "robotech_session_id",
    USER_PREFERENCES: "robotech_preferences",
    CHAT_HISTORY: "robotech_chat_history",
  },
}

// Utilidades globales
const Utils = {
  // Generar ID único
  generateId: () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
  },

  // Formatear fecha
  formatDate: (date) => {
    return new Intl.DateTimeFormat("es-ES", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date))
  },

  // Formatear tamaño de archivo
  formatFileSize: (bytes) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  },

  // Truncar texto
  truncateText: (text, maxLength) => {
    if (text.length <= maxLength) return text
    return text.substr(0, maxLength) + "..."
  },

  // Debounce function
  debounce: (func, wait) => {
    let timeout
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout)
        func(...args)
      }
      clearTimeout(timeout)
      timeout = setTimeout(later, wait)
    }
  },

  // Validar archivo PDF
  validatePDFFile: (file) => {
    const errors = []

    if (!file) {
      errors.push("No se seleccionó ningún archivo")
      return errors
    }

    if (file.type !== "application/pdf") {
      errors.push("Solo se permiten archivos PDF")
    }

    if (file.size > CONFIG.MAX_FILE_SIZE) {
      errors.push(`El archivo es demasiado grande. Máximo ${Utils.formatFileSize(CONFIG.MAX_FILE_SIZE)}`)
    }

    return errors
  },

  // Sanitizar HTML
  sanitizeHTML: (str) => {
    const temp = document.createElement("div")
    temp.textContent = str
    return temp.innerHTML
  },

  // Copiar al portapapeles
  copyToClipboard: async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch (err) {
      // Fallback para navegadores más antiguos
      const textArea = document.createElement("textarea")
      textArea.value = text
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand("copy")
      document.body.removeChild(textArea)
      return true
    }
  },
}

// Estado global de la aplicación
const AppState = {
  currentSession: null,
  connectionStatus: CONFIG.CONNECTION_STATUS.OFFLINE,
  theme: localStorage.getItem(CONFIG.STORAGE_KEYS.THEME) || CONFIG.THEMES.LIGHT,
  isLoading: false,
  uploadProgress: 0,
  messages: [],
  documents: [],
  stats: {
    totalMessages: 0,
    totalDocuments: 0,
    totalChunks: 0,
    totalEntities: 0,
  },
}

// Event emitter simple
class EventEmitter {
  constructor() {
    this.events = {}
  }

  on(event, callback) {
    if (!this.events[event]) {
      this.events[event] = []
    }
    this.events[event].push(callback)
  }

  emit(event, data) {
    if (this.events[event]) {
      this.events[event].forEach((callback) => callback(data))
    }
  }

  off(event, callback) {
    if (this.events[event]) {
      this.events[event] = this.events[event].filter((cb) => cb !== callback)
    }
  }
}

// Instancia global del event emitter
const eventBus = new EventEmitter()

console.log("[v0] Configuración cargada:", CONFIG)
