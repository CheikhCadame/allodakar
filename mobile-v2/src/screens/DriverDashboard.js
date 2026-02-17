import React, { useState, useCallback } from 'react';
import {
  View, Text, SectionList, Alert, TouchableOpacity,
  StyleSheet, RefreshControl, Linking, Modal, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING } from '../utils/theme';
import { tripAPI, bookingAPI } from '../services/api';
import { TRIP_STATUS_LABELS, BOOKING_STATUS_LABELS, PRICE_PER_SEAT } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Toast from '../components/Toast';

const { width: SCREEN_W } = Dimensions.get('window');

const getBookingStatusColors = (C) => ({
  pending: '#F59E0B',
  confirmed: '#3B82F6',
  refused: C.error,
  cancelled: C.textLight,
  completed: C.success,
  no_show: C.error,
});

const MONTH_NAMES = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

export default function DriverDashboard() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const BOOKING_STATUS_COLORS = getBookingStatusColors(colors);

  const [activeTrip, setActiveTrip] = useState(null);
  const [pastTrips, setPastTrips] = useState([]);
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState('current');
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });
  const [statModal, setStatModal] = useState(null); // 'revenue' | 'trips' | 'passengers' | null
  const showToast = (message, type = 'success') => setToast({ visible: true, message, type });

  const now = new Date();
  const todayLabel = now.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const monthLabel = MONTH_NAMES[now.getMonth()] + ' ' + now.getFullYear();

  const fetchData = async () => {
    try {
      const [activeTripRes, tripsRes, statsRes] = await Promise.all([
        tripAPI.getMyActiveTrip().catch(() => ({ data: { data: null } })),
        tripAPI.getMyTrips(),
        tripAPI.getStats().catch(() => ({ data: { data: null } })),
      ]);
      setActiveTrip(activeTripRes.data.data);
      const allTrips = tripsRes.data.data || [];
      const activeId = activeTripRes.data.data?._id;
      setPastTrips(allTrips.filter((t) => t._id !== activeId && ['completed', 'cancelled'].includes(t.status)));
      setStats(statsRes.data.data);
    } catch (err) {
      console.log('Driver fetch error:', err.message);
    } finally {
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => {
    fetchData();
    const interval = setInterval(fetchData, 8000);
    return () => clearInterval(interval);
  }, []));

  const handleConfirm = async (bookingId) => {
    try {
      await bookingAPI.confirm(bookingId);
      showToast('Réservation confirmée');
      fetchData();
    } catch (err) {
      Alert.alert('Erreur', err.response?.data?.message || 'Impossible de confirmer');
    }
  };

  const handleRefuse = (bookingId) => {
    Alert.alert('Refuser', 'Voulez-vous refuser cette réservation ?', [
      { text: 'Non' },
      {
        text: 'Oui, refuser', style: 'destructive',
        onPress: async () => {
          try {
            await bookingAPI.refuse(bookingId, 'Refusé par chauffeur');
            showToast('Réservation refusée', 'info');
            fetchData();
          } catch (err) {
            Alert.alert('Erreur', err.response?.data?.message || 'Impossible de refuser');
          }
        },
      },
    ]);
  };

  const handleDepart = () => {
    if (!activeTrip) return;
    Alert.alert('Démarrer', 'Confirmer le départ ?', [
      { text: 'Annuler' },
      {
        text: 'Démarrer',
        onPress: async () => {
          try { await tripAPI.depart(activeTrip._id); showToast('Trajet démarré !'); fetchData(); }
          catch (err) { Alert.alert('Erreur', err.response?.data?.message || 'Erreur'); }
        },
      },
    ]);
  };

  const handleComplete = () => {
    if (!activeTrip) return;
    Alert.alert('Terminer', 'Le trajet est terminé ?', [
      { text: 'Non' },
      {
        text: 'Oui, terminé',
        onPress: async () => {
          try { await tripAPI.complete(activeTrip._id); showToast('Trajet terminé !'); fetchData(); }
          catch (err) { Alert.alert('Erreur', err.response?.data?.message || 'Erreur'); }
        },
      },
    ]);
  };

  const handleCancelTrip = () => {
    if (!activeTrip) return;
    Alert.alert('Annuler le trajet', 'Toutes les réservations seront annulées.', [
      { text: 'Non' },
      {
        text: 'Oui, annuler', style: 'destructive',
        onPress: async () => {
          try { await tripAPI.cancel(activeTrip._id, 'Annulé par chauffeur'); showToast('Trajet annulé', 'info'); fetchData(); }
          catch (err) { Alert.alert('Erreur', err.response?.data?.message || 'Erreur'); }
        },
      },
    ]);
  };

  const callPassenger = (phone) => {
    if (phone) Linking.openURL(`tel:${phone}`);
  };

  const bookings = activeTrip?.bookings || [];
  const isActive = activeTrip && ['active', 'full'].includes(activeTrip.status);
  const isDeparted = activeTrip?.status === 'departed';

  // ── Rendu d'un trajet passé ──
  const renderPastTrip = (trip) => {
    const statusColor = trip.status === 'completed' ? colors.success : colors.textLight;
    return (
      <View style={styles.pastTripCard} key={trip._id}>
        <View style={styles.pastTripRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pastTripDate}>
              {new Date(trip.createdAt).toLocaleDateString('fr-FR', {
                day: 'numeric', month: 'short', year: 'numeric',
              })}
            </Text>
            <Text style={styles.pastTripInfo}>
              {trip.totalBookings || 0} résa · {trip.totalRevenue || 0} FCFA
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
            <Text style={[styles.statusBadgeText, { color: statusColor }]}>
              {TRIP_STATUS_LABELS[trip.status]}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  // ── Rendu d'une réservation ──
  const renderBooking = (booking) => {
    const color = BOOKING_STATUS_COLORS[booking.status] || colors.textLight;
    const isPending = booking.status === 'pending';

    return (
      <View style={styles.bookingCard} key={booking._id}>
        <View style={styles.bookingTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.passengerName}>{booking.passengerName}</Text>
            <Text style={styles.passengerPhone}>{booking.passengerPhone}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: color + '20' }]}>
            <Text style={[styles.statusBadgeText, { color }]}>
              {BOOKING_STATUS_LABELS[booking.status]}
            </Text>
          </View>
        </View>

        <View style={styles.bookingDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={14} color={colors.success} />
            <Text style={styles.detailText}>{booking.passengerQuarter}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="navigate-outline" size={14} color={colors.error} />
            <Text style={styles.detailText}>{booking.destinationArea}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="people-outline" size={14} color={colors.primary} />
            <Text style={styles.detailText}>
              {booking.seats} place{booking.seats > 1 ? 's' : ''} · {booking.price} FCFA
            </Text>
            {booking.hasLuggage && (
              <>
                <Ionicons name="briefcase-outline" size={14} color={colors.accent} style={{ marginLeft: 8 }} />
                <Text style={[styles.detailText, { color: colors.accent }]}>Bagages</Text>
              </>
            )}
          </View>
        </View>

        <View style={styles.bookingActions}>
          {isPending && (
            <>
              <TouchableOpacity style={styles.confirmBtn} onPress={() => handleConfirm(booking._id)}>
                <Ionicons name="checkmark-circle" size={18} color="#FFF" />
                <Text style={styles.actionBtnText}>Confirmer</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.refuseBtn} onPress={() => handleRefuse(booking._id)}>
                <Ionicons name="close-circle" size={18} color={colors.error} />
                <Text style={[styles.actionBtnText, { color: colors.error }]}>Refuser</Text>
              </TouchableOpacity>
            </>
          )}
          {['confirmed', 'pending'].includes(booking.status) && (
            <TouchableOpacity style={styles.callBtn} onPress={() => callPassenger(booking.passengerPhone)}>
              <Ionicons name="call" size={16} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  // ── Modal détail stat ──
  const renderStatModal = () => {
    if (!statModal) return null;

    const modalData = {
      revenue: {
        title: 'Revenus détaillés',
        icon: 'wallet-outline',
        color: colors.success,
        content: (
          <>
            <View style={styles.modalStatRow}>
              <Text style={styles.modalStatLabel}>Aujourd'hui ({todayLabel})</Text>
              <Text style={[styles.modalStatValue, { color: colors.success }]}>
                {(stats?.dailyRevenue || 0).toLocaleString()} FCFA
              </Text>
            </View>
            <View style={styles.modalDivider} />
            <View style={styles.modalStatRow}>
              <Text style={styles.modalStatLabel}>{monthLabel}</Text>
              <Text style={[styles.modalStatValue, { color: colors.primary }]}>
                {(stats?.monthlyRevenue || 0).toLocaleString()} FCFA
              </Text>
            </View>
            <View style={styles.modalDivider} />
            <View style={styles.modalStatRow}>
              <Text style={styles.modalStatLabel}>Total cumulé</Text>
              <Text style={[styles.modalStatValue, { color: colors.accent }]}>
                {(stats?.totalRevenue || 0).toLocaleString()} FCFA
              </Text>
            </View>
          </>
        ),
      },
      trips: {
        title: 'Statistiques trajets',
        icon: 'car-outline',
        color: colors.primary,
        content: (
          <>
            <View style={styles.modalStatRow}>
              <Text style={styles.modalStatLabel}>Trajets terminés</Text>
              <Text style={[styles.modalStatValue, { color: colors.success }]}>
                {stats?.completedTrips || 0}
              </Text>
            </View>
            <View style={styles.modalDivider} />
            <View style={styles.modalStatRow}>
              <Text style={styles.modalStatLabel}>Trajets totaux</Text>
              <Text style={[styles.modalStatValue, { color: colors.primary }]}>
                {stats?.totalTrips || 0}
              </Text>
            </View>
          </>
        ),
      },
      passengers: {
        title: 'Statistiques passagers',
        icon: 'people-outline',
        color: colors.accent,
        content: (
          <>
            <View style={styles.modalStatRow}>
              <Text style={styles.modalStatLabel}>Passagers transportés</Text>
              <Text style={[styles.modalStatValue, { color: colors.accent }]}>
                {stats?.totalPassengers || 0}
              </Text>
            </View>
            <View style={styles.modalDivider} />
            <View style={styles.modalStatRow}>
              <Text style={styles.modalStatLabel}>Réservations complétées</Text>
              <Text style={[styles.modalStatValue, { color: colors.primary }]}>
                {stats?.totalBookings || 0}
              </Text>
            </View>
          </>
        ),
      },
    };

    const data = modalData[statModal];
    if (!data) return null;

    return (
      <Modal visible transparent animationType="fade" onRequestClose={() => setStatModal(null)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setStatModal(null)}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Ionicons name={data.icon} size={24} color={data.color} />
              <Text style={styles.modalTitle}>{data.title}</Text>
              <TouchableOpacity onPress={() => setStatModal(null)}>
                <Ionicons name="close" size={22} color={colors.textLight} />
              </TouchableOpacity>
            </View>
            {data.content}
          </View>
        </TouchableOpacity>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <Toast {...toast} onHide={() => setToast((t) => ({ ...t, visible: false }))} />
      {renderStatModal()}

      {/* ── Header avec profil ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tableau de bord</Text>
        <TouchableOpacity style={styles.profileBtn} onPress={() => navigation.navigate('Profile')}>
          <Ionicons name="person-circle" size={36} color="#FFF" />
          {stats?.avgRating && (
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={8} color="#FFF" />
              <Text style={styles.ratingBadgeText}>{stats.avgRating}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* ── Stats Grid ── */}
      <View style={styles.statsGrid}>
        {/* Colonne gauche : Revenus (50%) */}
        <TouchableOpacity
          style={styles.revenueCard}
          activeOpacity={0.7}
          onPress={() => setStatModal('revenue')}
        >
          <View style={styles.revenueHeader}>
            <Ionicons name="wallet-outline" size={22} color={colors.success} />
            <Ionicons name="chevron-forward" size={14} color={colors.textLight} />
          </View>

          <Text style={styles.revenueDayLabel}>{todayLabel}</Text>
          <Text style={styles.revenueDayValue}>
            {(stats?.dailyRevenue || 0).toLocaleString()} <Text style={styles.revenueCurrency}>F</Text>
          </Text>

          <View style={styles.revenueDivider} />

          <Text style={styles.revenueSubLabel}>{monthLabel}</Text>
          <Text style={styles.revenueSubValue}>
            {(stats?.monthlyRevenue || 0).toLocaleString()} F
          </Text>

          <View style={styles.revenueDivider} />

          <Text style={styles.revenueSubLabel}>Total cumulé</Text>
          <Text style={styles.revenueTotalValue}>
            {(stats?.totalRevenue || 0).toLocaleString()} F
          </Text>
        </TouchableOpacity>

        {/* Colonne droite : Trajets + Passagers empilés (50%) */}
        <View style={styles.rightCol}>
          <TouchableOpacity
            style={styles.miniCard}
            activeOpacity={0.7}
            onPress={() => setStatModal('trips')}
          >
            <View style={styles.miniCardIcon}>
              <Ionicons name="car-outline" size={20} color={colors.primary} />
            </View>
            <Text style={styles.miniCardValue}>{stats?.completedTrips || 0}</Text>
            <Text style={styles.miniCardLabel}>Trajets</Text>
            <Ionicons name="chevron-forward" size={12} color={colors.textLight} style={styles.miniChevron} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.miniCard}
            activeOpacity={0.7}
            onPress={() => setStatModal('passengers')}
          >
            <View style={styles.miniCardIcon}>
              <Ionicons name="people-outline" size={20} color={colors.accent} />
            </View>
            <Text style={styles.miniCardValue}>{stats?.totalPassengers || 0}</Text>
            <Text style={styles.miniCardLabel}>Passagers</Text>
            <Ionicons name="chevron-forward" size={12} color={colors.textLight} style={styles.miniChevron} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Tabs Réservations / Historique ── */}
      <View style={styles.tabsWrapper}>
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, tab === 'current' && styles.tabActive]}
            onPress={() => setTab('current')}
          >
            <Text style={[styles.tabText, tab === 'current' && styles.tabTextActive]}>
              Réservations {bookings.length > 0 ? `(${bookings.length})` : ''}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, tab === 'history' && styles.tabActive]}
            onPress={() => setTab('history')}
          >
            <Text style={[styles.tabText, tab === 'history' && styles.tabTextActive]}>
              Historique ({pastTrips.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Content ── */}
      <View style={{ flex: 1 }}>
        {tab === 'current' ? (
          <SectionList
            sections={[{ title: '', data: [1] }]}
            keyExtractor={(_, i) => String(i)}
            renderItem={() => null}
            renderSectionHeader={() => null}
            ListHeaderComponent={
              <>
                {/* Active trip card */}
                {activeTrip && (
                  <View style={styles.activeTripCard}>
                    <View style={styles.tripRouteRow}>
                      <Ionicons name="radio-button-on" size={12} color={colors.success} />
                      <Text style={styles.tripRoute}>Thiès</Text>
                      <Ionicons name="arrow-forward" size={14} color={colors.textLight} />
                      <Text style={styles.tripRoute}>Dakar</Text>
                      <View style={[styles.tripStatusBadge, {
                        backgroundColor: (isActive ? colors.success : isDeparted ? colors.accent : colors.textLight) + '20',
                        marginLeft: 'auto',
                      }]}>
                        <Text style={[styles.tripStatusText, {
                          color: isActive ? colors.success : isDeparted ? colors.accent : colors.textLight
                        }]}>
                          {TRIP_STATUS_LABELS[activeTrip.status]}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.tripMeta}>
                      <Text style={styles.tripPrice}>{PRICE_PER_SEAT.toLocaleString()} FCFA/place</Text>
                      <Text style={styles.tripSeats}>
                        {activeTrip.availableSeats}/{activeTrip.totalSeats} places
                      </Text>
                    </View>

                    {activeTrip.departureTime && (
                      <View style={styles.departureTimeRow}>
                        <Ionicons name="time-outline" size={14} color={colors.accent} />
                        <Text style={styles.departureTimeText}>
                          Départ : {new Date(activeTrip.departureTime).toLocaleString('fr-FR', {
                            day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                          })}
                        </Text>
                      </View>
                    )}

                    <View style={styles.tripActions}>
                      {isActive && (
                        <TouchableOpacity style={styles.departBtn} onPress={handleDepart}>
                          <Ionicons name="car" size={16} color="#FFF" />
                          <Text style={styles.departBtnText}>Démarrer</Text>
                        </TouchableOpacity>
                      )}
                      {isDeparted && (
                        <TouchableOpacity style={styles.completeBtn} onPress={handleComplete}>
                          <Ionicons name="checkmark-done" size={16} color="#FFF" />
                          <Text style={styles.departBtnText}>Terminer</Text>
                        </TouchableOpacity>
                      )}
                      {isActive && (
                        <TouchableOpacity style={styles.cancelTripBtn} onPress={handleCancelTrip}>
                          <Ionicons name="close" size={16} color={colors.error} />
                        </TouchableOpacity>
                      )}
                    </View>

                    {activeTrip.totalRevenue > 0 && (
                      <View style={styles.tripRevenueRow}>
                        <Ionicons name="cash-outline" size={14} color={colors.success} />
                        <Text style={styles.tripRevenueText}>
                          Gains : {activeTrip.totalRevenue.toLocaleString()} FCFA
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                {bookings.length > 0 && (
                  <Text style={styles.sectionLabel}>Réservations ({bookings.length})</Text>
                )}
                {bookings.map(renderBooking)}

                {!activeTrip && bookings.length === 0 && (
                  <View style={styles.empty}>
                    <Ionicons name="time-outline" size={48} color={colors.border} />
                    <Text style={styles.emptyTitle}>Disponible</Text>
                    <Text style={styles.emptyHint}>
                      En attente de réservations{'\n'}
                      Un passager créera automatiquement votre trajet
                    </Text>
                  </View>
                )}
                {activeTrip && bookings.length === 0 && (
                  <View style={styles.empty}>
                    <Ionicons name="people-outline" size={36} color={colors.border} />
                    <Text style={styles.emptyHint}>Aucune réservation pour le moment</Text>
                  </View>
                )}
              </>
            }
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={[colors.primary]} />
            }
          />
        ) : (
          <SectionList
            sections={[{ title: '', data: [1] }]}
            keyExtractor={(_, i) => String(i)}
            renderItem={() => null}
            renderSectionHeader={() => null}
            ListHeaderComponent={
              <>
                {pastTrips.length > 0 ? (
                  pastTrips.map(renderPastTrip)
                ) : (
                  <View style={styles.empty}>
                    <Ionicons name="document-text-outline" size={48} color={colors.border} />
                    <Text style={styles.emptyTitle}>Pas encore d'historique</Text>
                    <Text style={styles.emptyHint}>Vos trajets terminés apparaîtront ici</Text>
                  </View>
                )}
              </>
            }
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={[colors.primary]} />
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const createStyles = (C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },

  // ── Header ──
  header: {
    backgroundColor: C.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#FFF' },
  profileBtn: { position: 'relative' },
  ratingBadge: {
    position: 'absolute',
    bottom: -2,
    right: -4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: C.primary,
  },
  ratingBadgeText: { fontSize: 9, fontWeight: '800', color: '#FFF' },

  // ── Stats Grid ──
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.sm,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xs,
    gap: 8,
  },

  // Revenue card (left 50%)
  revenueCard: {
    flex: 1,
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: SPACING.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  revenueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  revenueDayLabel: { fontSize: 11, color: C.textLight, fontWeight: '600' },
  revenueDayValue: { fontSize: 22, fontWeight: '900', color: C.success, marginTop: 2 },
  revenueCurrency: { fontSize: 14, fontWeight: '700' },
  revenueDivider: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 8,
  },
  revenueSubLabel: { fontSize: 10, color: C.textLight, fontWeight: '500' },
  revenueSubValue: { fontSize: 15, fontWeight: '700', color: C.primary, marginTop: 1 },
  revenueTotalValue: { fontSize: 15, fontWeight: '700', color: C.accent, marginTop: 1 },

  // Right column (Trajets + Passagers)
  rightCol: {
    flex: 1,
    gap: 8,
  },
  miniCard: {
    flex: 1,
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: SPACING.sm,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  miniCardIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniCardValue: { fontSize: 18, fontWeight: '800', color: C.text },
  miniCardLabel: { fontSize: 11, color: C.textLight, fontWeight: '600', flex: 1 },
  miniChevron: { marginLeft: 'auto' },

  // ── Tabs ──
  tabsWrapper: {
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: SPACING.md,
    backgroundColor: C.border + '40',
    borderRadius: 12,
    padding: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabActive: { backgroundColor: C.surface, elevation: 2 },
  tabText: { fontSize: 13, fontWeight: '600', color: C.textLight },
  tabTextActive: { color: C.primary, fontWeight: '700' },

  list: { padding: SPACING.md },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: C.textLight, marginBottom: SPACING.sm, marginTop: SPACING.sm, paddingHorizontal: SPACING.md },

  // ── Active trip card ──
  activeTripCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: SPACING.md,
    marginHorizontal: SPACING.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  tripRouteRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tripRoute: { fontSize: 14, color: C.text, fontWeight: '600' },
  tripMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  tripPrice: { fontSize: 14, fontWeight: '800', color: C.primary },
  tripSeats: { fontSize: 12, color: C.textLight },
  tripStatusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  tripStatusText: { fontSize: 11, fontWeight: '700' },
  departureTimeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  departureTimeText: { fontSize: 12, color: C.accent, fontWeight: '600' },
  tripRevenueRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 8, paddingTop: 8,
    borderTopWidth: 1, borderTopColor: C.border,
  },
  tripRevenueText: { fontSize: 14, fontWeight: '700', color: C.success },

  tripActions: { flexDirection: 'row', gap: 8, marginTop: SPACING.sm },
  departBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: C.accent,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
  },
  completeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: C.success,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
  },
  departBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  cancelTripBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: C.error + '15',
    justifyContent: 'center', alignItems: 'center', marginLeft: 'auto',
  },

  // ── Booking card ──
  bookingCard: {
    backgroundColor: C.surface,
    borderRadius: 12,
    padding: SPACING.sm,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.xs,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  bookingTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  passengerName: { fontSize: 14, fontWeight: '700', color: C.text },
  passengerPhone: { fontSize: 12, color: C.textLight, marginTop: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  bookingDetails: { marginTop: 6, gap: 3 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  detailText: { fontSize: 12, color: C.text },
  bookingActions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  confirmBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: C.success,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
  },
  refuseBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: C.error + '10',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
  },
  actionBtnText: { fontSize: 12, fontWeight: '700', color: '#FFF' },
  callBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: C.primary + '15',
    justifyContent: 'center', alignItems: 'center', marginLeft: 'auto',
  },

  // ── Past trip card ──
  pastTripCard: {
    backgroundColor: C.surface,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.xs,
    elevation: 1,
  },
  pastTripRow: { flexDirection: 'row', alignItems: 'center' },
  pastTripDate: { fontSize: 14, fontWeight: '600', color: C.text },
  pastTripInfo: { fontSize: 12, color: C.textLight, marginTop: 2 },

  // ── Empty ──
  empty: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: C.text, marginTop: 12 },
  emptyHint: { fontSize: 13, color: C.textLight, marginTop: 4, textAlign: 'center', paddingHorizontal: 20 },

  // ── Stat Modal ──
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalContent: {
    backgroundColor: C.surface,
    borderRadius: 20,
    padding: SPACING.lg,
    width: '100%',
    maxWidth: 360,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: SPACING.md,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: C.text, flex: 1 },
  modalStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  modalStatLabel: { fontSize: 14, color: C.textLight, fontWeight: '500' },
  modalStatValue: { fontSize: 18, fontWeight: '800' },
  modalDivider: { height: 1, backgroundColor: C.border },
});
