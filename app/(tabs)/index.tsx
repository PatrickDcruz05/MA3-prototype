// app/(tabs)/index.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  Button,
  TextInput,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import * as Speech from 'expo-speech';
import * as ImagePicker from 'expo-image-picker';
import { GoogleGenerativeAI } from '@google/generative-ai';

// 🔑 Replace with your Gemini API Key
const API_KEY = 'API key';
const genAI = new GoogleGenerativeAI(API_KEY);

// Define types
type Message = {
  type: 'user' | 'ai';
  text: string;
  image?: string | null;
};

export default function TabIndex() {
  const [language, setLanguage] = useState<string>('en');
  const [screen, setScreen] = useState<'welcome' | 'home' | 'chat'>('welcome');
  const [input, setInput] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isAsking, setIsAsking] = useState<boolean>(false);
  const [image, setImage] = useState<string | null>(null);

  const languages = {
    en: 'English',
    hi: 'हिंदी',
    ta: 'தமிழ்',
    te: 'తెలుగు',
    bn: 'বাংলা',
    kn: 'ಕನ್ನಡ',
    mr: 'मराठी',
  } as const;

  type LanguageKey = keyof typeof languages;

  const prompts: { [key in LanguageKey]: string } = {
    en: 'Answer as a friendly Indian farming assistant. Keep it simple and helpful.',
    hi: 'एक दोस्ताना भारतीय किसान सहायक की तरह उत्तर दें। सरल और मददगार बनें।',
    ta: 'ஒரு நட்பு இந்திய விவசாயி உதவியாளராக பதிலளிக்கவுम். எளிமையாகவும் உதவியாகவும் இருங்கள்.',
    te: 'సరళంగా మరియు సహాయకంగా ఉండండి.',
    bn: 'সরল এবং সহায়ক হোন।',
    kn: 'ಸರಳವಾಗಿ ಮತ್ತು ಸಹಾಯಕವಾಗಿರಿ.',
    mr: 'सोपे आणि मदतनीस रहा.',
  };

  // Speak response
  const speak = (text: string) => {
    Speech.speak(text, { language });
  };

  // Listen to voice
  const listen = async () => {
    setIsListening(true);
    try {
      await Speech.stop();
      const result = await Speech.speechAsync({
        language: language === 'en' ? 'en-IN' : language,
      });
      if (result?.text) {
        setInput(result.text);
      }
    } catch (error) {
      Alert.alert('Error', 'Speech recognition failed');
    } finally {
      setIsListening(false);
    }
  };

  // Pick image
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  // Ask AI (Gemini)
  const askAI = async () => {
    if (!input.trim() && !image) return;

    const userMsg: Message = { type: 'user', text: input, image };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setImage(null);
    setIsAsking(true);

    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.0-pro' });
      const langKey = language as LanguageKey;
      const context = prompts[langKey] || prompts.en;
      const fullPrompt = `${context}\nUser: ${input}\nIf image was sent, analyze it.`;

      const result = await model.generateContent(fullPrompt);
      const response = await result.response;
      const text = response.text() || 'I could not understand. Please try again.';

      setMessages((prev) => [...prev, { type: 'ai', text }]);
      speak(text);
    } catch (error: any) {
      console.error(error);
      setMessages((prev) => [
        ...prev,
        { type: 'ai', text: 'Sorry, I could not connect to AI. Check internet.' },
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  // Welcome Screen
  if (screen === 'welcome') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>🌾 KrishiSahayak</Text>
        <Text style={styles.subtitle}>Select Your Language</Text>
        {Object.keys(languages).map((lang) => (
          <TouchableOpacity
            key={lang}
            style={styles.langButton}
            onPress={() => {
              setLanguage(lang);
              setScreen('home');
            }}
          >
            <Text style={styles.langText}>{languages[lang as LanguageKey]}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }

  // Chat Screen
  if (screen === 'chat') {
    return (
      <View style={styles.container}>
        <Text style={styles.header}>KrishiSahayak 🤖</Text>

        <ScrollView style={styles.chatContainer}>
          {messages.map((msg, i) => (
            <View
              key={i}
              style={[
                styles.message,
                msg.type === 'user' ? styles.userMsg : styles.aiMsg,
              ]}
            >
              <Text style={styles.messageText}>{msg.text}</Text>
              {msg.image && <Image source={{ uri: msg.image }} style={styles.image} />}
            </View>
          ))}
          {isAsking && (
            <View style={[styles.message, styles.aiMsg]}>
              <ActivityIndicator color="#000" />
              <Text style={styles.messageText}>Thinking...</Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask anything..."
          />
          <Button title="🎤" onPress={listen} disabled={isListening} />
          <Button title="🖼️" onPress={pickImage} />
          <Button title="Send" onPress={askAI} />
        </View>

        <Button title="Back to Home" onPress={() => setScreen('home')} />
      </View>
    );
  }

  // Home Screen
  return (
    <View style={styles.container}>
      <Text style={styles.title}>KrishiSahayak</Text>
      <Text style={styles.subtitle}>Your Farming Assistant</Text>

      <TouchableOpacity
        style={styles.bigButton}
        onPress={() => setScreen('chat')}
      >
        <Text style={styles.bigButtonText}>💬 Ask a Question</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.bigButton}
        onPress={() => Alert.alert('Info Hub', 'Crop calendar, subsidies, irrigation tips coming soon!')}
      >
        <Text style={styles.bigButtonText}>📚 Info Hub</Text>
      </TouchableOpacity>
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f8fde7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: '#555',
    marginBottom: 30,
    textAlign: 'center',
  },
  langButton: {
    backgroundColor: '#4caf50',
    padding: 15,
    margin: 10,
    borderRadius: 10,
    width: '80%',
    alignItems: 'center',
  },
  langText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2e7d32',
    textAlign: 'center',
    marginVertical: 10,
  },
  chatContainer: {
    flex: 1,
    width: '100%',
    padding: 10,
  },
  message: {
    padding: 10,
    borderRadius: 10,
    marginVertical: 5,
    maxWidth: '80%',
  },
  userMsg: {
    backgroundColor: '#dce7ff',
    alignSelf: 'flex-end',
  },
  aiMsg: {
    backgroundColor: '#e8f5e8',
    alignSelf: 'flex-start',
  },
  messageText: {
    fontSize: 16,
  },
  image: {
    width: 200,
    height: 150,
    marginTop: 5,
    borderRadius: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    marginVertical: 10,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 20,
    paddingHorizontal: 10,
    marginRight: 5,
    backgroundColor: 'white',
  },
  bigButton: {
    backgroundColor: '#4caf50',
    padding: 20,
    margin: 20,
    borderRadius: 15,
    width: '80%',
    alignItems: 'center',
  },
  bigButtonText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
});