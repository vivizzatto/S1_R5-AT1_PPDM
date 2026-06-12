import { StyleSheet, Text, TouchableOpacity, View, TextInput, Alert } from "react-native";
import { useNavigation } from '@react-navigation/native';
import { useState } from "react";
import api from "../../api/api";

export default function Cad_Cat() {

    const navigation = useNavigation();

    const [nomeCategoria, setNomeCategoria] = useState("");
    const [carregando, setCarregando] = useState(false);

    async function cadastrarCategoria() {
        if (nomeCategoria.trim() === "") {
            Alert.alert("Atenção", "Digite o nome da categoria.");
            return;
        }

        try {
            setCarregando(true);

            const categoriaParaCadastrar = {
                nome_categoria: nomeCategoria.trim(),
            };

            console.log("ENVIANDO CATEGORIA:", categoriaParaCadastrar);

            await api.post("/categorias", categoriaParaCadastrar);

            Alert.alert("Sucesso", "Categoria cadastrada com sucesso!");

            setNomeCategoria("");
            navigation.goBack();

        } catch (error: any) {
            console.log("ERRO STATUS:", error.response?.status);
            console.log("ERRO DATA:", error.response?.data);

            Alert.alert(
                "Erro",
                error.response?.data?.message || "Não foi possível cadastrar a categoria."
            );
        } finally {
            setCarregando(false);
        }
    }

    return (
        <View style={styles.container}>

            <Text style={styles.titulo}>
                Inclua a nova categoria:
            </Text>

            <TextInput
                placeholder="Digite o nome da categoria"
                style={styles.input}
                value={nomeCategoria}
                onChangeText={setNomeCategoria}
            />

            <TouchableOpacity
                style={styles.botao}
                onPress={cadastrarCategoria}
                disabled={carregando}
            >
                <Text style={styles.textBotao}>
                    {carregando ? "Adicionando..." : "Adicionar"}
                </Text>
            </TouchableOpacity>

        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#315957',
        justifyContent: 'center'
    },

    titulo: {
        fontSize: 20,
        color: '#fff',
        marginBottom: 15,
        textAlign: 'center'
    },

    input: {
        backgroundColor: '#fff',
        borderRadius: 10,
        paddingHorizontal: 15,
        height: 45,
        marginBottom: 20,
        width: '90%',
        alignSelf: 'center'
    },

    botao: {
        backgroundColor: '#349794',
        height: 45,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        width: '90%',
        alignSelf: 'center'
    },

    textBotao: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold'
    },
});