import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScreenContainer } from '../components/ScreenContainer';
import { Card, Button, Input, Select, SelectOption, Avatar, StatusBadge, EmptyState } from '../components/ui';
import { api, API_BASE_URL } from '../services/api';
import { colors, radius, shadows, spacing, statusColors, typography } from '../theme';
import { RootStackParamList } from '../navigation/types';
import { useAuthStore } from '../store/authStore';
import { useLanguageStore } from '../store/languageStore';
import { StatusBar } from 'react-native';

type PatientItem = {
  _id?: string;
  id?: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  gender?: string;
  bloodType?: string;
  profilePicture?: string;
  medicalHistory?: string;
  allergies?: string[];
  status?: string;
  assignedDoctor?: { _id?: string; user?: { firstName?: string; lastName?: string } };
  assignedNurses?: Array<{ _id?: string; user?: { firstName?: string; lastName?: string } }>;
  bed?: { _id?: string; bedNumber?: string };
};

type PatientMetadata = {
  doctors: Array<{ _id: string; firstName: string; lastName: string; specialization?: string }>;
  nurses: Array<{ _id: string; firstName: string; lastName: string; shift?: string }>;
  beds: Array<{
    _id: string;
    bedNumber?: string;
    room?: {
      _id?: string;
      roomNumber?: string;
      floor?: { _id?: string; floorNumber?: string | number };
    };
  }>;
};

type PatientForm = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  status: 'CRITICAL' | 'MODERATE' | 'STABLE' | 'RECOVERING' | 'DISCHARGED';
  bloodType: string;
  medicalHistory: string;
  allergies: string;
  assignedDoctorId: string;
  assignedNurseId: string;
  bedId: string;
};

const initialForm: PatientForm = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: 'MALE',
  status: 'STABLE',
  bloodType: '',
  medicalHistory: '',
  allergies: '',
  assignedDoctorId: '',
  assignedNurseId: '',
  bedId: '',
};

