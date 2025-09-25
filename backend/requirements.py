# Instalar dependencias necesarias
import subprocess
import sys

def install_package(package):
    """Instala un paquete usando pip"""
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", package])
        print(f"✅ {package} instalado exitosamente")
    except subprocess.CalledProcessError:
        print(f"❌ Error instalando {package}")

# Lista de dependencias requeridas
required_packages = [
    "tensorflow>=2.13.0",
    "flask>=2.3.0",
    "flask-cors>=4.0.0",
    "numpy>=1.24.0",
    "scikit-learn>=1.3.0",
    "nltk>=3.8.0",
    "spacy>=3.6.0",
    "PyPDF2>=3.0.0",
    "PyMuPDF>=1.23.0",
    "werkzeug>=2.3.0"
]

print("🔧 Instalando dependencias para ROBOTECH Backend...")
print("=" * 50)

for package in required_packages:
    install_package(package)

print("\n🎯 Descargando modelos de NLTK...")
import nltk
try:
    nltk.download('punkt')
    nltk.download('stopwords')
    print("✅ Modelos de NLTK descargados")
except:
    print("❌ Error descargando modelos de NLTK")

print("\n🌐 Para instalar el modelo de spaCy en español, ejecuta:")
print("python -m spacy download es_core_news_sm")

print("\n🚀 ¡Instalación completada!")
print("Ahora puedes ejecutar: python api_server.py")
