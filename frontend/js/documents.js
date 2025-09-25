// Gestor de documentos
class DocumentManager {
    constructor() {
        this.uploadInput = null;
        this.uploadButton = null;
        this.uploadProgress = null;
        this.documentList = null;
        this.documentsGrid = null;
        this.isUploading = false;
    }

    init() {
        this.uploadInput = document.getElementById('pdfUpload');
        this.uploadButton = document.getElementById('uploadBtn');
        this.uploadProgress = document.getElementById('uploadProgress');
        this.documentList = document.getElementById('documentList');
        this.documentsGrid = document.getElementById('documentsGrid');

        if (!this.uploadInput || !this.uploadButton) {
            console.error('No se encontraron los elementos necesarios para la carga de documentos');
            return;
        }

        this.setupEventListeners();
        this.loadDocuments();
        console.log('DocumentManager inicializado correctamente');
    }

  // Configurar event listeners
  setupEventListeners() {
    // Botón de subida
    if (this.uploadButton) {
      this.uploadButton.addEventListener("click", (e) => {
        e.preventDefault()
        if (!this.uploadInput) {
          console.error('No se encontró el input de archivo')
          return
        }
        this.uploadInput.click()
      })
    }

    // Input de archivo
    if (this.uploadInput) {
      this.uploadInput.addEventListener("change", async (e) => {
        const file = e.target.files[0]
        if (file) {
          try {
            await this.uploadDocument(file)
          } catch (error) {
            console.error('Error al subir el documento:', error)
            showToast('Error al subir el documento', 'error')
          }
        }
      })
    }

    // Botones de la página principal
    const uploadDocBtn = document.getElementById("uploadDocBtn")
    if (uploadDocBtn) {
      uploadDocBtn.addEventListener("click", (e) => {
        e.preventDefault()
        if (!this.uploadInput) {
          console.error('No se encontró el input de archivo')
          return
        }
        this.uploadInput.click()
      })
    }

    // Eventos del bus
    window.eventBus.on("documentUploaded", (document) => {
      this.onDocumentUploaded(document)
    })

    window.eventBus.on("documentsLoaded", (documents) => {
      this.renderDocuments(documents)
    })

    window.eventBus.on("sessionCreated", () => {
      this.loadDocuments()
    })
  }

  // Subir documento
  async uploadDocument(file) {
    const AppState = window.AppState
    const UI = window.UI
    const API = window.API
    const Utils = window.Utils

    if (!AppState.currentSession) {
      UI.showToast("No hay sesión activa. Creando nueva sesión...", "warning")
      try {
        await API.initializeSession()
      } catch (error) {
        UI.showToast("Error al crear sesión: " + error.message, "error")
        return
      }
    }

    // Validar archivo
    const validationErrors = Utils.validatePDFFile(file)
    if (validationErrors.length > 0) {
      UI.showToast(validationErrors.join(", "), "error")
      return
    }

    // Mostrar progreso
    this.showUploadProgress()

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch(`${CONFIG.API_BASE_URL}/documents/upload`, {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        throw new Error(`Error al subir el documento: ${response.statusText}`)
      }

      const result = await response.json()
      this.hideUploadProgress()
      UI.showToast(`Documento "${result.filename}" procesado exitosamente`, "success")
      
      // Recargar la lista de documentos
      await this.loadDocuments()
      
      // Limpiar input
      this.uploadInput.value = ""
    } catch (error) {
      this.hideUploadProgress()
      UI.showToast("Error al subir documento: " + error.message, "error")
      this.uploadInput.value = ""
    }
  }

  // Mostrar progreso de subida
  showUploadProgress() {
    if (this.uploadProgress) {
      this.uploadProgress.style.display = "block"
    }

    if (this.uploadButton) {
      this.uploadButton.disabled = true
      this.uploadButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Subiendo...</span>'
    }
  }

  // Actualizar progreso de subida
  updateUploadProgress(progress) {
    const progressFill = this.uploadProgress?.querySelector(".progress-fill")
    const progressText = this.uploadProgress?.querySelector(".progress-text")

    if (progressFill) {
      progressFill.style.width = `${progress}%`
    }

    if (progressText) {
      if (progress < 100) {
        progressText.textContent = `Subiendo... ${Math.round(progress)}%`
      } else {
        progressText.textContent = "Procesando con IA..."
      }
    }
  }

