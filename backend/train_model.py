import numpy as np
from neural_network import RobotechNeuralNetwork
from sklearn.model_selection import train_test_split
import json
import keras
from keras.models import Sequential, Model

def create_training_data():
    """Crea datos de entrenamiento para el modelo"""
    
    # Datos de entrenamiento para neuroanatomía y anatomía
    training_texts = [
        # Preguntas sobre neuronas
        "¿Qué es una neurona y cuáles son sus partes?",
        "Explica la estructura de una neurona",
        "¿Cómo funciona la transmisión sináptica?",
        "¿Qué son las dendritas y cuál es su función?",
        "Describe el axón y su papel en la neurona",
        
        # Preguntas sobre el cerebro
        "¿Cuáles son las partes principales del cerebro?",
        "Explica la función de la corteza cerebral",
        "¿Qué hace el hipocampo?",
        "Describe el cerebelo y sus funciones",
        "¿Cómo está organizado el tronco encefálico?",
        
        # Sistema nervioso
        "¿Qué es el sistema nervioso central?",
        "Explica el sistema nervioso periférico",
        "¿Cómo funciona la médula espinal?",
        "Describe los nervios craneales",
        "¿Qué son los reflejos neurológicos?",
        
        # Anatomía general
        "¿Cuáles son los sistemas del cuerpo humano?",
        "Explica el sistema muscular",
        "Describe el sistema esquelético",
        "¿Cómo funciona el sistema cardiovascular?",
        "¿Qué órganos forman el sistema digestivo?",
        
        # Fisiología
        "¿Cómo se contrae un músculo?",
        "Explica el proceso de la respiración",
        "¿Cómo funciona el corazón?",
        "Describe la digestión de los alimentos",
        "¿Qué es la homeostasis?",
        
        # Patología básica
        "¿Qué causa las enfermedades neurológicas?",
        "Explica qué es la inflamación",
        "¿Cómo se forman las lesiones?",
        "¿Qué son los trastornos degenerativos?",
        "Describe los tipos de dolor"
    ]
    
    # Etiquetas de intención (simplificadas para el ejemplo)
    intent_labels = [
        'neuroanatomy', 'neuroanatomy', 'neuroanatomy', 'neuroanatomy', 'neuroanatomy',
        'brain_anatomy', 'brain_anatomy', 'brain_anatomy', 'brain_anatomy', 'brain_anatomy',
        'nervous_system', 'nervous_system', 'nervous_system', 'nervous_system', 'nervous_system',
        'general_anatomy', 'general_anatomy', 'general_anatomy', 'general_anatomy', 'general_anatomy',
        'physiology', 'physiology', 'physiology', 'physiology', 'physiology',
        'pathology', 'pathology', 'pathology', 'pathology', 'pathology'
    ]
    
    # Convertir etiquetas a números
    unique_labels = list(set(intent_labels))
    label_to_num = {label: i for i, label in enumerate(unique_labels)}
    numeric_labels = [label_to_num[label] for label in intent_labels]
    
    # Crear etiquetas one-hot
    num_classes = len(unique_labels)
    one_hot_labels = np.zeros((len(numeric_labels), num_classes))
    for i, label in enumerate(numeric_labels):
        one_hot_labels[i, label] = 1
    
    # Generar etiquetas de confianza (simuladas)
    confidence_labels = np.random.uniform(0.7, 1.0, len(training_texts))
    
    return training_texts, one_hot_labels, confidence_labels, unique_labels

