# Instrucciones para agentes AI en ROBOTECH

Este proyecto es un asistente inteligente de neuroanatomía que integra un backend Python con IA y un frontend web moderno. Sigue estas pautas para ser productivo rápidamente:

## Arquitectura general
- **Backend (`backend/`)**: Servidor Flask con endpoints REST, motor de chat, procesamiento de PDFs y red neuronal (Transformer). Los archivos clave son `api_server.py`, `chat_engine.py`, `pdf_processor.py`, `neural_network.py` y `train_model.py`.
- **Frontend (`frontend/` y `app/`)**: Aplicación web con HTML, CSS y JS (en `frontend/`), y componentes React/Next.js en `app/` y `components/`.
- **Comunicación**: El frontend consume la API REST del backend en `http://localhost:5000`.

## Flujos de trabajo críticos
- **Instalación backend**: Ejecuta `python requirements.py` en la carpeta `backend/` para instalar dependencias.
- **Entrenamiento de modelo**: Corre `python train_model.py` para entrenar la IA (opcional si ya hay modelos en `backend/models/`).
- **Servidor backend**: Inicia con `python api_server.py`.
- **Frontend estático**: Sirve con `python -m http.server 8000` desde `frontend/` o usa Next.js en `app/`.

## Convenciones y patrones
- **Backend**:
  - Los endpoints Flask están en `api_server.py`.
  - El procesamiento de PDFs y entidades médicas está en `pdf_processor.py`.
  - El motor de chat usa contexto y clasificación de intenciones (`chat_engine.py`).
  - Los modelos y configuraciones se guardan en `models/`.
- **Frontend**:
  - JS modular en `frontend/js/` (cada archivo tiene una responsabilidad clara: API, chat, UI, documentos).
  - Configuración editable en `frontend/js/config.js` (URL backend, límites, temas).
  - Componentes reutilizables en `components/ui/` y `app/`.

## Integraciones y dependencias
- **Python**: TensorFlow, Flask, Flask-CORS, NLTK, spaCy, scikit-learn, PyPDF2, PyMuPDF.
- **Frontend**: HTML/CSS/JS puro y React/Next.js (verifica `package.json` y `tsconfig.json`).

## Ejemplo de flujo de desarrollo
1. Instala dependencias backend: `python requirements.py`
2. Entrena el modelo si es necesario: `python train_model.py`
3. Inicia el backend: `python api_server.py`
4. Sirve el frontend: `python -m http.server 8000` o inicia Next.js
5. Accede a la app en el navegador: `http://localhost:8000`

## Archivos clave
- `backend/api_server.py`: Endpoints REST
- `backend/chat_engine.py`: Lógica de chat
- `backend/pdf_processor.py`: Procesamiento de PDFs
- `backend/neural_network.py`: Red neuronal
- `frontend/js/`: Scripts principales
- `frontend/js/config.js`: Configuración
- `components/ui/`: Componentes reutilizables

## Notas
- Modifica `api_server.py` para cambiar el puerto o configuraciones del backend.
- Edita `frontend/js/config.js` para cambiar la URL del backend y parámetros de UI.
- Los modelos entrenados y configuraciones se almacenan en `backend/models/`.

---
¿Falta alguna convención, flujo o integración importante? Indica qué se debe aclarar o ampliar para mejorar la productividad del agente AI.