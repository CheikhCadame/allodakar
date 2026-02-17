import React, { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPACING } from '../utils/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import Input from '../components/Input';
import Button from '../components/Button';

export default function LoginScreen({ navigation }) {
  const { colors } = useTheme();
  const { login } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const styles = createStyles(colors);

  const handleLogin = async () => {
    if (!phone || !password) return setError('Veuillez remplir tous les champs');
    setError('');
    setLoading(true);
    try {
      await login(phone, password);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.logo}>Allo Dakar</Text>
            <Text style={styles.subtitle}>Connectez-vous pour continuer</Text>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Input
            label="Téléphone"
            placeholder="77 123 45 67"
            icon="call-outline"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />

          <Input
            label="Mot de passe"
            placeholder="Votre mot de passe"
            icon="lock-closed-outline"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Button title="Se connecter" onPress={handleLogin} loading={loading} style={{ marginTop: SPACING.md }} />

          <Button
            title="Créer un compte"
            variant="outline"
            onPress={() => navigation.navigate('Register')}
            style={{ marginTop: SPACING.sm }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: SPACING.xl },
  header: { alignItems: 'center', marginBottom: SPACING.xl },
  logo: { fontSize: 36, fontWeight: '900', color: C.primary },
  subtitle: { fontSize: 16, color: C.textLight, marginTop: 8 },
  error: { color: C.error, textAlign: 'center', marginBottom: SPACING.md, fontSize: 14 },
});