def train_robotech_model():
    """Entrena el modelo ROBOTECH"""
    print("🧠 Iniciando entrenamiento del modelo ROBOTECH...")
    
    # Crear datos de entrenamiento
    texts, intent_labels, confidence_labels, label_names = create_training_data()
    
    print(f"📊 Datos de entrenamiento: {len(texts)} ejemplos")
    print(f"🏷️  Categorías: {len(label_names)}")
    
    # Inicializar red neuronal
    nn = RobotechNeuralNetwork(vocab_size=5000, embedding_dim=128, max_length=100)
    
    # Preparar tokenizer
    nn.prepare_tokenizer(texts)
    
    # Preprocesar textos
    X = nn.preprocess_text(texts)
    
    # Dividir datos
    X_train, X_test, y_intent_train, y_intent_test, y_conf_train, y_conf_test = train_test_split(
        X, intent_labels, confidence_labels, test_size=0.2, random_state=42
    )
    
    print(f"🔄 Datos de entrenamiento: {len(X_train)}")
    print(f"🔍 Datos de prueba: {len(X_test)}")
    
    # Construir modelo
    model = nn.build_transformer_model()
    
    print("🏗️  Arquitectura del modelo:")
    model.summary()
    
    # Entrenar modelo
    print("\n🚀 Iniciando entrenamiento...")
    
    history = model.fit(
        X_train,
        {'intent': y_intent_train, 'confidence': y_conf_train},
        validation_data=(X_test, {'intent': y_intent_test, 'confidence': y_conf_test}),
        epochs=50,
        batch_size=16,
        verbose='auto'
    )
    
    # Evaluar modelo
    print("\n📈 Evaluando modelo...")
    test_loss, test_intent_loss, test_conf_loss, test_intent_acc, test_conf_mae = model.evaluate(
        X_test, 
        {'intent': y_intent_test, 'confidence': y_conf_test},
        verbose='auto'
    )
    
    print(f"✅ Precisión en intenciones: {test_intent_acc:.4f}")
    print(f"✅ Error en confianza: {test_conf_mae:.4f}")
    
    # Guardar modelo
    import os
    os.makedirs('models', exist_ok=True)
    
    nn.save_model('models/robotech')
    
    # Guardar metadatos
    metadata = {
        'label_names': label_names,
        'vocab_size': nn.vocab_size,
        'embedding_dim': nn.embedding_dim,
        'max_length': nn.max_length,
        'training_samples': len(texts),
        'test_accuracy': float(test_intent_acc),
        'test_mae': float(test_conf_mae)
    }
    
    with open('models/robotech_metadata.json', 'w') as f:
        json.dump(metadata, f, indent=2)
    
    print(f"\n💾 Modelo guardado en: models/robotech")
    print(f"📋 Metadatos guardados en: models/robotech_metadata.json")
    
    return nn, history

def test_trained_model():
    """Prueba el modelo entrenado"""
    print("\n🧪 Probando modelo entrenado...")
    
    # Cargar modelo
    nn = RobotechNeuralNetwork()
    success = nn.load_model('models/robotech')
    
    if not success:
        print("❌ No se pudo cargar el modelo")
        return
    
    # Cargar metadatos
    try:
        with open('models/robotech_metadata.json', 'r') as f:
            metadata = json.load(f)
        label_names = metadata['label_names']
    except:
        print("⚠️  No se pudieron cargar los metadatos")
        label_names = ['unknown']
    
    # Preguntas de prueba
    test_questions = [
        "¿Qué es una neurona?",
        "Explica el cerebro humano",
        "¿Cómo funciona el corazón?",
        "Describe el sistema nervioso"
    ]
    
    print("\n🔍 Resultados de prueba:")
    print("=" * 50)
    
    for question in test_questions:
        # Preprocesar pregunta
        X_test = nn.preprocess_text([question])
        
        # Hacer predicción
        if nn.model is not None and isinstance(nn.model, (keras.Model, keras.Sequential)):
            try:
                predictions = nn.model.predict(X_test, verbose='auto')
                intent_pred = predictions[0]
                confidence_pred = predictions[1]
            except Exception as e:
                print(f"❌ Error al hacer predicciones: {e}")
                return
        else:
            print("❌ Error: El modelo no está inicializado")
            return
        
        # Obtener la clase predicha
        predicted_class = np.argmax(intent_pred[0])
        predicted_label = label_names[predicted_class] if predicted_class < len(label_names) else 'unknown'
        intent_confidence = np.max(intent_pred[0])
        model_confidence = confidence_pred[0][0]
        
        print(f"Pregunta: {question}")
        print(f"Intención: {predicted_label} (confianza: {intent_confidence:.3f})")
        print(f"Confianza del modelo: {model_confidence:.3f}")
        print("-" * 30)

if __name__ == "__main__":
    # Entrenar modelo
    model, history = train_robotech_model()
    
    # Probar modelo
    test_trained_model()
    
    print("\n🎉 ¡Entrenamiento completado!")
    print("Ahora puedes ejecutar el servidor API con: python api_server.py")