  // Ocultar progreso de subida
  hideUploadProgress() {
    if (this.uploadProgress) {
      this.uploadProgress.style.display = "none"
    }

    if (this.uploadButton) {
      this.uploadButton.disabled = false
      this.uploadButton.innerHTML = '<i class="fas fa-file-pdf"></i> <span>Subir PDF</span>'
    }
  }

  // Cargar documentos
  async loadDocuments() {
    const AppState = window.AppState
    const API = window.API

    if (!AppState.currentSession) {
      return
    }

    try {
      await API.loadDocuments()
    } catch (error) {
      console.error("[v0] Error al cargar documentos:", error)
    }
  }

  // Manejar documento subido
  onDocumentUploaded(document) {
    const Utils = window.Utils

    // Agregar a la lista del sidebar
    this.addDocumentToSidebar(document)

    // Actualizar estadísticas
    this.updateDocumentStats()

    // Recargar lista completa
    this.loadDocuments()
  }

  // Agregar documento al sidebar
  addDocumentToSidebar(document) {
    if (!this.documentList) return

    const documentItem = document.createElement("div")
    documentItem.className = "document-item"
    documentItem.innerHTML = `
            <div class="document-name">${Utils.truncateText(document.filename, 25)}</div>
            <div class="document-stats">
                <span>${document.chunks} fragmentos</span>
                <span>${document.entities} entidades</span>
            </div>
        `

    this.documentList.appendChild(documentItem)
  }

  // Renderizar documentos en la página de documentos
  renderDocuments(documents) {
    if (!this.documentsGrid) return

    const Utils = window.Utils

    if (documents.length === 0) {
      this.documentsGrid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-file-pdf"></i>
                    <h3>No hay documentos</h3>
                    <p>Sube tu primer documento PDF para comenzar a analizarlo con IA</p>
                </div>
            `
      return
    }

    this.documentsGrid.innerHTML = documents
      .map(
        (doc) => `
            <div class="document-card">
                <div class="document-card-header">
                    <i class="fas fa-file-pdf"></i>
                    <div class="document-card-title">${Utils.truncateText(doc.document_id, 20)}</div>
                </div>
                <div class="document-card-stats">
                    <div class="document-stat">
                        <span class="document-stat-number">${doc.chunks}</span>
                        <span class="document-stat-label">Fragmentos</span>
                    </div>
                    <div class="document-stat">
                        <span class="document-stat-number">${doc.entities}</span>
                        <span class="document-stat-label">Entidades</span>
                    </div>
                </div>
                <div class="document-card-actions">
                    <button class="btn-outline" onclick="documentManager.analyzeDocument('${doc.document_id}')">
                        <i class="fas fa-search"></i> Analizar
                    </button>
                    <button class="btn-outline" onclick="documentManager.deleteDocument('${doc.document_id}')">
                        <i class="fas fa-trash"></i> Eliminar
                    </button>
                </div>
            </div>
        `,
      )
      .join("")
  }

  // Analizar documento (cambiar a chat y hacer pregunta)
  analyzeDocument(documentId) {
    const UI = window.UI
    const chatManager = window.chatManager

    UI.showSection("chat")

    const analysisMessage = `Analiza el documento ${documentId} y proporciona un resumen de su contenido médico.`

    // Simular que el usuario escribió el mensaje
    const messageInput = document.getElementById("messageInput")
    if (messageInput) {
      messageInput.value = analysisMessage
      chatManager.sendMessage()
    }
  }

  // Eliminar documento (placeholder)
  deleteDocument(documentId) {
    if (confirm("¿Estás seguro de que quieres eliminar este documento?")) {
      const UI = window.UI
      UI.showToast("Función de eliminación no implementada aún", "warning")
    }
  }

  // Actualizar estadísticas de documentos
  updateDocumentStats() {
    const AppState = window.AppState

    const totalDocuments = document.getElementById("totalDocuments")
    const totalChunks = document.getElementById("totalChunks")
    const totalEntities = document.getElementById("totalEntities")

    if (totalDocuments) {
      totalDocuments.textContent = AppState.stats.totalDocuments
    }

    if (totalChunks) {
      totalChunks.textContent = AppState.stats.totalChunks
    }

    if (totalEntities) {
      totalEntities.textContent = AppState.stats.totalEntities
    }
  }
}

// Instancia global del document manager
const documentManager = new DocumentManager()

console.log("[v0] Document manager inicializado")
