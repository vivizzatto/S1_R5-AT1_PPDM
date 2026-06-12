import { StyleSheet, Text, TouchableOpacity, FlatList, View, TextInput, Alert, Modal } from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../../App";
import { useCallback, useState } from "react";
import api from "../../api/api";

export type Categoria = {
    id: number;
    nomeCategoria: string;
};

type CategoriaApi = {
    id_categoria: number;
    nome_categoria: string;
};

type NavigationProps = NativeStackNavigationProp<RootStackParamList, 'Categorias'>;

export default function Categorias() {

    const navigation = useNavigation<NavigationProps>();

    const [categorias, setCategorias] = useState<Categoria[]>([]);
    const [busca, setBusca] = useState("");
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    const [modalEditarVisivel, setModalEditarVisivel] = useState(false);
    const [categoriaEditando, setCategoriaEditando] = useState<Categoria | null>(null);
    const [novoNomeCategoria, setNovoNomeCategoria] = useState("");
    const [salvando, setSalvando] = useState(false);

    async function buscarCategorias() {
        try {
            setCarregando(true);
            setErro("");

            const response = await api.get("/categorias");

            console.log("CATEGORIAS DA API:", response.data);

            const categoriasApi: CategoriaApi[] =
                response.data.categorias ||
                response.data.resultado ||
                response.data.data ||
                response.data;

            if (!Array.isArray(categoriasApi)) {
                console.log("Categorias não vieram como array:", categoriasApi);
                setCategorias([]);
                return;
            }

            const categoriasFormatadas: Categoria[] = categoriasApi.map((categoria) => {
                return {
                    id: categoria.id_categoria,
                    nomeCategoria: categoria.nome_categoria,
                };
            });

            setCategorias(categoriasFormatadas);

        } catch (error) {
            console.error(error);
            setErro("Erro ao buscar categorias.");
        } finally {
            setCarregando(false);
        }
    }

    useFocusEffect(
        useCallback(() => {
            buscarCategorias();
        }, [])
    );

    function abrirModalEditar(categoria: Categoria) {
        setCategoriaEditando(categoria);
        setNovoNomeCategoria(categoria.nomeCategoria);
        setModalEditarVisivel(true);
    }

    function fecharModalEditar() {
        setModalEditarVisivel(false);
        setCategoriaEditando(null);
        setNovoNomeCategoria("");
    }

    async function editarCategoria() {
        if (categoriaEditando === null) {
            return;
        }

        if (novoNomeCategoria.trim() === "") {
            Alert.alert("Atenção", "Digite o nome da categoria.");
            return;
        }

        try {
            setSalvando(true);

            const categoriaAtualizada = {
                nome_categoria: novoNomeCategoria.trim(),
            };

            console.log("EDITANDO CATEGORIA:", categoriaEditando.id, categoriaAtualizada);

            await api.patch(`/categorias/${categoriaEditando.id}`, categoriaAtualizada);

            setCategorias((listaAtual) =>
                listaAtual.map((categoria) =>
                    categoria.id === categoriaEditando.id
                        ? { ...categoria, nomeCategoria: novoNomeCategoria.trim() }
                        : categoria
                )
            );

            Alert.alert("Sucesso", "Categoria editada com sucesso!");
            fecharModalEditar();

        } catch (error: any) {
            console.log("ERRO STATUS:", error.response?.status);
            console.log("ERRO DATA:", error.response?.data);

            Alert.alert(
                "Erro",
                error.response?.data?.message || "Não foi possível editar a categoria."
            );
        } finally {
            setSalvando(false);
        }
    }

    function confirmarExcluir(categoria: Categoria) {
        Alert.alert(
            "Excluir categoria",
            `Tem certeza que deseja excluir "${categoria.nomeCategoria}"?`,
            [
                {
                    text: "Cancelar",
                    style: "cancel",
                },
                {
                    text: "Excluir",
                    style: "destructive",
                    onPress: () => excluirCategoria(categoria.id),
                },
            ]
        );
    }

    async function excluirCategoria(id: number) {
        try {
            console.log("EXCLUINDO CATEGORIA:", id);

            await api.delete(`/categorias/${id}`);

            setCategorias((listaAtual) =>
                listaAtual.filter((categoria) => categoria.id !== id)
            );

            Alert.alert("Sucesso", "Categoria excluída com sucesso!");

        } catch (error: any) {
            console.log("ERRO STATUS:", error.response?.status);
            console.log("ERRO DATA:", error.response?.data);

            Alert.alert(
                "Erro",
                error.response?.data?.message || "Não foi possível excluir a categoria."
            );
        }
    }

    const categoriasFiltradas = categorias.filter(categoria =>
        categoria.nomeCategoria.toLocaleLowerCase().startsWith(busca.toLocaleLowerCase())
    );

    if (carregando) {
        return (
            <View style={styles.container}>
                <Text style={{ color: "#fff", textAlign: "center", marginTop: 30 }}>
                    Carregando categorias...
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
                    onPress={() => navigation.navigate('Cad_Cat')}
                    style={styles.botaoAdd}
                >
                    <Text style={styles.textBotoes}>+ Categoria</Text>
                </TouchableOpacity>

            </View>

            {erro !== "" && (
                <Text style={styles.erro}>{erro}</Text>
            )}

            <FlatList
                data={categoriasFiltradas}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                    <View style={styles.card}>

                        <Text style={styles.nomeCategoria}>{item.nomeCategoria}</Text>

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
                            Editar categoria
                        </Text>

                        <TextInput
                            placeholder="Digite o novo nome"
                            style={styles.modalInput}
                            value={novoNomeCategoria}
                            onChangeText={setNovoNomeCategoria}
                        />

                        <View style={styles.modalBotoes}>
                            <TouchableOpacity
                                style={styles.modalBotaoCancelar}
                                onPress={fecharModalEditar}
                            >
                                <Text style={styles.textBotoes}>Cancelar</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.modalBotaoSalvar}
                                onPress={editarCategoria}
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

    nomeCategoria: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 10,
        textAlign: 'center'
    },

    infoContainer: {
        flexDirection: 'row',
        margin: 15,
    },

    textInfo: {
        fontSize: 15,
        fontWeight: 'bold'
    },

    acoesContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 15,
        justifyContent: 'space-between',
        width: '100%'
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
        marginBottom: 20,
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