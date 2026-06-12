import { StyleSheet, Text, TouchableOpacity, View, TextInput, Alert } from "react-native";
import { useNavigation } from '@react-navigation/native';
import RNPickerSelect from 'react-native-picker-select';
import { useEffect, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import api from "../../api/api";

type CategoriaApi = {
    id_categoria: number;
    nome_categoria: string;
};

export default function Cad_Prod() {

    const navigation = useNavigation();

    const [nome, setNome] = useState("");
    const [preco, setPreco] = useState("");
    const [categoria, setCategoria] = useState<number | null>(null);
    const [imagem, setImagem] = useState<ImagePicker.ImagePickerAsset | null>(null);

    const [categorias, setCategorias] = useState<CategoriaApi[]>([]);
    const [carregando, setCarregando] = useState(false);

    useEffect(() => {
        async function buscarCategorias() {
            try {
                const response = await api.get("/categorias");

                console.log("CATEGORIAS:", response.data);

                const categoriasApi =
                    response.data.categorias ||
                    response.data.resultado ||
                    response.data.data ||
                    response.data;

                if (Array.isArray(categoriasApi)) {
                    setCategorias(categoriasApi);
                }

            } catch (error) {
                console.error(error);
                Alert.alert("Erro", "Não foi possível carregar as categorias.");
            }
        }

        buscarCategorias();
    }, []);

    async function escolherImagem() {
        const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permissao.granted) {
            Alert.alert("Permissão necessária", "Permita o acesso à galeria para escolher uma imagem.");
            return;
        }

        const resultado = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsEditing: true,
            quality: 1,
        });

        if (!resultado.canceled) {
            setImagem(resultado.assets[0]);
        }
    }

    async function cadastrarProduto() {
        if (nome.trim() === "") {
            Alert.alert("Atenção", "Digite o nome do produto.");
            return;
        }

        if (preco.trim() === "") {
            Alert.alert("Atenção", "Digite o preço do produto.");
            return;
        }

        if (categoria === null) {
            Alert.alert("Atenção", "Selecione uma categoria.");
            return;
        }

        const valorProduto = Number(preco.replace(",", "."));

        if (isNaN(valorProduto)) {
            Alert.alert("Atenção", "Digite um preço válido.");
            return;
        }

        if (imagem === null) {
            Alert.alert("Atenção", "Selecione uma imagem para o produto.");
            return;
        }

        try {
            setCarregando(true);

            const produtoParaCadastrar = {
                nome_produto: nome.trim(),
                valor_produto: valorProduto,
                fk_id_categoria: Number(categoria),
            };

            console.log("ENVIANDO PRODUTO:", produtoParaCadastrar);

            const formData = new FormData();

            formData.append("nome_produto", nome.trim());
            formData.append("valor_produto", String(valorProduto));
            formData.append("fk_id_categoria", String(categoria));

            const nomeArquivo = imagem.uri.split("/").pop() || "produto.jpg";

            formData.append("image", {
                uri: imagem.uri,
                name: nomeArquivo,
                type: imagem.mimeType || "image/jpeg",
            } as any);

            console.log("ENVIANDO PRODUTO COM IMAGEM:", {
                nome_produto: nome.trim(),
                valor_produto: valorProduto,
                fk_id_categoria: categoria,
                imagem: nomeArquivo,
            });

            await api.post("/produtos", formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });

            Alert.alert("Sucesso", "Produto cadastrado com sucesso!");

            setNome("");
            setPreco("");
            setCategoria(null);

            navigation.goBack();

        } catch (error: any) {
            console.log("ERRO STATUS:", error.response?.status);
            console.log("ERRO DATA:", error.response?.data);
            console.log("ERRO COMPLETO:", JSON.stringify(error.response?.data, null, 2));

            Alert.alert(
                "Erro",
                JSON.stringify(error.response?.data)
            );
        } finally {
            setCarregando(false);
        }

    }

    return (
        <View style={styles.container}>

            <Text style={styles.titulo}>Cadastre um Produto</Text>

            <View style={styles.campoNome}>
                <Text style={styles.label}>Nome do produto:</Text>

                <TextInput
                    placeholder="Digite o nome do produto"
                    style={styles.input}
                    value={nome}
                    onChangeText={setNome}
                />
            </View>

            <View style={styles.containerInfos}>

                <View style={styles.campoPreco}>
                    <Text style={styles.label}>Preço:</Text>

                    <TextInput
                        placeholder="0.00"
                        style={styles.inputPreco}
                        value={preco}
                        onChangeText={setPreco}
                        keyboardType="decimal-pad"
                    />
                </View>

                <View style={styles.campoCategoria}>
                    <Text style={styles.label}>Categoria:</Text>

                    <RNPickerSelect
                        value={categoria}
                        onValueChange={(value) => setCategoria(value)}
                        items={categorias.map((cat) => ({
                            label: cat.nome_categoria,
                            value: cat.id_categoria,
                        }))}
                        placeholder={{ label: 'Selecione uma categoria', value: null }}
                        style={{
                            inputIOS: styles.inputPicker,
                            inputAndroid: styles.inputPicker,
                            placeholder: {
                                color: "#777"
                            }
                        }}
                    />
                </View>

            </View>

            <TouchableOpacity style={styles.botaoImagem} onPress={escolherImagem}>
                <Text style={styles.textBotao}>
                    {imagem ? "Imagem selecionada" : "Selecionar imagem"}
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.botao}
                onPress={cadastrarProduto}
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

    containerInfos: {
        width: '90%',
        flexDirection: 'row',
        alignSelf: 'center',
        gap: 12,
        marginBottom: 20,
    },

    campoNome: {
        width: '90%',
        alignSelf: 'center',
        marginBottom: 10,
    },

    campoPreco: {
        width: '32%',
    },

    campoCategoria: {
        flex: 1,
    },

    label: {
        color: "#fff",
        fontWeight: "bold",
        marginBottom: 6,
    },

    inputPreco: {
        backgroundColor: '#fff',
        borderRadius: 10,
        paddingHorizontal: 15,
        height: 50,
        width: '100%',
    },

    inputPicker: {
        backgroundColor: '#fff',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 0,
        height: 50,
        width: '100%',
        color: "#000",
        fontSize: 14,
        lineHeight: 20,
        textAlignVertical: "center",
    },

    input: {
        backgroundColor: '#fff',
        borderRadius: 10,
        paddingHorizontal: 15,
        height: 45,
        marginBottom: 5,
        width: '100%',
        alignSelf: 'center'
    },

    botaoImagem: {
        backgroundColor: '#96a4a4',
        height: 45,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        width: '90%',
        alignSelf: 'center',
        marginBottom: 12,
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