export function PatientsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAuthStore((state) => state.user);
  const language = useLanguageStore((state) => state.language);
  const tr = (en: string, fr: string) => (language === 'fr' ? fr : en);
  const [patients, setPatients] = useState<PatientItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PatientForm['status']>('ALL');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingPatientId, setEditingPatientId] = useState<string | null>(null);
  const [form, setForm] = useState<PatientForm>(initialForm);
  const [metadata, setMetadata] = useState<PatientMetadata>({ doctors: [], nurses: [], beds: [] });
  // Bed cascade: floor -> room -> bed
  const [bedFloorId, setBedFloorId] = useState('');
  const [bedRoomId, setBedRoomId] = useState('');

  const isAdmin = user?.role === 'ADMIN';
  const isNurse = user?.role === 'NURSE';
  const canManage = isAdmin || isNurse;

  const getPatientId = (patient: PatientItem) => patient._id || patient.id || '';

  const normalizeMediaUrl = (path?: string) => {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    const host = API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');
    return `${host}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const updateForm = <K extends keyof PatientForm>(key: K, value: PatientForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const toInputDate = (value?: string) => {
    if (!value) return '';
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return '';
    return date.toISOString().split('T')[0];
  };

  // Resolve which floor/room a bed belongs to (from the available-beds metadata).
  const resolveBedCascade = (bedId: string) => {
    const bed = metadata.beds.find((b) => b._id === bedId);
    setBedFloorId(bed?.room?.floor?._id || '');
    setBedRoomId(bed?.room?._id || '');
  };

  const resetModal = () => {
    setEditingPatientId(null);
    setForm(initialForm);
    setBedFloorId('');
    setBedRoomId('');
    setIsModalVisible(false);
  };

  const openCreate = () => {
    setEditingPatientId(null);
    setForm(initialForm);
    setBedFloorId('');
    setBedRoomId('');
    setIsModalVisible(true);
  };

  const openEdit = (patient: PatientItem) => {
    setEditingPatientId(getPatientId(patient));
    const bedId = patient.bed?._id || '';
    setForm({
      firstName: patient.firstName || '',
      lastName: patient.lastName || '',
      dateOfBirth: toInputDate(patient.dateOfBirth),
      gender: (String(patient.gender || 'MALE').toUpperCase() as PatientForm['gender']) || 'MALE',
      status: (String(patient.status || 'STABLE').toUpperCase() as PatientForm['status']) || 'STABLE',
      bloodType: patient.bloodType || '',
      medicalHistory: patient.medicalHistory || '',
      allergies: (patient.allergies || []).join(', '),
      assignedDoctorId: patient.assignedDoctor?._id || '',
      assignedNurseId: patient.assignedNurses?.[0]?._id || '',
      bedId,
    });
    resolveBedCascade(bedId);
    setIsModalVisible(true);
  };

  // Floor / room / bed option lists derived from available-beds metadata.
  const floorOptions: SelectOption[] = (() => {
    const seen = new Map<string, string>();
    metadata.beds.forEach((bed) => {
      const floor = bed.room?.floor;
      if (floor?._id && !seen.has(floor._id)) {
        seen.set(floor._id, tr('Floor', 'Etage') + ` ${floor.floorNumber ?? '?'}`);
      }
    });
    return Array.from(seen, ([value, label]) => ({ value, label }));
  })();

  const roomOptions: SelectOption[] = (() => {
    const seen = new Map<string, string>();
    metadata.beds.forEach((bed) => {
      const room = bed.room;
      if (room?._id && room.floor?._id === bedFloorId && !seen.has(room._id)) {
        seen.set(room._id, tr('Room', 'Chambre') + ` ${room.roomNumber ?? '?'}`);
      }
    });
    return Array.from(seen, ([value, label]) => ({ value, label }));
  })();

  const bedOptions: SelectOption[] = metadata.beds
    .filter((bed) => bed.room?._id === bedRoomId)
    .map((bed) => ({ value: bed._id, label: tr('Bed', 'Lit') + ` ${bed.bedNumber ?? '?'}` }));

  const onSelectFloor = (floorId: string) => {
    setBedFloorId(floorId);
    setBedRoomId('');
    updateForm('bedId', '');
  };

  const onSelectRoom = (roomId: string) => {
    setBedRoomId(roomId);
    updateForm('bedId', '');
  };

  const fetchPatients = async (isPull = false) => {
    if (isPull) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const response = await api.get('/patients');
      setPatients(response.data?.data?.patients || []);
    } catch (err: any) {
      setError(
        err?.response?.data?.error?.message ||
          tr('Failed to load patients', 'Echec du chargement des patients'),
      );
    } finally {
      if (isPull) setRefreshing(false);
      else setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    if (!canManage) return;
    try {
      const response = await api.get('/patients/metadata');
      const data = response.data?.data || {};
      setMetadata({
        doctors: data.doctors || [],
        nurses: data.nurses || [],
        beds: data.beds || [],
      });
    } catch {
      // Keep metadata optional for manual id entry.
    }
  };

  useEffect(() => {
    void fetchPatients(false);
    void fetchMetadata();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManage]);

  const submitForm = async () => {
    if (!form.firstName.trim() || !form.lastName.trim() || !form.dateOfBirth.trim()) {
      Alert.alert(
        tr('Validation', 'Validation'),
        tr(
          'First name, last name, and date of birth are required.',
          'Le prenom, le nom et la date de naissance sont requis.',
        ),
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('firstName', form.firstName.trim());
      payload.append('lastName', form.lastName.trim());
      payload.append('dateOfBirth', form.dateOfBirth.trim());
      payload.append('gender', form.gender);
      payload.append('status', form.status);
      payload.append('bloodType', form.bloodType || '');
      payload.append('medicalHistory', form.medicalHistory || '');
      payload.append(
        'allergies',
        JSON.stringify(form.allergies.split(',').map((item) => item.trim()).filter(Boolean)),
      );
      payload.append('bedId', form.bedId || '');
      payload.append('assignedDoctorId', form.assignedDoctorId || '');
      payload.append(
        'assignedNurseIds',
        JSON.stringify(form.assignedNurseId ? [form.assignedNurseId] : []),
      );

      if (editingPatientId) {
        await api.put(`/patients/${editingPatientId}`, payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/patients', payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      resetModal();
      await fetchPatients(false);
    } catch (err: any) {
      Alert.alert(
        tr('Error', 'Erreur'),
        err?.response?.data?.error?.message ||
          tr('Failed to save patient', 'Echec de sauvegarde du patient'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const deletePatient = (patient: PatientItem) => {
    const patientId = getPatientId(patient);
    if (!patientId) return;
    Alert.alert(
      tr('Delete patient', 'Supprimer patient'),
      `${tr('Delete', 'Supprimer')} ${patient.firstName} ${patient.lastName} ?`,
      [
        { text: tr('Cancel', 'Annuler'), style: 'cancel' },
        {
          text: tr('Delete', 'Supprimer'),
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/patients/${patientId}`);
              await fetchPatients(false);
            } catch (err: any) {
              Alert.alert(
                tr('Error', 'Erreur'),
                err?.response?.data?.error?.message ||
                  tr('Failed to delete patient', 'Echec de suppression du patient'),
              );
            }
          },
        },
      ],
    );
  };

  const filteredPatients = patients.filter((item) => {
    if (statusFilter !== 'ALL') {
      const itemStatus = String(item.status || 'STABLE').toUpperCase();
      if (itemStatus !== statusFilter) return false;
    }
    if (!search.trim()) return true;
    const needle = search.toLowerCase();
    const id = (item._id || item.id || '').toLowerCase();
    return (
      item.firstName.toLowerCase().includes(needle) ||
      item.lastName.toLowerCase().includes(needle) ||
      id.includes(needle)
    );
  });

  return (
    <ScreenContainer
    
      title={tr('Patients', 'Patients')}
      subtitle={tr(
        `${patients.length} total`,
        `${patients.length} au total`,
      )}
      headerRight={
        canManage ? (
          <Pressable style={styles.addBtn} onPress={openCreate}>
            <MaterialCommunityIcons name="plus" size={22} color="#fff" />
          </Pressable>
        ) : undefined
      }
      refreshing={refreshing}
      onRefresh={() => void fetchPatients(true)}
            style={{     marginTop: StatusBar.currentHeight || 0,}}

    >
      <Input
        icon="magnify"
        value={search}
        onChangeText={setSearch}
        placeholder={tr('Search by name or id', 'Rechercher par nom ou id')}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {(['ALL', 'CRITICAL', 'MODERATE', 'STABLE', 'RECOVERING', 'DISCHARGED'] as const).map((value) => {
          const active = statusFilter === value;
          const accent =
            value === 'ALL'
              ? colors.primary
              : statusColors[value as keyof typeof statusColors] || colors.primary;
          return (
            <Pressable
              key={value}
              onPress={() => setStatusFilter(value)}
              style={[
                styles.filterChip,
                active && { borderColor: accent, backgroundColor: `${accent}1A` },
              ]}
            >
              <Text style={[styles.filterChipText, active && { color: accent }]}>
                {value === 'ALL' ? tr('All', 'Tous') : value}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.lg }} />
      ) : null}
      {error ? (
        <Card style={styles.errorCard} elevated={false}>
          <Text style={styles.errorText}>{error}</Text>
        </Card>
      ) : null}

      <FlatList
        data={filteredPatients}
        keyExtractor={(item) => item._id || item.id || `${item.firstName}-${item.lastName}`}
        scrollEnabled={false}
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              icon="account-search-outline"
              title={tr('No patients found', 'Aucun patient trouve')}
              message={tr('Try a different search or add a new patient.', 'Essayez une autre recherche ou ajoutez un patient.')}
            />
          ) : null
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        renderItem={({ item }) => {
          const status = String(item.status || 'STABLE').toUpperCase();
          const accent = statusColors[status as keyof typeof statusColors] || colors.primary;
          const fullName = `${item.firstName} ${item.lastName}`;
          return (
            <Card padded={false} accentColor={accent}>
              <Pressable
                onPress={() =>
                  navigation.navigate('PatientDetail', { patientId: item._id || item.id || '' })
                }
                style={styles.cardInner}
              >
                <Avatar
                  name={fullName}
                  size={48}
                  color={accent}
                  uri={normalizeMediaUrl(item.profilePicture)}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={1}>
                    {fullName}
                  </Text>
                  <View style={styles.metaRow}>
                    <StatusBadge status={status} size="sm" />
                    {item.bed?.bedNumber ? (
                      <View style={styles.bedChip}>
                        <MaterialCommunityIcons name="bed" size={12} color={colors.textMuted} />
                        <Text style={styles.bedChipText}>{item.bed.bedNumber}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSubtle} />
              </Pressable>

              {canManage ? (
                <View style={styles.itemActionRow}>
                  <Pressable style={styles.iconBtn} onPress={() => openEdit(item)}>
                    <MaterialCommunityIcons name="pencil-outline" size={15} color={colors.primaryDark} />
                    <Text style={styles.iconBtnText}>{tr('Edit', 'Modifier')}</Text>
                  </Pressable>
                  <Pressable style={styles.iconBtnDanger} onPress={() => deletePatient(item)}>
                    <MaterialCommunityIcons name="trash-can-outline" size={15} color={colors.danger} />
                    <Text style={styles.iconBtnDangerText}>{tr('Delete', 'Supprimer')}</Text>
                  </Pressable>
                </View>
              ) : null}
            </Card>
          );
        }}
      />

      {/* Create / edit modal */}
      <Modal visible={isModalVisible} animationType="slide" onRequestClose={resetModal}>
        <View style={styles.modalRoot}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingPatientId ? tr('Edit Patient', 'Modifier patient') : tr('Create Patient', 'Creer patient')}
            </Text>
            <Pressable style={styles.closeBtn} onPress={resetModal} hitSlop={8}>
              <MaterialCommunityIcons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.modalForm}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.formRow}>
              <View style={{ flex: 1 }}>
                <Input
                  label={tr('First name', 'Prenom')}
                  value={form.firstName}
                  onChangeText={(value) => updateForm('firstName', value)}
                  placeholder="John"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Input
                  label={tr('Last name', 'Nom')}
                  value={form.lastName}
                  onChangeText={(value) => updateForm('lastName', value)}
                  placeholder="Doe"
                />
              </View>
            </View>

            <Input
              label={tr('Date of birth', 'Date de naissance')}
              icon="calendar"
              value={form.dateOfBirth}
              onChangeText={(value) => updateForm('dateOfBirth', value)}
              placeholder="YYYY-MM-DD"
            />

            <Text style={styles.fieldLabel}>{tr('Gender', 'Genre')}</Text>
            <View style={styles.segmentRow}>
              {(['MALE', 'FEMALE', 'OTHER'] as const).map((g) => (
                <Pressable
                  key={g}
                  onPress={() => updateForm('gender', g)}
                  style={[styles.segmentBtn, form.gender === g && styles.segmentBtnActive]}
                >
                  <Text style={form.gender === g ? styles.segmentTextActive : styles.segmentText}>{g}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.fieldLabel}>{tr('Status', 'Statut')}</Text>
            <View style={styles.segmentWrap}>
              {(['CRITICAL', 'MODERATE', 'STABLE', 'RECOVERING', 'DISCHARGED'] as const).map((value) => (
                <Pressable
                  key={value}
                  onPress={() => updateForm('status', value)}
                  style={[styles.segmentBtn, form.status === value && styles.segmentBtnActive]}
                >
                  <Text style={form.status === value ? styles.segmentTextActive : styles.segmentText}>
                    {value}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Input
              label={tr('Blood type', 'Groupe sanguin')}
              icon="water"
              value={form.bloodType}
              onChangeText={(value) => updateForm('bloodType', value)}
              placeholder="A+"
            />
            <Input
              label={tr('Medical history', 'Historique medical')}
              value={form.medicalHistory}
              onChangeText={(value) => updateForm('medicalHistory', value)}
              placeholder="..."
              multiline
              style={styles.multiline}
            />
            <Input
              label={tr('Allergies (comma separated)', 'Allergies (separees par virgules)')}
              value={form.allergies}
              onChangeText={(value) => updateForm('allergies', value)}
              placeholder="Penicillin, Latex"
            />

            <Select
              label={tr('Assigned doctor', 'Medecin assigne')}
              icon="stethoscope"
              value={form.assignedDoctorId}
              placeholder={tr('Select a doctor', 'Choisir un medecin')}
              onChange={(value) => updateForm('assignedDoctorId', value)}
              options={[
                { value: '', label: tr('None', 'Aucun') },
                ...metadata.doctors.map((doctor) => ({
                  value: doctor._id,
                  label:
                    `${tr('Dr.', 'Dr.')} ${doctor.firstName} ${doctor.lastName}` +
                    (doctor.specialization ? ` · ${doctor.specialization}` : ''),
                })),
              ]}
            />

            <Select
              label={tr('Assigned nurse', 'Infirmier assigne')}
              icon="account-heart-outline"
              value={form.assignedNurseId}
              placeholder={tr('Select a nurse', 'Choisir un infirmier')}
              onChange={(value) => updateForm('assignedNurseId', value)}
              options={[
                { value: '', label: tr('None', 'Aucun') },
                ...metadata.nurses.map((nurse) => ({
                  value: nurse._id,
                  label:
                    `${nurse.firstName} ${nurse.lastName}` + (nurse.shift ? ` · ${nurse.shift}` : ''),
                })),
              ]}
            />

            <Text style={styles.fieldLabel}>{tr('Bed', 'Lit')}</Text>
            <Select
              icon="layers-outline"
              value={bedFloorId}
              placeholder={tr('Select a floor', 'Choisir un etage')}
              onChange={onSelectFloor}
              options={floorOptions}
            />
            <Select
              icon="door"
              value={bedRoomId}
              placeholder={
                bedFloorId
                  ? tr('Select a room', 'Choisir une chambre')
                  : tr('Pick a floor first', "Choisir d'abord un etage")
              }
              disabled={!bedFloorId}
              onChange={onSelectRoom}
              options={roomOptions}
            />
            <Select
              icon="bed"
              value={form.bedId}
              placeholder={
                bedRoomId
                  ? tr('Select a bed', 'Choisir un lit')
                  : tr('Pick a room first', "Choisir d'abord une chambre")
              }
              disabled={!bedRoomId}
              onChange={(value) => updateForm('bedId', value)}
              options={bedOptions}
            />

            <View style={styles.modalActionRow}>
              <View style={{ flex: 1 }}>
                <Button
                  label={tr('Cancel', 'Annuler')}
                  variant="outline"
                  fullWidth
                  onPress={resetModal}
                  disabled={isSubmitting}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label={editingPatientId ? tr('Update', 'Mettre a jour') : tr('Create', 'Creer')}
                  fullWidth
                  loading={isSubmitting}
                  onPress={() => void submitForm()}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.primary,
  },
  filterRow: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.sm },
  filterChip: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  filterChipText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  errorCard: { backgroundColor: colors.dangerSoft, borderColor: colors.dangerSoft },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '500' },
  cardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  name: { ...typography.h3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 6 },
  bedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  bedChipText: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  itemActionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  iconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  iconBtnText: { color: colors.primaryDark, fontSize: 12.5, fontWeight: '700' },
  iconBtnDanger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.sm,
    backgroundColor: colors.dangerSoft,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  iconBtnDangerText: { color: colors.danger, fontSize: 12.5, fontWeight: '700' },

  // Modal
  modalRoot: { flex: 1, backgroundColor: colors.background },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop:7,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: { ...typography.h2 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalForm: { gap: spacing.md, padding: spacing.lg, paddingBottom: 48 },
  formRow: { flexDirection: 'row', gap: spacing.md },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  fieldLabel: { ...typography.callout, color: colors.textSecondary, marginTop: spacing.xs },
  segmentRow: { flexDirection: 'row', gap: spacing.sm },
  segmentWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  segmentBtn: {
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  segmentBtnActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  segmentText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  segmentTextActive: { color: colors.primaryDark, fontSize: 12, fontWeight: '700' },
  modalActionRow: { marginTop: spacing.md, flexDirection: 'row', gap: spacing.md },
});
