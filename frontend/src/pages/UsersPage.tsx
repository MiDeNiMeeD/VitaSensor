import { useEffect, useState, ChangeEvent, FormEvent } from 'react';
import { UserCog, Stethoscope, Users, UserCheck, UserPlus, Trash2, Pencil, X, Search } from 'lucide-react';
import StatsCard from '../components/dashboard/StatsCard';
import api from '../lib/api';
import { resolveMediaUrl } from '../lib/media';
import toast from 'react-hot-toast';
import { useLanguageStore } from '../store/languageStore';

interface DirectoryUser {
  _id?: string;
  id?: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  profilePicture?: string;
  role: 'ADMIN' | 'DOCTOR' | 'NURSE';
  isActive?: boolean;
  specialization?: string;
  licenseNumber?: string;
  shift?: string;
  certificationLevel?: string;
  department?: string;
}

interface DashboardStats {
  patients: {
    total: number;
    active: number;
    critical: number;
  };
  alerts: {
    active: number;
    critical: number;
  };
  beds: {
    total: number;
    occupied: number;
    available: number;
    occupancyRate: number;
  };
}

interface FormData {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  password?: string;
  role: 'ADMIN' | 'DOCTOR' | 'NURSE';
  specialization?: string;
  licenseNumber?: string;
  shift?: string;
  certificationLevel?: string;
  department?: string;
}

const initialFormState: FormData = {
  email: '',
  firstName: '',
  lastName: '',
  phone: '',
  password: '',
  role: 'DOCTOR',
  specialization: '',
  licenseNumber: '',
  shift: 'DAY',
  certificationLevel: '',
  department: '',
};

