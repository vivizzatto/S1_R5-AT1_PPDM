import { NavigationContainer } from "@react-navigation/native"
import { createNativeStackNavigator } from "@react-navigation/native-stack"

import Home from "./src/screens/Home";
import Produtos from "./src/screens/Produtos";
import Categorias from "./src/screens/Categorias";
import Cad_Prod from "./src/screens/CadastroProdutos"
import Cad_Cat from "./src/screens/CadastroCategorias"

export type RootStackParamList = {
  Home: undefined,
  Produtos: undefined,
  Categorias: undefined,
  Cad_Prod: undefined,
  Cad_Cat: undefined
}

const Stack = createNativeStackNavigator<RootStackParamList>();
export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen
          name='Home'
          component={Home}
          options={{
            headerShown: false
          }}
        />
        <Stack.Screen
          name='Produtos'
          component={Produtos}
        />
        <Stack.Screen
          name='Categorias'
          component={Categorias}
        />
        <Stack.Screen
          name='Cad_Prod'
          component={Cad_Prod}
        />
        <Stack.Screen
          name='Cad_Cat'
          component={Cad_Cat}
        />
      </Stack.Navigator>
    </NavigationContainer>
  )
}