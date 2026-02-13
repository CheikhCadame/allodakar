import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';

import HomeScreen from '../screens/HomeScreen';
import TripsScreen from '../screens/TripsScreen';
import TripDetailScreen from '../screens/TripDetailScreen';
import ProfileScreen from '../screens/ProfileScreen';
import DriverDashboard from '../screens/DriverDashboard';
import BecomeDriverScreen from '../screens/BecomeDriverScreen';

const Tab = createBottomTabNavigator();
const HomeStack = createNativeStackNavigator();
const TripsStack = createNativeStackNavigator();
const ProfileStack = createNativeStackNavigator();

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
    </ProfileStack.Navigator>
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
  const isDriver = user?.roles?.includes('driver');

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          const icon = ICONS[route.name];
          return <Ionicons name={focused ? icon.focused : icon.unfocused} size={size} color={color} />;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textLight,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          paddingBottom: 5,
          height: 60,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      })}
    >
      <Tab.Screen name="Home" component={HomeStackScreen} options={{ tabBarLabel: 'Accueil' }} />
      <Tab.Screen name="Trips" component={TripsStackScreen} options={{ tabBarLabel: 'Réservations' }} />
      {isDriver && (
        <Tab.Screen name="Driver" component={DriverDashboard} options={{ tabBarLabel: 'Chauffeur' }} />
      )}
      <Tab.Screen name="Profile" component={ProfileStackScreen} options={{ tabBarLabel: 'Profil' }} />
    </Tab.Navigator>
  );
}
