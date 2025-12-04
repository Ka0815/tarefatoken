// ================= IMPORTAÇÕES ======================
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  FlatList,
  Alert,
  Platform
} from "react-native";

import axios from "axios";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";

const API = "http://10.31.33.16:3000/usuarios";

// CONFIGURAÇÕES DO EXPO NOTIFICATIONS
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  }),
});

export default function App() {
  const [expoToken, setExpoToken] = useState("");
  const [usuarioLogado, setUsuarioLogado] = useState(null);
  const [tela, setTela] = useState("login"); // login | cadastro | home

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");

  const [usuarios, setUsuarios] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [destino, setDestino] = useState(null);

  const notificationListener = useRef();
  const responseListener = useRef();

  // ================== USE EFFECT PARA TOKEN ====================
  useEffect(() => {
    registerPushToken().then((token) => {
      if (token) setExpoToken(token);
    });

    notificationListener.current =
      Notifications.addNotificationReceivedListener((notif) => {
        console.log("Notificação recebida:", notif);
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((resp) => {
        console.log("Usuário clicou na notificação:", resp);
      });

    return () => {
      Notifications.removeNotificationSubscription(notificationListener.current);
      Notifications.removeNotificationSubscription(responseListener.current);
    };
  }, []);

  // ================== GERAR TOKEN ====================
  async function registerPushToken() {
    try {
      if (!Device.isDevice) {
        alert("Use um celular físico para gerar o token!");
        return null;
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== "granted") {
        alert("Permissão negada!");
        return null;
      }

      const token = (await Notifications.getExpoPushTokenAsync()).data;
      console.log("TOKEN EXPO:", token);

      if (Platform.OS === "android") {
        Notifications.setNotificationChannelAsync("default", {
          name: "default",
          importance: Notifications.AndroidImportance.MAX,
        });
      }

      return token;
    } catch (err) {
      console.log("Erro ao gerar token:", err);
      return null;
    }
  }

  // ================== CADASTRAR ====================
  async function cadastrar() {
    if (!nome || !email || !senha || !expoToken) {
      alert("Preencha todos os campos, incluindo o token!");
      return;
    }

    try {
      await axios.post(API, {
        nome,
        email,
        senha,
        token: expoToken,
      });

      alert("Cadastrado com sucesso!");
      setTela("login");
    } catch (err) {
      alert("Erro ao cadastrar");
    }
  }

  // ================== LOGIN ====================
  async function logar() {
    try {
      const { data } = await axios.get(`${API}?email=${email}&senha=${senha}`);

      if (data.length === 0) {
        alert("Usuário ou senha incorretos");
        return;
      }

      setUsuarioLogado(data[0]);
      carregarUsuarios();
      setTela("home");
    } catch (err) {
      alert("Erro no login");
    }
  }

  // ================== CARREGAR USUARIOS ====================
  async function carregarUsuarios() {
    const { data } = await axios.get(API);
    setUsuarios(data.filter((u) => u.id !== usuarioLogado?.id));
  }

  // ================== ENVIAR NOTIFICAÇÃO ====================
  async function enviarNotificacao() {
    if (!mensagem.trim()) {
      alert("Digite uma mensagem");
      return;
    }

    try {
      await axios.post("https://exp.host/--/api/v2/push/send", {
        to: destino.token,
        sound: "default",
        title: "Nova Notificação",
        body: mensagem,
      });

      alert("Notificação enviada!");
      setMensagem("");
      setModalVisible(false);
    } catch (err) {
      alert("Erro ao enviar notificação");
    }
  }

  // ================== TELAS ====================

  // ---------- LOGIN ----------
  if (tela === "login") {
    return (
      <View style={styles.container}>
        <Text style={styles.titulo}>Login</Text>

        <TextInput placeholder="Email" style={styles.input}
          onChangeText={setEmail} />

        <TextInput placeholder="Senha" secureTextEntry style={styles.input}
          onChangeText={setSenha} />

        <TouchableOpacity style={styles.btn} onPress={logar}>
          <Text style={styles.btnTxt}>Entrar</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setTela("cadastro")}>
          <Text style={{ marginTop: 10 }}>Criar conta</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ---------- CADASTRO ----------
  if (tela === "cadastro") {
    return (
      <View style={styles.container}>
        <Text style={styles.titulo}>Cadastro</Text>

        <TextInput
          placeholder="Nome"
          style={styles.input}
          onChangeText={setNome}
        />

        <TextInput
          placeholder="Email"
          style={styles.input}
          onChangeText={setEmail}
        />

        <TextInput
          placeholder="Senha"
          secureTextEntry
          style={styles.input}
          onChangeText={setSenha}
        />

        {/* CAMPO PARA DIGITAR O TOKEN MANUALMENTE */}
        <TextInput
          placeholder="Token (Expo Push Token)"
          style={styles.input}
          onChangeText={setExpoToken}
          value={expoToken}
        />

        <TouchableOpacity style={styles.btn} onPress={cadastrar}>
          <Text style={styles.btnTxt}>Cadastrar</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setTela("login")}>
          <Text style={{ marginTop: 10 }}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ---------- HOME (LISTA DE USUÁRIOS) ----------
  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Usuários</Text>

      <FlatList
        data={usuarios}
        keyExtractor={(item) => item.id.toString()}
        onRefresh={carregarUsuarios}
        refreshing={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => {
              setDestino(item);
              setModalVisible(true);
            }}
          >
            <Text style={styles.cardNome}>{item.nome}</Text>
            <Text style={styles.cardEmail}>{item.email}</Text>
          </TouchableOpacity>
        )}
      />

      {/* Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalFundo}>
          <View style={styles.modalArea}>
            <Text style={styles.titulo}>Enviar Notificação</Text>

            <Text>Para: {destino?.nome}</Text>

            <TextInput
              placeholder="Digite a mensagem"
              style={styles.input}
              onChangeText={setMensagem}
              multiline
            />

            <TouchableOpacity style={styles.btn} onPress={enviarNotificacao}>
              <Text style={styles.btnTxt}>Enviar</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Text style={{ marginTop: 10 }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ====================== ESTILOS =========================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  titulo: {
    fontSize: 25,
    textAlign: "center",
    marginBottom: 20,
    fontWeight: "bold"
  },
  input: {
    borderWidth: 1,
    padding: 10,
    marginBottom: 10,
    borderRadius: 6,
  },
  btn: {
    backgroundColor: "#0066ff",
    padding: 12,
    borderRadius: 5,
  },
  btnTxt: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
  },
  card: {
    padding: 15,
    backgroundColor: "#eee",
    marginBottom: 10,
    borderRadius: 6,
  },
  cardNome: {
    fontSize: 18,
    fontWeight: "bold"
  },
  cardEmail: {
    color: "gray"
  },
  modalFundo: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalArea: {
    backgroundColor: "white",
    padding: 20,
    width: "85%",
    borderRadius: 10,
  },
});
