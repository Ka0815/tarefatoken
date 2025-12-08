import { useState, useEffect, useRef } from "react";
import { View, Text, TextInput, Button, Alert, Platform } from "react-native";
import axios from "axios";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";

// CONFIG DO NOTIFICATION HANDLER
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// SEU IP AQUI 👇
const API = "http://192.168.56.1:3000";

export default function Cadastro() {
  const [expoPushToken, setExpoPushToken] = useState("");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");

  useEffect(() => {
    registerForPushNotificationsAsync().then((token) => {
      console.log("TOKEN EXPO ==> ", token);
      setExpoPushToken(token);
    });
  }, []);

  async function cadastrar() {
    if (!nome || !email || !senha) {
      Alert.alert("Preencha todos os campos!");
      return;
    }

    try {
      const response = await axios.post(`${API}/usuarios`, {
        nome,
        email,
        senha,
        token: expoPushToken
      });

      Alert.alert("Usuário cadastrado com sucesso!");
      console.log("SALVO NO JSON SERVER:", response.data);

    } catch (error) {
      console.log(error);
      Alert.alert("Erro ao cadastrar usuário");
    }
  }

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Nome:</Text>
      <TextInput 
        style={{ borderWidth: 1, marginBottom: 10, padding: 5 }}
        value={nome}
        onChangeText={setNome}
      />

      <Text>Email:</Text>
      <TextInput 
        style={{ borderWidth: 1, marginBottom: 10, padding: 5 }}
        value={email}
        onChangeText={setEmail}
      />

      <Text>Senha:</Text>
      <TextInput 
        secureTextEntry
        style={{ borderWidth: 1, marginBottom: 10, padding: 5 }}
        value={senha}
        onChangeText={setSenha}
      />

      {/* TOKEN NA TELA */}
      <Text style={{ marginTop: 20, fontWeight: "bold" }}>
        TOKEN DO EXPO:
      </Text>
      <Text style={{ marginBottom: 20 }}>{expoPushToken}</Text>

      <Button title="Cadastrar Usuário" onPress={cadastrar} />
    </View>
  );
}

// FUNÇÃO: Pedir permissão e pegar o token
async function registerForPushNotificationsAsync() {
  let token;

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      alert("Permissão negada!");
      return;
    }

    token = (await Notifications.getExpoPushTokenAsync()).data;
    console.log("TOKEN EXPO OBTIDO: ", token);

  } else {
    alert("Você precisa testar em um dispositivo físico!");
  }

  // ANDROID CHANNEL
  if (Platform.OS === "android") {
    Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C",
    });
  }

  return token;
}
