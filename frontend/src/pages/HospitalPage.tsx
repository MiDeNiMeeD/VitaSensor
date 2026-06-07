import { useEffect, useState, FormEvent } from 'react';
import { Building2, Bed, BedDouble, DoorOpen, Activity, Plus, Trash2, Pencil, X, Search } from 'lucide-react';
import StatsCard from '../components/dashboard/StatsCard';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { useLanguageStore } from '../store/languageStore';

interface BedStats {
  total: number;
  occupied: number;
  available: number;
  occupancyRate: number;
}

interface Floor {
  _id: string;
  floorNumber: number;
  name: string;
  description?: string;
  rooms: Room[];
  createdBy: any;
}

interface Room {
  _id: string;
  roomNumber: string;
  name?: string;
  type: 'ICU' | 'GENERAL' | 'EMERGENCY' | 'SURGERY' | 'ISOLATION';
  capacity: number;
  floor: any;
  beds: Bed[];
}

interface Bed {
  _id: string;
  bedNumber: string;
  status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'RESERVED';
  room: any;
  patient?: any;
}

type ModalType = 'floor' | 'room' | 'bed' | null;

const ITEMS_PER_PAGE = 5;

export default function HospitalPage() {
  const language = useLanguageStore((state) => state.language);
  const tr = (en: string, fr: string) => (language === 'fr' ? fr : en);
  const [bedStats, setBedStats] = useState<BedStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  
  // Floor pagination and search
  const [floorCurrentPage, setFloorCurrentPage] = useState(1);
  const [floorSearch, setFloorSearch] = useState('');
  const [floorTypeFilter, setFloorTypeFilter] = useState<'ALL' | 'EMPTY' | 'FULL'>('ALL');
  
  // Room pagination and search
  const [roomCurrentPage, setRoomCurrentPage] = useState(1);
  const [roomSearch, setRoomSearch] = useState('');
  const [roomTypeFilter, setRoomTypeFilter] = useState<'ALL' | 'ICU' | 'GENERAL' | 'EMERGENCY' | 'SURGERY' | 'ISOLATION'>('ALL');
  
  // Bed pagination and search
  const [bedCurrentPage, setBedCurrentPage] = useState(1);
  const [bedSearch, setBedSearch] = useState('');
  const [bedStatusFilter, setBedStatusFilter] = useState<'ALL' | 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'RESERVED'>('ALL');
  
  const [modalType, setModalType] = useState<ModalType>(null);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [floorForm, setFloorForm] = useState({ floorNumber: '', name: '', description: '' });
  const [roomForm, setRoomForm] = useState({ roomNumber: '', name: '', type: 'GENERAL', capacity: '', floor: '' });
  const [bedForm, setBedForm] = useState({ bedNumber: '', status: 'AVAILABLE', room: '' });

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [statsRes, floorsRes, roomsRes, bedsRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/hospital/floors'),
        api.get('/hospital/rooms'),
        api.get('/hospital/beds'),
      ]);
      setBedStats(statsRes.data.data.beds);
      setFloors(floorsRes.data.data.floors || []);
      setRooms(roomsRes.data.data.rooms || []);
      setBeds(bedsRes.data.data.beds || []);
    } catch (error) {
      console.error('Failed to load data');
      toast.error(tr('Failed to load hospital data', 'Echec du chargement des donnees de hopital'));
    } finally {
      setLoading(false);
    }
  };

  // Floor handlers
  const handleOpenFloorModal = (floor?: Floor) => {
    if (floor) {
      setEditingItem(floor);
      setFloorForm({ floorNumber: String(floor.floorNumber), name: floor.name, description: floor.description || '' });
    } else {
      setEditingItem(null);
      setFloorForm({ floorNumber: '', name: '', description: '' });
    }
    setModalType('floor');
  };

  const handleSubmitFloor = async (e: FormEvent) => {
    e.preventDefault();
    if (!floorForm.floorNumber || !floorForm.name) {
      toast.error(tr('Floor number and name are required', 'Numero et nom de l etage sont requis'));
      return;
    }

    try {
      setSubmitting(true);
      if (editingItem) {
        await api.put(`/hospital/floors/${editingItem._id}`, { name: floorForm.name, description: floorForm.description });
        toast.success(tr('Floor updated', 'Etage mis a jour'));
      } else {
        await api.post('/hospital/floors', floorForm);
        toast.success(tr('Floor created', 'Etage cree'));
      }
      await fetchAllData();
      setModalType(null);
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || tr('Failed to save floor', 'Echec de sauvegarde de etage'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteFloor = async (id: string) => {
    if (!confirm(tr('Delete this floor?', 'Supprimer cet etage ?'))) return;
    try {
      await api.delete(`/hospital/floors/${id}`);
      toast.success(tr('Floor deleted', 'Etage supprime'));
      await fetchAllData();
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || tr('Failed to delete floor', 'Echec de suppression de etage'));
    }
  };

  // Room handlers
  const handleOpenRoomModal = (room?: Room) => {
    if (room) {
      setEditingItem(room);
      setRoomForm({ roomNumber: room.roomNumber, name: room.name || '', type: room.type, capacity: String(room.capacity), floor: room.floor?._id || '' });
    } else {
      setEditingItem(null);
      setRoomForm({ roomNumber: '', name: '', type: 'GENERAL', capacity: '', floor: '' });
    }
    setModalType('room');
  };

  const handleSubmitRoom = async (e: FormEvent) => {
    e.preventDefault();
    if (!roomForm.roomNumber || !roomForm.type || !roomForm.capacity || !roomForm.floor) {
      toast.error(tr('All fields are required', 'Tous les champs sont requis'));
      return;
    }

    try {
      setSubmitting(true);
      if (editingItem) {
        await api.put(`/hospital/rooms/${editingItem._id}`, { ...roomForm, capacity: Number(roomForm.capacity) });
        toast.success(tr('Room updated', 'Salle mise a jour'));
      } else {
        await api.post('/hospital/rooms', { ...roomForm, capacity: Number(roomForm.capacity) });
        toast.success(tr('Room created', 'Salle creee'));
      }
      await fetchAllData();
      setModalType(null);
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || tr('Failed to save room', 'Echec de sauvegarde de salle'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRoom = async (id: string) => {
    if (!confirm(tr('Delete this room?', 'Supprimer cette salle ?'))) return;
    try {
      await api.delete(`/hospital/rooms/${id}`);
      toast.success(tr('Room deleted', 'Salle supprimee'));
      await fetchAllData();
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || tr('Failed to delete room', 'Echec de suppression de salle'));
    }
  };

  // Bed handlers
  const handleOpenBedModal = (bed?: Bed) => {
    if (bed) {
      setEditingItem(bed);
      setBedForm({ bedNumber: bed.bedNumber, status: bed.status, room: bed.room?._id || '' });
    } else {
      setEditingItem(null);
      setBedForm({ bedNumber: '', status: 'AVAILABLE', room: '' });
    }
    setModalType('bed');
  };

  const handleSubmitBed = async (e: FormEvent) => {
    e.preventDefault();
    if (!bedForm.bedNumber || !bedForm.room) {
      toast.error(tr('Bed number and room are required', 'Numero du lit et salle sont requis'));
      return;
    }

    try {
      setSubmitting(true);
      if (editingItem) {
        await api.put(`/hospital/beds/${editingItem._id}`, { status: bedForm.status });
        toast.success(tr('Bed updated', 'Lit mis a jour'));
      } else {
        await api.post('/hospital/beds', bedForm);
        toast.success(tr('Bed created', 'Lit cree'));
      }
      await fetchAllData();
      setModalType(null);
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || tr('Failed to save bed', 'Echec de sauvegarde du lit'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBed = async (id: string) => {
    if (!confirm(tr('Delete this bed?', 'Supprimer ce lit ?'))) return;
    try {
      await api.delete(`/hospital/beds/${id}`);
      toast.success(tr('Bed deleted', 'Lit supprime'));
      await fetchAllData();
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || tr('Failed to delete bed', 'Echec de suppression du lit'));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-gray-200 border-t-primary-600 dark:border-slate-700 dark:border-t-primary-400"></div>
      </div>
    );
  }

  const totalBeds = bedStats?.total ?? 0;
  const occupiedBeds = bedStats?.occupied ?? 0;
  const availableBeds = bedStats?.available ?? Math.max(totalBeds - occupiedBeds, 0);
  const occupancyRate = bedStats?.occupancyRate ?? 0;

  // Floor filtering and pagination
  const filteredFloors = floors.filter(f => {
    const matchesSearch = f.name.toLowerCase().includes(floorSearch.toLowerCase()) || String(f.floorNumber).includes(floorSearch);
    const matchesFilter = 
      floorTypeFilter === 'ALL' ? true :
      floorTypeFilter === 'EMPTY' ? (f.rooms?.length ?? 0) === 0 :
      floorTypeFilter === 'FULL' ? (f.rooms?.length ?? 0) > 0 :
      true;
    return matchesSearch && matchesFilter;
  });
  const floorPages = Math.ceil(filteredFloors.length / ITEMS_PER_PAGE);
  const paginatedFloors = filteredFloors.slice(
    (floorCurrentPage - 1) * ITEMS_PER_PAGE,
    floorCurrentPage * ITEMS_PER_PAGE
  );

  // Room filtering and pagination
  const filteredRooms = rooms.filter(r => {
    const matchesSearch = r.roomNumber.toLowerCase().includes(roomSearch.toLowerCase()) || 
                         r.name?.toLowerCase().includes(roomSearch.toLowerCase());
    const matchesFilter = roomTypeFilter === 'ALL' ? true : r.type === roomTypeFilter;
    return matchesSearch && matchesFilter;
  });
  const roomPages = Math.ceil(filteredRooms.length / ITEMS_PER_PAGE);
  const paginatedRooms = filteredRooms.slice(
    (roomCurrentPage - 1) * ITEMS_PER_PAGE,
    roomCurrentPage * ITEMS_PER_PAGE
  );

  // Bed filtering and pagination
  const filteredBeds = beds.filter(b => {
    const matchesSearch = b.bedNumber.toLowerCase().includes(bedSearch.toLowerCase());
    const matchesFilter = bedStatusFilter === 'ALL' ? true : b.status === bedStatusFilter;
    return matchesSearch && matchesFilter;
  });
  const bedPages = Math.ceil(filteredBeds.length / ITEMS_PER_PAGE);
  const paginatedBeds = filteredBeds.slice(
    (bedCurrentPage - 1) * ITEMS_PER_PAGE,
    bedCurrentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="hidden text-2xl font-bold tracking-tight text-gray-900">Hospital Management</h1>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">{tr('Hospital Management', 'Gestion de hopital')}</h1>
            <p className="muted mt-1">{tr('Manage floors, rooms, and beds', 'Gerer les etages, salles et lits')}</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title={tr('Total Beds', 'Total lits')}
          value={totalBeds}
          subtitle={tr('Facility capacity', 'Capacite de etablissement')}
          icon={Bed}
          color="blue"
        />
        <StatsCard
          title={tr('Occupied Beds', 'Lits occupes')}
          value={occupiedBeds}
          subtitle={tr('Currently in use', 'Actuellement utilises')}
          icon={Activity}
          color="red"
        />
        <StatsCard
          title={tr('Available Beds', 'Lits disponibles')}
          value={availableBeds}
          subtitle={tr('Ready for admission', 'Prets pour admission')}
          icon={Plus}
          color="green"
        />
        <StatsCard
          title={tr('Occupancy Rate', 'Taux occupation')}
          value={`${occupancyRate}%`}
          subtitle={tr(`${occupiedBeds} of ${totalBeds}`, `${occupiedBeds} sur ${totalBeds}`)}
          icon={Building2}
          color="orange"
        />
      </div>

      {/* Floors Section */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h3 className="section-title flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            {tr('Floors', 'Etages')}
            <span className="badge badge-neutral ml-1">{filteredFloors.length}</span>
          </h3>
          <button
            onClick={() => handleOpenFloorModal()}
            className="btn btn-primary btn-sm"
          >
            <Plus className="w-4 h-4" /> {tr('Add Floor', 'Ajouter etage')}
          </button>
        </div>

        {/* Search and Filter */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder={tr('Search floors...', 'Rechercher des etages...')}
              value={floorSearch}
              onChange={(e) => {
                setFloorSearch(e.target.value);
                setFloorCurrentPage(1);
              }}
              className="input pl-9"
            />
          </div>
          <select
            value={floorTypeFilter}
            onChange={(e) => {
              setFloorTypeFilter(e.target.value as any);
              setFloorCurrentPage(1);
            }}
            className="input sm:w-48"
          >
            <option value="ALL">{tr('All Floors', 'Tous les etages')}</option>
            <option value="EMPTY">{tr('Empty', 'Vides')}</option>
            <option value="FULL">{tr('With Rooms', 'Avec salles')}</option>
          </select>
        </div>

        <div className="overflow-x-auto -mx-6 px-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-slate-800">
                <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Floor #', 'Etage #')}</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Name', 'Nom')}</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Rooms', 'Salles')}</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Actions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {paginatedFloors.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center gap-2 text-gray-400 dark:text-slate-500">
                    <Building2 className="w-8 h-8" />
                    <span className="text-sm">{tr('No floors found', 'Aucun etage trouve')}</span>
                  </div>
                </td></tr>
              ) : (
                paginatedFloors.map(floor => (
                  <tr key={floor._id} className="hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors">
                    <td className="px-4 py-3">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-sm font-semibold text-primary-700 dark:bg-primary-500/10 dark:text-primary-300">{floor.floorNumber}</span>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-slate-100">{floor.name}</td>
                    <td className="px-4 py-3">
                      <span className="badge badge-neutral"><DoorOpen className="w-3.5 h-3.5" /> {floor.rooms?.length || 0}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => handleOpenFloorModal(floor)} className="icon-button h-8 w-8" title={tr('Edit', 'Modifier')}><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => handleDeleteFloor(floor._id)} className="icon-button h-8 w-8 hover:bg-danger-50 hover:text-danger-600 dark:hover:bg-danger-500/10" title={tr('Delete', 'Supprimer')}><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {floorPages > 1 && (
          <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-slate-800">
            <p className="muted">{tr('Page', 'Page')} {floorCurrentPage} {tr('of', 'sur')} {floorPages}</p>
            <div className="flex gap-2">
              <button
                onClick={() => setFloorCurrentPage(p => Math.max(1, p - 1))}
                disabled={floorCurrentPage === 1}
                className="btn btn-secondary btn-sm"
              >
                {tr('Previous', 'Precedent')}
              </button>
              <button
                onClick={() => setFloorCurrentPage(p => Math.min(floorPages, p + 1))}
                disabled={floorCurrentPage === floorPages}
                className="btn btn-secondary btn-sm"
              >
                {tr('Next', 'Suivant')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Rooms Section */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h3 className="section-title flex items-center gap-2">
            <DoorOpen className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            {tr('Rooms', 'Salles')}
            <span className="badge badge-neutral ml-1">{filteredRooms.length}</span>
          </h3>
          <button
            onClick={() => handleOpenRoomModal()}
            className="btn btn-primary btn-sm"
          >
            <Plus className="w-4 h-4" /> {tr('Add Room', 'Ajouter salle')}
          </button>
        </div>

        {/* Search and Filter */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder={tr('Search rooms...', 'Rechercher des salles...')}
              value={roomSearch}
              onChange={(e) => {
                setRoomSearch(e.target.value);
                setRoomCurrentPage(1);
              }}
              className="input pl-9"
            />
          </div>
          <select
            value={roomTypeFilter}
            onChange={(e) => {
              setRoomTypeFilter(e.target.value as any);
              setRoomCurrentPage(1);
            }}
            className="input sm:w-48"
          >
            <option value="ALL">{tr('All Types', 'Tous les types')}</option>
            <option value="ICU">ICU</option>
            <option value="GENERAL">General</option>
            <option value="EMERGENCY">Emergency</option>
            <option value="SURGERY">Surgery</option>
            <option value="ISOLATION">Isolation</option>
          </select>
        </div>

        <div className="overflow-x-auto -mx-6 px-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-slate-800">
                <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Room #', 'Salle #')}</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Name', 'Nom')}</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Type', 'Type')}</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Capacity', 'Capacite')}</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Floor', 'Etage')}</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Actions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {paginatedRooms.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center gap-2 text-gray-400 dark:text-slate-500">
                    <DoorOpen className="w-8 h-8" />
                    <span className="text-sm">{tr('No rooms found', 'Aucune salle trouvee')}</span>
                  </div>
                </td></tr>
              ) : (
                paginatedRooms.map(room => (
                  <tr key={room._id} className="hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-slate-100">{room.roomNumber}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-400">{room.name || '-'}</td>
                    <td className="px-4 py-3"><span className="badge badge-info">{room.type}</span></td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-400">{room.capacity}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-400">{tr('Floor', 'Etage')} {room.floor?.floorNumber}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => handleOpenRoomModal(room)} className="icon-button h-8 w-8" title={tr('Edit', 'Modifier')}><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => handleDeleteRoom(room._id)} className="icon-button h-8 w-8 hover:bg-danger-50 hover:text-danger-600 dark:hover:bg-danger-500/10" title={tr('Delete', 'Supprimer')}><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {roomPages > 1 && (
          <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-slate-800">
            <p className="muted">{tr('Page', 'Page')} {roomCurrentPage} {tr('of', 'sur')} {roomPages}</p>
            <div className="flex gap-2">
              <button
                onClick={() => setRoomCurrentPage(p => Math.max(1, p - 1))}
                disabled={roomCurrentPage === 1}
                className="btn btn-secondary btn-sm"
              >
                {tr('Previous', 'Precedent')}
              </button>
              <button
                onClick={() => setRoomCurrentPage(p => Math.min(roomPages, p + 1))}
                disabled={roomCurrentPage === roomPages}
                className="btn btn-secondary btn-sm"
              >
                {tr('Next', 'Suivant')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Beds Section */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h3 className="section-title flex items-center gap-2">
            <BedDouble className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            {tr('Beds', 'Lits')}
            <span className="badge badge-neutral ml-1">{filteredBeds.length}</span>
          </h3>
          <button
            onClick={() => handleOpenBedModal()}
            className="btn btn-primary btn-sm"
          >
            <Plus className="w-4 h-4" /> {tr('Add Bed', 'Ajouter lit')}
          </button>
        </div>

        {/* Search and Filter */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder={tr('Search beds...', 'Rechercher des lits...')}
              value={bedSearch}
              onChange={(e) => {
                setBedSearch(e.target.value);
                setBedCurrentPage(1);
              }}
              className="input pl-9"
            />
          </div>
          <select
            value={bedStatusFilter}
            onChange={(e) => {
              setBedStatusFilter(e.target.value as any);
              setBedCurrentPage(1);
            }}
            className="input sm:w-48"
          >
            <option value="ALL">{tr('All Status', 'Tous les statuts')}</option>
            <option value="AVAILABLE">{tr('Available', 'Disponible')}</option>
            <option value="OCCUPIED">{tr('Occupied', 'Occupe')}</option>
            <option value="MAINTENANCE">{tr('Maintenance', 'Maintenance')}</option>
            <option value="RESERVED">{tr('Reserved', 'Reserve')}</option>
          </select>
        </div>

        <div className="overflow-x-auto -mx-6 px-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-slate-800">
                <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Bed #', 'Lit #')}</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Room', 'Salle')}</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Status', 'Statut')}</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Patient', 'Patient')}</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{tr('Actions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {paginatedBeds.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center gap-2 text-gray-400 dark:text-slate-500">
                    <BedDouble className="w-8 h-8" />
                    <span className="text-sm">{tr('No beds found', 'Aucun lit trouve')}</span>
                  </div>
                </td></tr>
              ) : (
                paginatedBeds.map(bed => (
                  <tr key={bed._id} className="hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-slate-100">
                      <span className="inline-flex items-center gap-2"><Bed className="w-4 h-4 text-gray-400" /> {bed.bedNumber}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-400">{bed.room?.roomNumber}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${
                        bed.status === 'AVAILABLE' ? 'badge-success' :
                        bed.status === 'OCCUPIED' ? 'badge-info' :
                        bed.status === 'MAINTENANCE' ? 'badge-warning' :
                        'badge-neutral'
                      }`}>
                        <span className={`dot ${
                          bed.status === 'AVAILABLE' ? 'bg-success-500' :
                          bed.status === 'OCCUPIED' ? 'bg-primary-500' :
                          bed.status === 'MAINTENANCE' ? 'bg-warning-500' :
                          'bg-gray-400'
                        }`} />
                        {bed.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-400">{bed.patient ? `${bed.patient.firstName} ${bed.patient.lastName}` : '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => handleOpenBedModal(bed)} className="icon-button h-8 w-8" title={tr('Edit', 'Modifier')}><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => handleDeleteBed(bed._id)} className="icon-button h-8 w-8 hover:bg-danger-50 hover:text-danger-600 dark:hover:bg-danger-500/10" title={tr('Delete', 'Supprimer')}><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {bedPages > 1 && (
          <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-slate-800">
            <p className="muted">{tr('Page', 'Page')} {bedCurrentPage} {tr('of', 'sur')} {bedPages}</p>
            <div className="flex gap-2">
              <button
                onClick={() => setBedCurrentPage(p => Math.max(1, p - 1))}
                disabled={bedCurrentPage === 1}
                className="btn btn-secondary btn-sm"
              >
                {tr('Previous', 'Precedent')}
              </button>
              <button
                onClick={() => setBedCurrentPage(p => Math.min(bedPages, p + 1))}
                disabled={bedCurrentPage === bedPages}
                className="btn btn-secondary btn-sm"
              >
                {tr('Next', 'Suivant')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floor Modal */}
      {modalType === 'floor' && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="card max-w-md w-full p-0 rounded-2xl shadow-popover animate-scale-in">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-800">
              <h2 className="text-lg font-bold tracking-tight text-gray-900 dark:text-slate-100 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                {editingItem ? 'Edit Floor' : 'Add Floor'}
              </h2>
              <button onClick={() => setModalType(null)} className="icon-button"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmitFloor} className="p-6 space-y-4">
              <div>
                <label className="label">Floor Number *</label>
                <input type="number" value={floorForm.floorNumber} onChange={(e) => setFloorForm({...floorForm, floorNumber: e.target.value})} className="input disabled:opacity-60 disabled:cursor-not-allowed" disabled={!!editingItem} required />
              </div>
              <div>
                <label className="label">Name *</label>
                <input type="text" value={floorForm.name} onChange={(e) => setFloorForm({...floorForm, name: e.target.value})} className="input" required />
              </div>
              <div>
                <label className="label">Description</label>
                <input type="text" value={floorForm.description} onChange={(e) => setFloorForm({...floorForm, description: e.target.value})} className="input" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModalType(null)} className="btn btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary flex-1">{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Room Modal */}
      {modalType === 'room' && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="card max-w-md w-full p-0 rounded-2xl shadow-popover animate-scale-in">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-800">
              <h2 className="text-lg font-bold tracking-tight text-gray-900 dark:text-slate-100 flex items-center gap-2">
                <DoorOpen className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                {editingItem ? 'Edit Room' : 'Add Room'}
              </h2>
              <button onClick={() => setModalType(null)} className="icon-button"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmitRoom} className="p-6 space-y-4">
              <div>
                <label className="label">Room Number *</label>
                <input type="text" value={roomForm.roomNumber} onChange={(e) => setRoomForm({...roomForm, roomNumber: e.target.value})} className="input" required />
              </div>
              <div>
                <label className="label">Name</label>
                <input type="text" value={roomForm.name} onChange={(e) => setRoomForm({...roomForm, name: e.target.value})} className="input" />
              </div>
              <div>
                <label className="label">Type *</label>
                <select value={roomForm.type} onChange={(e) => setRoomForm({...roomForm, type: e.target.value as any})} className="input" required>
                  <option value="GENERAL">General</option>
                  <option value="ICU">ICU</option>
                  <option value="EMERGENCY">Emergency</option>
                  <option value="SURGERY">Surgery</option>
                  <option value="ISOLATION">Isolation</option>
                </select>
              </div>
              <div>
                <label className="label">Capacity *</label>
                <input type="number" value={roomForm.capacity} onChange={(e) => setRoomForm({...roomForm, capacity: e.target.value})} className="input" required />
              </div>
              <div>
                <label className="label">Floor *</label>
                <select value={roomForm.floor} onChange={(e) => setRoomForm({...roomForm, floor: e.target.value})} className="input" required>
                  <option value="">Select Floor</option>
                  {floors.map(f => <option key={f._id} value={f._id}>Floor {f.floorNumber} - {f.name}</option>)}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModalType(null)} className="btn btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary flex-1">{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bed Modal */}
      {modalType === 'bed' && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="card max-w-md w-full p-0 rounded-2xl shadow-popover animate-scale-in">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-800">
              <h2 className="text-lg font-bold tracking-tight text-gray-900 dark:text-slate-100 flex items-center gap-2">
                <BedDouble className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                {editingItem ? 'Edit Bed' : 'Add Bed'}
              </h2>
              <button onClick={() => setModalType(null)} className="icon-button"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmitBed} className="p-6 space-y-4">
              <div>
                <label className="label">Bed Number *</label>
                <input type="text" value={bedForm.bedNumber} onChange={(e) => setBedForm({...bedForm, bedNumber: e.target.value})} className="input" required />
              </div>
              <div>
                <label className="label">Status *</label>
                <select value={bedForm.status} onChange={(e) => setBedForm({...bedForm, status: e.target.value as any})} className="input" required>
                  <option value="AVAILABLE">Available</option>
                  <option value="OCCUPIED">Occupied</option>
                  <option value="MAINTENANCE">Maintenance</option>
                  <option value="RESERVED">Reserved</option>
                </select>
              </div>
              <div>
                <label className="label">Room *</label>
                <select value={bedForm.room} onChange={(e) => setBedForm({...bedForm, room: e.target.value})} className="input" required>
                  <option value="">Select Room</option>
                  {rooms.map(r => <option key={r._id} value={r._id}>{r.roomNumber} - {r.type}</option>)}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModalType(null)} className="btn btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary flex-1">{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
