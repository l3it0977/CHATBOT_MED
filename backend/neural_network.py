import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras.preprocessing.text import Tokenizer
from tensorflow.keras.preprocessing.sequence import pad_sequences
from tensorflow.keras.models import Sequential, Model
from tensorflow.keras.layers import Dense, LSTM, Embedding, Dropout, Input, MultiHeadAttention, LayerNormalization
from sklearn.feature_extraction.text import TfidfVectorizer
import pickle
import json

class RobotechNeuralNetwork:
    def __init__(self, vocab_size=10000, embedding_dim=128, max_length=500):
        self.vocab_size = vocab_size
        self.embedding_dim = embedding_dim
        self.max_length = max_length
        self.tokenizer = None
        self.model = None
        self.tfidf_vectorizer = TfidfVectorizer(max_features=5000, stop_words='spanish')
        
    def build_transformer_model(self):
        """Construye un modelo transformer para análisis de texto médico"""
        # Input layer
        inputs = Input(shape=(self.max_length,))
        
        # Embedding layer
        embedding = Embedding(self.vocab_size, self.embedding_dim)(inputs)
        
        # Multi-head attention
        attention = MultiHeadAttention(
            num_heads=8, 
            key_dim=self.embedding_dim
        )(embedding, embedding)
        
        # Add & Norm
        attention = LayerNormalization()(attention + embedding)
        
        # Feed forward
        ff = Dense(512, activation='relu')(attention)
        ff = Dropout(0.1)(ff)
        ff = Dense(self.embedding_dim)(ff)
        
        # Add & Norm
        output = LayerNormalization()(ff + attention)
        
        # Global average pooling
        pooled = tf.keras.layers.GlobalAveragePooling1D()(output)
        
        # Classification layers
        dense1 = Dense(256, activation='relu')(pooled)
        dense1 = Dropout(0.3)(dense1)
        dense2 = Dense(128, activation='relu')(dense1)
        dense2 = Dropout(0.2)(dense2)
        
        # Output layers for different tasks
        intent_output = Dense(6, activation='softmax', name='intent')(dense2)
        confidence_output = Dense(1, activation='sigmoid', name='confidence')(dense2)
        
        self.model = Model(inputs=inputs, outputs=[intent_output, confidence_output])
        
        self.model.compile(
            optimizer='adam',
            loss={
                'intent': 'categorical_crossentropy',
                'confidence': 'binary_crossentropy'
            },
            metrics={
                'intent': 'accuracy',
                'confidence': 'mae'
            }
        )
        
        return self.model
    
    def build_lstm_model(self):
        """Construye un modelo LSTM para procesamiento secuencial"""
        model = Sequential([
            Embedding(self.vocab_size, self.embedding_dim, input_length=self.max_length),
            LSTM(256, return_sequences=True, dropout=0.2, recurrent_dropout=0.2),
            LSTM(128, dropout=0.2, recurrent_dropout=0.2),
            Dense(64, activation='relu'),
            Dropout(0.3),
            Dense(32, activation='relu'),
            Dense(1, activation='sigmoid')
        ])
        
        model.compile(
            optimizer='adam',
            loss='binary_crossentropy',
            metrics=['accuracy']
        )
        
        return model
    
    def prepare_tokenizer(self, texts):
        """Prepara el tokenizador con los textos de entrenamiento"""
        self.tokenizer = Tokenizer(num_words=self.vocab_size, oov_token="<OOV>")
        self.tokenizer.fit_on_texts(texts)
        
    def preprocess_text(self, texts):
        """Preprocesa textos para el modelo"""
        if self.tokenizer is None:
            raise ValueError("Tokenizer no ha sido entrenado. Usa prepare_tokenizer() primero.")
        
        sequences = self.tokenizer.texts_to_sequences(texts)
        return pad_sequences(sequences, maxlen=self.max_length, padding='post')
    
    def extract_medical_features(self, text):
        """Extrae características específicas de textos médicos"""
        medical_keywords = [
            'neurona', 'sinapsis', 'axón', 'dendrita', 'cerebro', 'corteza',
            'hipocampo', 'amígdala', 'tálamo', 'cerebelo', 'médula', 'nervio',
            'anatomía', 'fisiología', 'patología', 'diagnóstico', 'síntoma',
            'tratamiento', 'músculo', 'hueso', 'articulación', 'sistema'
        ]
        
        features = {
            'medical_keyword_count': sum(1 for keyword in medical_keywords if keyword in text.lower()),
            'text_length': len(text),
            'sentence_count': text.count('.') + text.count('!') + text.count('?'),
            'question_marks': text.count('?'),
            'has_medical_terms': any(keyword in text.lower() for keyword in medical_keywords)
        }
        
        return features
    
    def save_model(self, filepath):
        """Guarda el modelo y tokenizer"""
        try:
            if isinstance(self.model, (Sequential, Model)):
                self.model.save(f"{filepath}_model.h5")
            else:
                raise ValueError("El modelo no es una instancia válida de Sequential o Model")
            
            if self.tokenizer:
                with open(f"{filepath}_tokenizer.pickle", 'wb') as handle:
                    pickle.dump(self.tokenizer, handle, protocol=pickle.HIGHEST_PROTOCOL)
        except Exception as e:
            print(f"Error al guardar el modelo: {e}")
            return False
        
        # Guardar configuración
        config = {
            'vocab_size': self.vocab_size,
            'embedding_dim': self.embedding_dim,
            'max_length': self.max_length
        }
        
        with open(f"{filepath}_config.json", 'w') as f:
            json.dump(config, f)
    
    def load_model(self, filepath):
        """Carga el modelo y tokenizer"""
        try:
            self.model = keras.models.load_model(f"{filepath}_model.h5")
            
            with open(f"{filepath}_tokenizer.pickle", 'rb') as handle:
                self.tokenizer = pickle.load(handle)
            
            with open(f"{filepath}_config.json", 'r') as f:
                config = json.load(f)
                self.vocab_size = config['vocab_size']
                self.embedding_dim = config['embedding_dim']
                self.max_length = config['max_length']
            
            print("Modelo cargado exitosamente")
            return True
        except Exception as e:
            print(f"Error cargando modelo: {e}")
            return False

# Ejemplo de uso y entrenamiento
if __name__ == "__main__":
    # Datos de ejemplo para neuroanatomía
    sample_texts = [
        "¿Qué es una neurona y cuáles son sus partes principales?",
        "Explica la función del hipocampo en la memoria",
        "¿Cómo funciona la sinapsis neuronal?",
        "Describe la anatomía del cerebro humano",
        "¿Cuál es la diferencia entre axón y dendrita?",
        "Explica el sistema nervioso central",
        "¿Qué función tiene la corteza cerebral?",
        "Describe la estructura de la médula espinal"
    ]
    
    # Crear y entrenar el modelo
    nn = RobotechNeuralNetwork()
    
    # Preparar tokenizer
    nn.prepare_tokenizer(sample_texts)
    
    # Construir modelo transformer
    model = nn.build_transformer_model()
    
    print("Red neuronal ROBOTECH inicializada")
    print(f"Vocabulario: {nn.vocab_size}")
    print(f"Dimensión embedding: {nn.embedding_dim}")
    print(f"Longitud máxima: {nn.max_length}")
    print("\nArquitectura del modelo:")
    model.summary()
