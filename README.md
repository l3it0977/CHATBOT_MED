# ROBOTECH - Asistente Inteligente de Neuroanatomía

ROBOTECH es un asistente de IA especializado en neuroanatomía y anatomía humana que utiliza redes neuronales avanzadas para procesar documentos PDF y responder consultas médicas.

## 🏗️ Estructura del Proyecto

\`\`\`
robotech/
├── frontend/           # Aplicación web frontend
│   ├── index.html     # Página principal
│   ├── js/            # Scripts JavaScript
│   │   ├── config.js  # Configuración
│   │   ├── api.js     # Cliente API
│   │   ├── chat.js    # Funcionalidad de chat
│   │   ├── documents.js # Gestión de documentos
│   │   ├── ui.js      # Interfaz de usuario
│   │   └── main.js    # Aplicación principal
│   └── styles/        # Estilos CSS
│       ├── main.css   # Estilos principales
│       ├── chat.css   # Estilos del chat
│       └── components.css # Componentes
│
└── backend/           # Servidor backend Python
    ├── neural_network.py  # Red neuronal ML
    ├── pdf_processor.py   # Procesador de PDFs
    ├── chat_engine.py     # Motor de chat
    ├── api_server.py      # Servidor API Flask
    ├── requirements.py    # Instalador de dependencias
    ├── train_model.py     # Entrenamiento del modelo
    └── models/           # Modelos entrenados
        └── config.json   # Configuración del modelo
\`\`\`

## 🚀 Instalación y Uso

### Backend (Python)

1. **Instalar dependencias:**
\`\`\`bash
cd backend
python requirements.py
\`\`\`

2. **Entrenar el modelo:**
\`\`\`bash
python train_model.py
\`\`\`

3. **Ejecutar el servidor:**
\`\`\`bash
python api_server.py
\`\`\`

El servidor estará disponible en `http://localhost:5000`

### Frontend (HTML/CSS/JS)

1. **Servir los archivos:**
\`\`\`bash
cd frontend
python -m http.server 8000
\`\`\`

2. **Abrir en el navegador:**
\`\`\`
http://localhost:8000
\`\`\`

## 🧠 Características

### Backend
- **Red Neuronal Avanzada**: Arquitectura Transformer con multi-head attention
- **Procesamiento de PDFs**: Extracción y análisis de documentos médicos
- **Motor de Chat**: Clasificación de intenciones y respuestas contextuales
- **API REST**: Endpoints completos para integración frontend

### Frontend
- **Interfaz Moderna**: Diseño responsive con tema claro/oscuro
- **Chat Inteligente**: Conversación fluida con el asistente
- **Subida de Documentos**: Drag & drop con procesamiento en tiempo real
- **Gestión de Sesiones**: Historial y estadísticas de conversación

## 📡 API Endpoints

- `GET /api/health` - Estado del servidor
- `POST /api/session/create` - Crear sesión de chat
- `POST /api/chat/message` - Enviar mensaje al asistente
- `POST /api/document/upload` - Subir documento PDF
- `GET /api/session/history/<id>` - Obtener historial
- `GET /api/session/stats/<id>` - Estadísticas de sesión
- `GET /api/documents/list/<id>` - Listar documentos

## 🔧 Tecnologías

**Backend:**
- Python 3.8+
- TensorFlow/Keras
- Flask + Flask-CORS
- NLTK + spaCy
- scikit-learn
- PyPDF2 + PyMuPDF

**Frontend:**
- HTML5 + CSS3
- JavaScript ES6+
- Font Awesome
- Google Fonts

## 📚 Especialización

ROBOTECH está optimizado para:
- Neuroanatomía y estructura del sistema nervioso
- Anatomía humana general
- Procesamiento de literatura médica
- Consultas educativas sobre fisiología

¡Desarrollado para estudiantes y profesionales de medicina!
