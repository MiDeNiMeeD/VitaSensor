import { useMemo, useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import { useNavigate } from 'react-router-dom';
import { Building2, Rotate3d } from 'lucide-react';
import { STATUS_HEX, type FloorMap, type FloorBed } from './types';

interface Props {
  floors: FloorMap[];
  tr: (en: string, fr: string) => string;
}

const FLOOR_GAP = 3.2; // vertical spacing between floors
const BED = 0.7; // bed cube footprint
const SPACING = 1.05; // grid spacing between beds

const bedColor = (b: FloorBed): string => {
  if (b.patientStatus && STATUS_HEX[b.patientStatus]) return STATUS_HEX[b.patientStatus];
  return STATUS_HEX.EMPTY;
};

interface HoverInfo extends FloorBed {
  floorName: string;
  patientId?: string | null;
}

function BedCube({
  bed, position, onHover, onLeave, onClick,
}: {
  bed: FloorBed;
  position: [number, number, number];
  onHover: () => void;
  onLeave: () => void;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const color = bedColor(bed);
  const isCritical = bed.patientStatus === 'CRITICAL';
  const h = bed.patientStatus ? 0.55 : 0.2; // occupied beds rise taller

  return (
    <mesh
      position={[position[0], position[1] + h / 2, position[2]]}
      scale={hovered ? 1.25 : 1}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); onHover(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHovered(false); onLeave(); document.body.style.cursor = 'auto'; }}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
    >
      <boxGeometry args={[BED, h, BED]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={isCritical ? 0.55 : hovered ? 0.4 : 0.12}
        roughness={0.45}
        metalness={0.1}
      />
    </mesh>
  );
}

function Floors({ floors, onHover, onLeave, onPick }: {
  floors: FloorMap[];
  onHover: (info: HoverInfo) => void;
  onLeave: () => void;
  onPick: (bed: FloorBed) => void;
}) {
  return (
    <group>
      {floors.map((floor, fi) => {
        const beds = floor.beds;
        const cols = Math.ceil(Math.sqrt(beds.length)) || 1;
        const rows = Math.ceil(beds.length / cols);
        const y = fi * FLOOR_GAP;
        const width = cols * SPACING;
        const depth = rows * SPACING;
        return (
          <group key={floor.floorNumber} position={[0, y, 0]}>
            {/* Floor slab */}
            <mesh position={[0, -0.1, 0]} receiveShadow>
              <boxGeometry args={[width + 1, 0.18, depth + 1]} />
              <meshStandardMaterial color="#1e293b" roughness={0.8} metalness={0.2} transparent opacity={0.5} />
            </mesh>
            {/* Floor label */}
            <Html position={[-(width / 2) - 1.1, 0.2, 0]} center distanceFactor={14}>
              <div className="whitespace-nowrap rounded bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold text-white">
                {floor.name}
              </div>
            </Html>
            {/* Beds grid */}
            {beds.map((bed, bi) => {
              const c = bi % cols;
              const r = Math.floor(bi / cols);
              const x = (c - (cols - 1) / 2) * SPACING;
              const z = (r - (rows - 1) / 2) * SPACING;
              return (
                <BedCube
                  key={bed.bedNumber}
                  bed={bed}
                  position={[x, 0, z]}
                  onHover={() => onHover({ ...bed, floorName: floor.name })}
                  onLeave={onLeave}
                  onClick={() => onPick(bed)}
                />
              );
            })}
          </group>
        );
      })}
    </group>
  );
}

const LEGEND = [
  { status: 'CRITICAL', label: { en: 'Critical', fr: 'Critique' } },
  { status: 'MODERATE', label: { en: 'Moderate', fr: 'Modéré' } },
  { status: 'STABLE', label: { en: 'Stable', fr: 'Stable' } },
  { status: 'RECOVERING', label: { en: 'Recovering', fr: 'Récupération' } },
  { status: 'EMPTY', label: { en: 'Empty', fr: 'Vide' } },
];

export default function FloorHeatmap3D({ floors, tr }: Props) {
  const navigate = useNavigate();
  const [hover, setHover] = useState<HoverInfo | null>(null);

  const totalBeds = useMemo(() => floors.reduce((s, f) => s + f.beds.length, 0), [floors]);
  // A reasonable camera framing based on the tallest dimension.
  const camY = floors.length * FLOOR_GAP * 0.6 + 4;

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="section-title">{tr('3D Floor Heatmap', 'Carte thermique 3D')}</h2>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
            {tr(`${totalBeds} beds · drag to rotate · click a bed`, `${totalBeds} lits · glisser pour pivoter · cliquez un lit`)}
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400">
          <Building2 className="h-5 w-5" />
        </div>
      </div>

      <div className="relative h-[420px] w-full overflow-hidden rounded-xl bg-gradient-to-b from-slate-900 to-slate-800">
        <Canvas camera={{ position: [9, camY, 11], fov: 45 }} dpr={[1, 2]}>
          <Suspense fallback={null}>
            <ambientLight intensity={0.7} />
            <directionalLight position={[8, 14, 6]} intensity={1.1} />
            <pointLight position={[-8, 6, -6]} intensity={0.4} />
            <Floors
              floors={floors}
              onHover={setHover}
              onLeave={() => setHover(null)}
              // Beds carry no patient id in this payload, so open the patients page.
              onPick={() => navigate('/patients')}
            />
            <OrbitControls enablePan={false} minDistance={6} maxDistance={28} maxPolarAngle={Math.PI / 2.05} />
          </Suspense>
        </Canvas>

        {/* Hover tooltip overlay */}
        {hover && (
          <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-slate-900/90 px-3 py-2 text-xs text-white shadow-lg">
            <p className="font-semibold">
              {tr('Bed', 'Lit')} {hover.bedNumber}
              <span className="ml-1 opacity-60">· {hover.roomType || ''}</span>
            </p>
            {hover.patientName ? (
              <p className="opacity-90">{hover.patientName} — {hover.patientStatus}</p>
            ) : (
              <p className="opacity-60">{tr('Unoccupied', 'Inoccupé')}</p>
            )}
            <p className="opacity-50">{hover.floorName}</p>
          </div>
        )}

        {/* Rotate hint */}
        <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-slate-900/70 px-2 py-1 text-[10px] text-white/70">
          <Rotate3d className="h-3 w-3" /> {tr('drag', 'glisser')}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        {LEGEND.map((l) => (
          <span key={l.status} className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: STATUS_HEX[l.status] }} />
            {tr(l.label.en, l.label.fr)}
          </span>
        ))}
      </div>
    </div>
  );
}
