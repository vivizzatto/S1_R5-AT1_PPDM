import { StyleSheet, Text, TouchableOpacity, FlatList, View, TextInput, Alert, Modal } from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../../App";
import { useCallback, useState } from "react";
import RNPickerSelect from "react-native-picker-select";
import * as ImagePicker from "expo-image-picker";
import api from "../../api/api";

export type Produto = {
    id: number;
    nomeProduto: string;
    valor: number;
    categoria: string;
    idCategoria: number | null;
    vinculoImagem: string | null;
};

type ProdutoApi = {
    id_produto: number;
    nome_produto: string;
    valor_produto: number | string;
    nome_categoria: string;
    fk_id_categoria?: number;
    id_categoria?: number;
    vinculo_imagem?: string;
};

type CategoriaApi = {
    id_categoria: number;
    nome_categoria: string;
};

type ImagemApi = {
    id_imagem: number;
    vinculo_imagem: string;
};

type NavigationProps = NativeStackNavigationProp<RootStackParamList>;

export default function Produtos() {

    const navigation = useNavigation<NavigationProps>();

    const [produtos, setProdutos] = useState<Produto[]>([]);
    const [categorias, setCategorias] = useState<CategoriaApi[]>([]);

    const [busca, setBusca] = useState("");
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    const [modalEditarVisivel, setModalEditarVisivel] = useState(false);
    const [produtoEditando, setProdutoEditando] = useState<Produto | null>(null);

    const [nomeEditando, setNomeEditando] = useState("");
    const [precoEditando, setPrecoEditando] = useState("");
    const [categoriaEditando, setCategoriaEditando] = useState<number | null>(null);
    const [novaImagem, setNovaImagem] = useState<ImagePicker.ImagePickerAsset | null>(null);

    const [salvando, setSalvando] = useState(false);

    async function buscarProdutos() {
        try {
            setCarregando(true);
            setErro("");

            const response = await api.get("/produtos");

            console.log("PRODUTOS DA API:", response.data);

            const produtosApi: ProdutoApi[] =
                response.data.produtos ||
                response.data.resultado ||
                response.data.data ||
                response.data;

            if (!Array.isArray(produtosApi)) {
                console.log("Produtos não vieram como array:", produtosApi);
                setProdutos([]);
                return;
            }

            const produtosFormatados: Produto[] = produtosApi.map((produto) => {
                return {
                    id: produto.id_produto,
                    nomeProduto: produto.nome_produto,
                    valor: Number(produto.valor_produto),
                    categoria: produto.nome_categoria,
                    idCategoria: produto.fk_id_categoria || produto.id_categoria || null,
                    vinculoImagem: produto.vinculo_imagem && produto.vinculo_imagem !== ""
                        ? produto.vinculo_imagem
                        : null,
                };
            });

            setProdutos(produtosFormatados);

        } catch (error) {
            console.error(error);
            setErro("Erro ao buscar produtos.");
        } finally {
            setCarregando(false);
        }
    }

    async function buscarCategorias() {
        try {
            const response = await api.get("/categorias");

            console.log("CATEGORIAS DA API:", response.data);

            const categoriasApi: CategoriaApi[] =
                response.data.categorias ||
                response.data.resultado ||
                response.data.data ||
                response.data;

            if (Array.isArray(categoriasApi)) {
                setCategorias(categoriasApi);
            }

        } catch (error) {
            console.error(error);
        }
    }

    useFocusEffect(
        useCallback(() => {
            buscarProdutos();
            buscarCategorias();
        }, [])
    );

    async function buscarIdImagemPorVinculo(vinculoImagem: string) {
        const response = await api.get("/imagens");

        console.log("IMAGENS DA API:", response.data);

        const imagensApi: ImagemApi[] =
            response.data.imagens ||
            response.data.resultado ||
            response.data.data ||
            response.data;

        if (!Array.isArray(imagensApi)) {
            console.log("Imagens não vieram como array:", imagensApi);
            return null;
        }

        const imagemEncontrada = imagensApi.find(
            (imagem) => imagem.vinculo_imagem === vinculoImagem
        );

        if (!imagemEncontrada) {
            console.log("Imagem não encontrada para o vínculo:", vinculoImagem);
            return null;
        }

        return imagemEncontrada.id_imagem;
    }

    function abrirModalEditar(produto: Produto) {
        setProdutoEditando(produto);
        setNomeEditando(produto.nomeProduto);
        setPrecoEditando(String(produto.valor).replace(".", ","));
        setCategoriaEditando(produto.idCategoria);
        setNovaImagem(null);
        setModalEditarVisivel(true);
    }

    function fecharModalEditar() {
        setModalEditarVisivel(false);
        setProdutoEditando(null);
        setNomeEditando("");
        setPrecoEditando("");
        setCategoriaEditando(null);
        setNovaImagem(null);
    }

    async function escolherNovaImagem() {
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
            setNovaImagem(resultado.assets[0]);
        }
    }

    async function editarProduto() {
        if (produtoEditando === null) {
            return;
        }

        if (nomeEditando.trim() === "") {
            Alert.alert("Atenção", "Digite o nome do produto.");
            return;
        }

        if (precoEditando.trim() === "") {
            Alert.alert("Atenção", "Digite o preço do produto.");
            return;
        }

        if (categoriaEditando === null) {
            Alert.alert("Atenção", "Selecione uma categoria.");
            return;
        }

        const valorProduto = Number(precoEditando.replace(",", "."));

        if (isNaN(valorProduto)) {
            Alert.alert("Atenção", "Digite um preço válido.");
            return;
        }

        try {
            setSalvando(true);

            console.log("=================================");
            console.log("INICIANDO EDIÇÃO DO PRODUTO");
            console.log("PRODUTO EDITANDO:", produtoEditando);
            console.log("NOVA IMAGEM:", novaImagem);
            console.log("VÍNCULO IMAGEM:", produtoEditando.vinculoImagem);
            console.log("=================================");

            const produtoAtualizado = {
                nome_produto: nomeEditando.trim(),
                valor_produto: valorProduto,
                fk_id_categoria: categoriaEditando,
            };

            console.log("EDITANDO DADOS DO PRODUTO EM:");
            console.log(`/produtos/${produtoEditando.id}`);
            console.log("BODY PRODUTO:", produtoAtualizado);

            await api.patch(`/produtos/${produtoEditando.id}`, produtoAtualizado);

            console.log("DADOS DO PRODUTO EDITADOS COM SUCESSO");

            if (novaImagem !== null) {
                console.log("TEM NOVA IMAGEM PARA EDITAR");

                if (produtoEditando.vinculoImagem === null || produtoEditando.vinculoImagem === "") {
                    console.log("ERRO: vinculoImagem veio vazio");

                    Alert.alert(
                        "Atenção",
                        "Produto editado, mas não foi possível trocar a imagem porque a API não retornou o vínculo da imagem."
                    );

                    fecharModalEditar();
                    buscarProdutos();
                    return;
                }

                const formData = new FormData();

                const nomeArquivo = novaImagem.uri.split("/").pop() || "produto.jpg";

                formData.append("image", {
                    uri: novaImagem.uri,
                    name: nomeArquivo,
                    type: novaImagem.mimeType || "image/jpeg",
                } as any);

                console.log("EDITANDO IMAGEM EM:");
                console.log(`/imagens/${produtoEditando.vinculoImagem}`);
                console.log("NOME DO ARQUIVO:", nomeArquivo);
                console.log("TIPO DO ARQUIVO:", novaImagem.mimeType || "image/jpeg");
                console.log("URI DO ARQUIVO:", novaImagem.uri);

                const idImagem = await buscarIdImagemPorVinculo(produtoEditando.vinculoImagem);

                if (idImagem === null) {
                    Alert.alert(
                        "Atenção",
                        "Produto editado, mas não foi possível encontrar o ID da imagem para trocar."
                    );

                    fecharModalEditar();
                    buscarProdutos();
                    return;
                }

                console.log("ID NUMÉRICO DA IMAGEM:", idImagem);

                const responseImagem = await api.patch(
                    `/imagens/${idImagem}`,
                    formData
                );

                console.log("IMAGEM EDITADA COM SUCESSO:");
                console.log(responseImagem.data);
            } else {
                console.log("NÃO TEM NOVA IMAGEM, EDITOU SÓ OS DADOS");
            }

            Alert.alert("Sucesso", "Produto editado com sucesso!");

            fecharModalEditar();
            buscarProdutos();

        } catch (error: any) {
            console.log("========== ERRO AO EDITAR ==========");
            console.log("STATUS:", error.response?.status);
            console.log("DATA:", error.response?.data);
            console.log("URL:", error.config?.url);
            console.log("METHOD:", error.config?.method);
            console.log("====================================");

            Alert.alert(
                "Erro",
                error.response?.data?.message || error.response?.data || "Não foi possível editar o produto."
            );
        } finally {
            setSalvando(false);
        }
    }

    function confirmarExcluir(produto: Produto) {
        Alert.alert(
            "Excluir produto",
            `Tem certeza que deseja excluir "${produto.nomeProduto}"?`,
            [
                {
                    text: "Cancelar",
                    style: "cancel",
                },
                {
                    text: "Excluir",
                    style: "destructive",
                    onPress: () => excluirProduto(produto),
                },
            ]
        );
    }

    async function excluirProduto(produto: Produto) {
        try {
            console.log("=================================");
            console.log("EXCLUINDO PRODUTO");
            console.log("ID PRODUTO:", produto.id);
            console.log("VÍNCULO IMAGEM:", produto.vinculoImagem);
            console.log("=================================");

            await api.delete(`/produtos/${produto.id}`);

            console.log("PRODUTO EXCLUÍDO DO BANCO");

            if (produto.vinculoImagem !== null && produto.vinculoImagem !== "") {
                try {
                    console.log("TENTANDO EXCLUIR IMAGEM:");
                    console.log(`/imagens/${produto.vinculoImagem}`);

                    const idImagem = await buscarIdImagemPorVinculo(produto.vinculoImagem);

                    if (idImagem !== null) {
                        await api.delete(`/imagens/${idImagem}`);
                        console.log("IMAGEM EXCLUÍDA:", idImagem);
                    }

                    console.log("IMAGEM EXCLUÍDA:", produto.vinculoImagem);

                } catch (error: any) {
                    console.log("ERRO AO EXCLUIR IMAGEM:");
                    console.log("STATUS:", error.response?.status);
                    console.log("DATA:", error.response?.data);
                }
            }

            setProdutos((listaAtual) =>
                listaAtual.filter((item) => item.id !== produto.id)
            );

            Alert.alert("Sucesso", "Produto excluído com sucesso!");

        } catch (error: any) {
            console.log("========== ERRO AO EXCLUIR ==========");
            console.log("STATUS:", error.response?.status);
            console.log("DATA:", error.response?.data);
            console.log("URL:", error.config?.url);
            console.log("METHOD:", error.config?.method);
            console.log("====================================");

            Alert.alert(
                "Erro",
                error.response?.data?.message || error.response?.data || "Não foi possível excluir o produto."
            );
        }
    }

    const produtosFiltrados = produtos.filter(produto =>
        produto.nomeProduto.toLocaleLowerCase().startsWith(busca.toLocaleLowerCase())
    );

    if (carregando) {
        return (
            <View style={styles.container}>
                <Text style={{ color: "#fff", textAlign: "center", marginTop: 30 }}>
                    Carregando produtos...
                </Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>

            <View style={styles.topo}>

                <TextInput
                    placeholder="Digite para pesquisar"
                    style={styles.textBusca}
                    value={busca}
                    onChangeText={setBusca}
                />

                <TouchableOpacity
                    onPress={() => navigation.navigate('Cad_Prod')}
                    style={styles.botaoAdd}
                >
                    <Text style={styles.textBotoes}>+ Produto</Text>
                </TouchableOpacity>

            </View>

            {erro !== "" && (
                <Text style={styles.erro}>{erro}</Text>
            )}

            <FlatList
                data={produtosFiltrados}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                    <View style={styles.card}>

                        <Text style={styles.nomeProduto}>{item.nomeProduto}</Text>

                        <View style={styles.infoContainer}>
                            <Text style={styles.textInfo}>Preço: </Text>
                            <Text style={styles.preco}>
                                R${item.valor.toFixed(2).replace('.', ',')}
                            </Text>

                            <Text style={styles.textInfo}>{'  '}Categoria: </Text>
                            <Text style={styles.categoria}>
                                {item.categoria || 'Sem categoria'}
                            </Text>
                        </View>

                        <View style={styles.botoesCard}>
                            <TouchableOpacity
                                style={styles.buttonExcluir}
                                onPress={() => confirmarExcluir(item)}
                            >
                                <Text style={styles.textBotoes}>Excluir</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.buttonEditar}
                                onPress={() => abrirModalEditar(item)}
                            >
                                <Text style={styles.textBotoes}>Editar</Text>
                            </TouchableOpacity>
                        </View>

                    </View>
                )}
            />

            <Modal
                visible={modalEditarVisivel}
                transparent={true}
                animationType="fade"
                onRequestClose={fecharModalEditar}
            >
                <View style={styles.modalFundo}>
                    <View style={styles.modalCard}>

                        <Text style={styles.modalTitulo}>
                            Editar produto
                        </Text>

                        <TextInput
                            placeholder="Nome do produto"
                            style={styles.modalInput}
                            value={nomeEditando}
                            onChangeText={setNomeEditando}
                        />

                        <TextInput
                            placeholder="Preço"
                            style={styles.modalInput}
                            value={precoEditando}
                            onChangeText={setPrecoEditando}
                            keyboardType="decimal-pad"
                        />

                        <RNPickerSelect
                            value={categoriaEditando}
                            onValueChange={(value) => setCategoriaEditando(value)}
                            items={categorias.map((cat) => ({
                                label: cat.nome_categoria,
                                value: cat.id_categoria,
                            }))}
                            placeholder={{ label: 'Selecione uma categoria', value: null }}
                            useNativeAndroidPickerStyle={false}
                            style={{
                                inputIOS: styles.modalInputPicker,
                                inputAndroid: styles.modalInputPicker,
                                placeholder: {
                                    color: "#777",
                                },
                            }}
                        />

                        <TouchableOpacity
                            style={styles.modalBotaoImagem}
                            onPress={escolherNovaImagem}
                        >
                            <Text style={styles.textBotoes}>
                                {novaImagem ? "Nova imagem selecionada" : "Trocar imagem"}
                            </Text>
                        </TouchableOpacity>

                        <View style={styles.modalBotoes}>
                            <TouchableOpacity
                                style={styles.modalBotaoCancelar}
                                onPress={fecharModalEditar}
                            >
                                <Text style={styles.textBotoes}>Cancelar</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.modalBotaoSalvar}
                                onPress={editarProduto}
                                disabled={salvando}
                            >
                                <Text style={styles.textBotoes}>
                                    {salvando ? "Salvando..." : "Salvar"}
                                </Text>
                            </TouchableOpacity>
                        </View>

                    </View>
                </View>
            </Modal>

        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#315957',
    },

    topo: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 10,
        marginBottom: 10,
        paddingHorizontal: 10
    },

    textBusca: {
        flex: 3,
        borderRadius: 25,
        backgroundColor: '#FFF',
        paddingVertical: 15,
        elevation: 2,
        marginRight: 10,
        paddingHorizontal: 15,
    },

    botaoAdd: {
        backgroundColor: '#96a4a4',
        paddingVertical: 10,
        paddingHorizontal: 15,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center'
    },

    card: {
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 20,
        marginBottom: 15,
        alignItems: 'center',
        justifyContent: 'center',
        width: '95%',
        alignSelf: 'center',

        elevation: 3,

        shadowColor: '#000',
        shadowOpacity: 10,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 3 }
    },

    nomeProduto: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 10,
        textAlign: 'center'
    },

    categoria: {
        color: '#555',
        fontSize: 15
    },

    infoContainer: {
        flexDirection: 'row',
        margin: 15,
    },

    textInfo: {
        fontSize: 15,
        fontWeight: 'bold'
    },

    preco: {
        color: '#2E7D32',
        fontSize: 15,
        fontWeight: 'bold'
    },

    botoesCard: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 10
    },

    buttonExcluir: {
        flex: 1,
        backgroundColor: '#96a4a4',
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center'
    },

    buttonEditar: {
        flex: 1,
        backgroundColor: '#349794',
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center'
    },

    textBotoes: {
        fontSize: 15,
        color: 'white',
        fontWeight: 'bold'
    },

    erro: {
        color: "#fff",
        backgroundColor: "#D93636",
        padding: 10,
        marginHorizontal: 10,
        marginBottom: 10,
        borderRadius: 8,
        textAlign: "center",
        fontWeight: "bold"
    },

    modalFundo: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.5)",
        justifyContent: "center",
        alignItems: "center",
    },

    modalCard: {
        backgroundColor: "#fff",
        width: "90%",
        borderRadius: 15,
        padding: 20,
        elevation: 5,
    },

    modalTitulo: {
        fontSize: 20,
        fontWeight: "bold",
        textAlign: "center",
        marginBottom: 15,
        color: "#315957",
    },

    modalInput: {
        backgroundColor: "#F2F2F2",
        borderRadius: 10,
        paddingHorizontal: 15,
        height: 45,
        marginBottom: 12,
    },

    modalInputPicker: {
        backgroundColor: "#F2F2F2",
        borderRadius: 10,
        paddingHorizontal: 15,
        paddingVertical: 0,
        height: 50,
        marginBottom: 12,
        color: "#000",
        fontSize: 14,
        lineHeight: 20,
        textAlignVertical: "center",
    },

    modalBotaoImagem: {
        backgroundColor: "#96a4a4",
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: "center",
        marginBottom: 12,
    },

    modalBotoes: {
        flexDirection: "row",
        gap: 10,
    },

    modalBotaoCancelar: {
        flex: 1,
        backgroundColor: "#96a4a4",
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: "center",
    },

    modalBotaoSalvar: {
        flex: 1,
        backgroundColor: "#349794",
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: "center",
    },
});