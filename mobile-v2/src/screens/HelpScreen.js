import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SPACING } from '../utils/theme';
import { useTheme } from '../context/ThemeContext';

const FAQ = [
  {
    q: 'Comment réserver un trajet ?',
    a: "Depuis l'accueil, trouvez un chauffeur disponible et appuyez sur \"Appeler\" ou \"Réserver\". Remplissez vos informations (quartier, destination, nombre de places) puis confirmez.",
  },
  {
    q: 'Comment annuler une réservation ?',
    a: "Allez dans l'onglet \"Réservations\", trouvez votre réservation en attente ou confirmée, puis appuyez sur \"Annuler\".",
  },
  {
    q: 'Quel est le prix par place ?',
    a: 'Le prix est fixé à 5 000 FCFA par place pour le trajet Thiès-Dakar.',
  },
  {
    q: 'Comment devenir chauffeur ?',
    a: "Allez dans votre profil et appuyez sur \"Devenir chauffeur\". Vous aurez accès au tableau de bord chauffeur.",
  },
  {
    q: 'Comment contacter un chauffeur ?',
    a: "Appuyez sur le bouton \"Appeler\" sur la carte du chauffeur. Vous serez redirigé vers votre application téléphone.",
  },
  {
    q: 'Que faire si mon trajet est refusé ?',
    a: "Vous pouvez appeler le chauffeur pour comprendre la raison du refus en appuyant sur \"Appeler pour comprendre\" dans vos réservations.",
  },
];

export default function HelpScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [openIndex, setOpenIndex] = useState(null);

  const toggle = (i) => setOpenIndex(openIndex === i ? null : i);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Aide & Assistance</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Contact section */}
        <View style={styles.contactCard}>
          <Ionicons name="headset-outline" size={32} color={colors.primary} />
          <Text style={styles.contactTitle}>Besoin d'aide ?</Text>
          <Text style={styles.contactDesc}>Notre équipe est disponible pour vous aider</Text>
          <View style={styles.contactBtns}>
            <TouchableOpacity
              style={styles.contactBtn}
              onPress={() => Linking.openURL('tel:+221770000000')}
            >
              <Ionicons name="call" size={18} color="#FFF" />
              <Text style={styles.contactBtnText}>Appeler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.contactBtn, { backgroundColor: colors.success }]}
              onPress={() => Linking.openURL('https://wa.me/221770000000')}
            >
              <Ionicons name="logo-whatsapp" size={18} color="#FFF" />
              <Text style={styles.contactBtnText}>WhatsApp</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* FAQ */}
        <Text style={styles.sectionTitle}>Questions fréquentes</Text>
        <View style={styles.faqContainer}>
          {FAQ.map((item, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.faqItem, i === FAQ.length - 1 && styles.faqItemLast]}
              onPress={() => toggle(i)}
              activeOpacity={0.7}
            >
              <View style={styles.faqHeader}>
                <Text style={styles.faqQuestion}>{item.q}</Text>
                <Ionicons
                  name={openIndex === i ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.textLight}
                />
              </View>
              {openIndex === i && (
                <Text style={styles.faqAnswer}>{item.a}</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* App info */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Allo Dakar</Text>
          <Text style={styles.infoDesc}>
            Application de covoiturage Thiès-Dakar.{'\n'}
            Connectez passagers et chauffeurs en toute confiance.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 4,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  topTitle: { fontSize: 17, fontWeight: '700', color: C.text },
  scroll: { paddingHorizontal: SPACING.md + 4, paddingBottom: SPACING.xl },

  // Contact
  contactCard: {
    backgroundColor: C.primary + '08', borderRadius: 16, padding: SPACING.lg,
    alignItems: 'center', marginBottom: SPACING.lg,
  },
  contactTitle: { fontSize: 18, fontWeight: '800', color: C.text, marginTop: 10 },
  contactDesc: { fontSize: 14, color: C.textLight, marginTop: 4, textAlign: 'center' },
  contactBtns: { flexDirection: 'row', gap: 10, marginTop: SPACING.md },
  contactBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: C.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12,
  },
  contactBtnText: { fontSize: 14, fontWeight: '700', color: '#FFF' },

  // FAQ
  sectionTitle: { fontSize: 17, fontWeight: '700', color: C.text, marginBottom: SPACING.sm },
  faqContainer: {
    backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden',
    marginBottom: SPACING.lg, borderWidth: 1, borderColor: C.border + '60',
  },
  faqItem: { padding: SPACING.md, borderBottomWidth: 1, borderBottomColor: C.border + '40' },
  faqItemLast: { borderBottomWidth: 0 },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  faqQuestion: { fontSize: 14, fontWeight: '600', color: C.text, flex: 1, marginRight: 8 },
  faqAnswer: { fontSize: 13, color: C.textLight, marginTop: 8, lineHeight: 20 },

  // Info
  infoCard: {
    backgroundColor: C.surface, borderRadius: 14, padding: SPACING.lg,
    alignItems: 'center', borderWidth: 1, borderColor: C.border + '60',
  },
  infoTitle: { fontSize: 16, fontWeight: '800', color: C.primary },
  infoDesc: { fontSize: 13, color: C.textLight, textAlign: 'center', marginTop: 6, lineHeight: 20 },
});
