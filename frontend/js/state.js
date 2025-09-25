// Estado global de la aplicación
class AppState {
  constructor() {
    this.session = null
    this.connected = false
  }

  isConnected() {
    return this.connected
  }

  setConnected(status) {
    this.connected = status
  }

  getSession() {
    return this.session
  }

  setSession(session) {
    this.session = session
    if (session) {
      localStorage.setItem('session', JSON.stringify(session))
    } else {
      localStorage.removeItem('session')
    }
  }
}

// Crear instancia global
window.AppState = new AppState()