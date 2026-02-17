import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

import HomeScreen from '../screens/HomeScreen';
import TripsScreen from '../screens/TripsScreen';
import TripDetailScreen from '../screens/TripDetailScreen';
import ProfileScreen from '../screens/ProfileScreen';
import DriverDashboard from '../screens/DriverDashboard';
import BecomeDriverScreen from '../screens/BecomeDriverScreen';
import HelpScreen from '../screens/HelpScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Tab = createBottomTabNavigator();
const HomeStack = createNativeStackNavigator();
const TripsStack = createNativeStackNavigator();
const ProfileStack = createNativeStackNavigator();
const DriverStack = createNativeStackNavigator();

function HomeStackScreen() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="HomeMain" component={HomeScreen} />
    </HomeStack.Navigator>
  );
}

function TripsStackScreen() {
  return (
    <TripsStack.Navigator screenOptions={{ headerShown: false }}>
      <TripsStack.Screen name="TripsList" component={TripsScreen} />
      <TripsStack.Screen name="TripDetail" component={TripDetailScreen} />
    </TripsStack.Navigator>
  );
}

function ProfileStackScreen() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStack.Screen name="ProfileMain" component={ProfileScreen} />
      <ProfileStack.Screen name="BecomeDriver" component={BecomeDriverScreen} />
      <ProfileStack.Screen name="Help" component={HelpScreen} />
      <ProfileStack.Screen name="Settings" component={SettingsScreen} />
    </ProfileStack.Navigator>
  );
}

function DriverStackScreen() {
  return (
    <DriverStack.Navigator screenOptions={{ headerShown: false }}>
      <DriverStack.Screen name="DriverMain" component={DriverDashboard} />
      <DriverStack.Screen name="Profile" component={ProfileScreen} />
      <DriverStack.Screen name="BecomeDriver" component={BecomeDriverScreen} />
      <DriverStack.Screen name="Help" component={HelpScreen} />
      <DriverStack.Screen name="Settings" component={SettingsScreen} />
      <DriverStack.Screen name="TripsList" component={TripsScreen} />
      <DriverStack.Screen name="TripDetail" component={TripDetailScreen} />
    </DriverStack.Navigator>
  );
}

const ICONS = {
  Home: { focused: 'home', unfocused: 'home-outline' },
  Trips: { focused: 'document-text', unfocused: 'document-text-outline' },
  Driver: { focused: 'speedometer', unfocused: 'speedometer-outline' },
  Profile: { focused: 'person', unfocused: 'person-outline' },
};

export default function AppTabs() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const isDriver = user?.roles?.includes('driver');
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 10);

  if (isDriver) {
    return <DriverStackScreen />;
  }

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          const icon = ICONS[route.name];
          return <Ionicons name={focused ? icon.focused : icon.unfocused} size={26} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textLight,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: bottomPadding,
          paddingTop: 6,
          height: 60 + bottomPadding,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      })}
    >
      <Tab.Screen name="Home" component={HomeStackScreen} options={{ tabBarLabel: 'Accueil' }} />
      <Tab.Screen name="Trips" component={TripsStackScreen} options={{ tabBarLabel: 'Réservations' }} />
      <Tab.Screen name="Profile" component={ProfileStackScreen} options={{ tabBarLabel: 'Profil' }} />
    </Tab.Navigator>
  );
}
