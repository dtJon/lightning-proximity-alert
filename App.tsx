import React from "react";
import Home from "./src/screens/Home";
import { Provider } from "./src/context/location";
import { createStackNavigator } from "@react-navigation/stack";
import { NavigationContainer } from "@react-navigation/native";
import { Text } from "react-native";

export default function App() {
  console.clear();
  const Stack = createStackNavigator();

  const Title = () => {
    return (
      <Text style={{ color: "#fff", fontSize: 20, marginLeft: 10 }}>
        Lightning Proximity <Text style={{ color: "#71cafd" }}>Alert</Text>
      </Text>
    );
  };

  return (
    <Provider>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen
            name="Home"
            component={Home}
            options={{
              headerTitle: () => <Title />,
              headerStyle: {
                backgroundColor: "#511471",
              },
            }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </Provider>
  );
}