export default function UsersPage() {
  const language = useLanguageStore((state) => state.language);
  const tr = (en: string, fr: string) => (language === 'fr' ? fr : en);
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<DirectoryUser | null>(null);
  const [formData, setFormData] = useState<FormData>(initialFormState);
  const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState('');
  const [removeProfilePicture, setRemoveProfilePicture] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'DOCTOR' | 'NURSE'>('ALL');

  const getInitials = (firstName?: string, lastName?: string) =>
    `${(firstName || '').charAt(0)}${(lastName || '').charAt(0)}`.toUpperCase() || 'U';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [usersRes, statsRes] = await Promise.all([
        api.get('/users'),
        api.get('/dashboard/stats'),
      ]);
      setUsers(usersRes.data.data.users || []);
      setStats(statsRes.data.data);
    } catch (error) {
      console.error('Failed to load data');
      toast.error(tr('Failed to load data', 'Echec du chargement des donnees'));
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (user?: DirectoryUser) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone || '',
        role: user.role,
        specialization: user.specialization || '',
        licenseNumber: user.licenseNumber || '',
        shift: user.shift || 'DAY',
        certificationLevel: user.certificationLevel || '',
        department: user.department || '',
      });
      setProfilePicturePreview(resolveMediaUrl(user.profilePicture));
    } else {
      setEditingUser(null);
      setFormData(initialFormState);
      setProfilePicturePreview('');
    }
    setProfilePictureFile(null);
    setRemoveProfilePicture(false);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setFormData(initialFormState);
    setProfilePictureFile(null);
    setProfilePicturePreview('');
    setRemoveProfilePicture(false);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleProfilePictureChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setProfilePictureFile(file);
    setRemoveProfilePicture(false);

    if (file) {
      setProfilePicturePreview(URL.createObjectURL(file));
      return;
    }

    if (editingUser?.profilePicture) {
      setProfilePicturePreview(resolveMediaUrl(editingUser.profilePicture));
      return;
    }

    setProfilePicturePreview('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    if (!formData.email || !formData.firstName || !formData.lastName) {
      toast.error(tr('Please fill in required fields', 'Veuillez remplir les champs obligatoires'));
      return;
    }

    try {
      setSubmitting(true);

      const payload = new FormData();
      payload.append('email', formData.email);
      payload.append('firstName', formData.firstName);
      payload.append('lastName', formData.lastName);
      payload.append('phone', formData.phone || '');
      payload.append('role', formData.role);
      payload.append('specialization', formData.specialization || '');
      payload.append('licenseNumber', formData.licenseNumber || '');
      payload.append('shift', formData.shift || 'DAY');
      payload.append('certificationLevel', formData.certificationLevel || '');
      payload.append('department', formData.department || '');

      if (profilePictureFile) {
        payload.append('profilePicture', profilePictureFile);
      } else if (editingUser && removeProfilePicture) {
        payload.append('removeProfilePicture', 'true');
      }
      
      if (editingUser) {
        await api.put(`/users/${editingUser._id || editingUser.id}`, payload);
        toast.success(tr('User updated successfully', 'Utilisateur mis a jour avec succes'));
      } else {
        if (!formData.password) {
          toast.error(tr('Password is required for new user', 'Le mot de passe est requis pour un nouvel utilisateur'));
          return;
        }
        payload.append('password', formData.password);
        await api.post('/auth/register', payload);
        toast.success(tr('User created successfully', 'Utilisateur cree avec succes'));
      }
      
      await fetchData();
      handleCloseModal();
    } catch (error: any) {
      const message = error.response?.data?.error?.message || tr('Failed to save user', 'Echec de sauvegarde de utilisateur');
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm(tr('Are you sure you want to delete this user?', 'Voulez-vous vraiment supprimer cet utilisateur ?'))) {
      return;
    }

    try {
      await api.delete(`/users/${userId}`);
      toast.success(tr('User deleted successfully', 'Utilisateur supprime avec succes'));
      await fetchData();
    } catch (error: any) {
      const message = error.response?.data?.error?.message || tr('Failed to delete user', 'Echec de suppression de utilisateur');
      toast.error(message);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="h-10 w-64 skeleton rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 skeleton rounded-2xl" />
          ))}
        </div>
        <div className="h-96 skeleton rounded-2xl" />
      </div>
    );
  }

  const totalUsers = users.filter((u) => u.role !== 'ADMIN').length;
  const doctorCount = users.filter((user) => user.role === 'DOCTOR').length;
  const nurseCount = users.filter((user) => user.role === 'NURSE').length;

  // Filter users excluding admins
  const filteredUsers = users.filter((user) => {
    // Exclude admin users from display
    if (user.role === 'ADMIN') return false;

    // Apply role filter
    if (roleFilter !== 'ALL' && user.role !== roleFilter) return false;

    // Apply search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const matchesName =
        user.firstName.toLowerCase().includes(searchLower) ||
        user.lastName.toLowerCase().includes(searchLower);
      const matchesEmail = user.email.toLowerCase().includes(searchLower);
      const matchesPhone = user.phone?.toLowerCase().includes(searchLower);

      return matchesName || matchesEmail || matchesPhone;
    }

    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
            <UserCog className="w-6 h-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">{tr('User Management', 'Gestion des utilisateurs')}</h1>
            <p className="muted mt-1">{tr('Manage doctors, nurses, and admins', 'Gerer les medecins, infirmiers et administrateurs')}</p>
          </div>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="btn btn-primary"
        >
          <UserPlus className="w-5 h-5" />
          {tr('Add User', 'Ajouter utilisateur')}
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title={tr('Total Staff', 'Personnel total')}
          value={totalUsers}
          subtitle={tr('Doctors & Nurses', 'Medecins & infirmiers')}
          icon={Users}
          color="blue"
        />
        <StatsCard
          title={tr('Total Patients', 'Total patients')}
          value={stats?.patients.total || 0}
          subtitle={tr(`${stats?.patients.active || 0} active`, `${stats?.patients.active || 0} actifs`)}
          icon={Users}
          color="green"
        />
        <StatsCard
          title={tr('Doctors', 'Medecins')}
          value={doctorCount}
          subtitle={tr('Medical staff', 'Personnel medical')}
          icon={Stethoscope}
          color="blue"
        />
        <StatsCard
          title={tr('Nurses', 'Infirmiers')}
          value={nurseCount}
          subtitle={tr('Care team', 'Equipe de soins')}
          icon={UserCheck}
          color="purple"
        />
      </div>

      {/* Users Table */}
      <div className="space-y-4">
        {/* Search and Filter Controls */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="flex-1 relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder={tr('Search by name, email, or phone...', 'Rechercher par nom, email ou telephone...')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'ALL' | 'DOCTOR' | 'NURSE')}
            className="input w-full sm:w-auto whitespace-nowrap"
          >
            <option value="ALL">{tr('All Roles', 'Tous les roles')}</option>
            <option value="DOCTOR">{tr('Doctors', 'Medecins')}</option>
            <option value="NURSE">{tr('Nurses', 'Infirmiers')}</option>
          </select>
        </div>

        <div className="surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{tr('Name', 'Nom')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{tr('Email', 'Email')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{tr('Role', 'Role')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{tr('Phone', 'Telephone')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{tr('Department', 'Departement')}</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">{tr('Actions', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                          <Users className="w-6 h-6" />
                        </span>
                        <p className="muted">
                          {searchTerm || roleFilter !== 'ALL'
                            ? tr('No users match your search or filter', 'Aucun utilisateur ne correspond a votre recherche ou filtre')
                            : tr('No users found', 'Aucun utilisateur trouve')}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user._id || user.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {user.profilePicture ? (
                            <img
                              src={resolveMediaUrl(user.profilePicture)}
                              alt={`${user.firstName} ${user.lastName}`}
                              className="h-9 w-9 rounded-full object-cover border border-gray-200"
                            />
                          ) : (
                            <div className="h-9 w-9 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-semibold">
                              {getInitials(user.firstName, user.lastName)}
                            </div>
                          )}
                          <span className="font-medium text-gray-900">
                            {user.firstName} {user.lastName}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{user.email}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`badge ${user.role === 'DOCTOR' ? 'badge-success' : 'badge-warning'}`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{user.phone || '-'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{user.department || '-'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenModal(user)}
                            className="icon-button"
                            title={tr('Edit', 'Modifier')}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user._id || user.id || '')}
                            className="icon-button text-danger-600 hover:text-danger-700"
                            title={tr('Delete', 'Supprimer')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-popover animate-scale-in max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-slate-800">
              <h2 className="text-lg font-bold tracking-tight text-gray-900">
                {editingUser ? 'Edit User' : 'Add New User'}
                {editingUser ? tr('Edit User', 'Modifier utilisateur') : tr('Add New User', 'Ajouter utilisateur')}
              </h2>
              <button
                onClick={handleCloseModal}
                className="icon-button"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">
                  {tr('Email', 'Email')} *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled={!!editingUser}
                  autoComplete="off"
                  className="input disabled:bg-gray-100 disabled:cursor-not-allowed"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">
                    {tr('First Name', 'Prenom')} *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">
                    {tr('Last Name', 'Nom')} *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className="input"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label">
                  {tr('Phone', 'Telephone')}
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="input"
                />
              </div>

              <div className="space-y-2">
                <label className="label">
                  {tr('Profile Picture', 'Photo de profil')}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleProfilePictureChange}
                  className="input file:mr-3 file:rounded-lg file:border-0 file:bg-primary-50 file:px-3 file:py-1 file:text-sm file:font-medium file:text-primary-700"
                />
                {profilePicturePreview && !removeProfilePicture && (
                  <img
                    src={profilePicturePreview}
                    alt="Profile preview"
                    className="h-16 w-16 rounded-full object-cover border border-gray-200"
                  />
                )}
                {editingUser && (
                  <label className="inline-flex items-center gap-2 text-sm text-gray-600">
                    <input
                      type="checkbox"
                      checked={removeProfilePicture}
                      onChange={(event) => setRemoveProfilePicture(event.target.checked)}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    {tr('Remove current picture', 'Supprimer la photo actuelle')}
                  </label>
                )}
              </div>

              <div>
                <label className="label">
                  {tr('Role', 'Role')} *
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="input"
                  required
                >
                  <option value="DOCTOR">{tr('Doctor', 'Medecin')}</option>
                  <option value="NURSE">{tr('Nurse', 'Infirmier')}</option>
                 
                </select>
              </div>

              {formData.role === 'DOCTOR' && (
                <>
                  <div>
                    <label className="label">
                      {tr('Specialization', 'Specialite')}
                    </label>
                    <input
                      type="text"
                      name="specialization"
                      value={formData.specialization || ''}
                      onChange={handleInputChange}
                      placeholder={tr('e.g., Cardiology', 'ex: Cardiologie')}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">
                      {tr('License Number', 'Numero de licence')}
                    </label>
                    <input
                      type="text"
                      name="licenseNumber"
                      value={formData.licenseNumber || ''}
                      onChange={handleInputChange}
                      className="input"
                    />
                  </div>
                </>
              )}

              {formData.role === 'NURSE' && (
                <>
                  <div>
                    <label className="label">
                      {tr('Shift', 'Service')}
                    </label>
                    <select
                      name="shift"
                      value={formData.shift || 'DAY'}
                      onChange={handleInputChange}
                      className="input"
                    >
                      <option value="DAY">{tr('Day', 'Jour')}</option>
                      <option value="NIGHT">{tr('Night', 'Nuit')}</option>
                      <option value="EVENING">{tr('Evening', 'Soir')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">
                      {tr('Certification Level', 'Niveau de certification')}
                    </label>
                    <input
                      type="text"
                      name="certificationLevel"
                      value={formData.certificationLevel || ''}
                      onChange={handleInputChange}
                      placeholder={tr('e.g., RN, LPN', 'ex: RN, LPN')}
                      className="input"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="label">
                  {tr('Department', 'Departement')}
                </label>
                <input
                  type="text"
                  name="department"
                  value={formData.department || ''}
                  onChange={handleInputChange}
                  placeholder={tr('e.g., Emergency, ICU', 'ex: Urgence, ICU')}
                  className="input"
                />
              </div>

              {!editingUser && (
                <div>
                  <label className="label">
                    {tr('Password', 'Mot de passe')} *
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password || ''}
                    onChange={handleInputChange}
                    autoComplete="new-password"
                    className="input"
                    required={!editingUser}
                  />
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="btn btn-secondary flex-1"
                >
                  {tr('Cancel', 'Annuler')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary flex-1"
                >
                  {submitting ? tr('Saving...', 'Enregistrement...') : editingUser ? tr('Update', 'Mettre a jour') : tr('Create', 'Creer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
