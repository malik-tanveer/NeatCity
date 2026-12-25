export type ApiRole = 'admin' | 'team_leader' | 'staff' | 'citizen';
export type DisplayRole = 'Admin' | 'Team Leader' | 'Staff' | 'Citizen';

export const ROLE_TO_DISPLAY: Record<ApiRole, DisplayRole> = {
  admin: 'Admin',
  team_leader: 'Team Leader',
  staff: 'Staff',
  citizen: 'Citizen',
};

export const ROLE_TO_SLUG: Record<ApiRole, string> = {
  admin: 'admin',
  team_leader: 'team-leader',
  staff: 'staff',
  citizen: 'citizen',
};

export const SLUG_TO_ROLE: Record<string, ApiRole> = {
  admin: 'admin',
  'team-leader': 'team_leader',
  staff: 'staff',
  citizen: 'citizen',
};

export const ROLE_DASHBOARD_PATH: Record<ApiRole, string> = {
  admin: '/app/admin/dashboard',
  team_leader: '/app/team-leader/dashboard',
  staff: '/app/staff/dashboard',
  citizen: '/app/citizen/dashboard',
};

export const KARACHI_DISTRICTS = [
  'Karachi South',
  'Karachi East',
  'Karachi Central',
  'Karachi West',
  'Korangi',
  'Malir',
  'Keamari',
] as const;

export type KarachiDistrict = (typeof KARACHI_DISTRICTS)[number];

export interface DistrictInfo {
  name: KarachiDistrict;
  shortName: string;
  code: string;
  areas: string[];
  profile: string;
  focus: string;
  center: { lat: number; lng: number };
  svgPath: string;
  labelPos: { x: number; y: number };
}

/**
 * Geographic metadata for Karachi's seven administrative districts.
 * NOTE: Contains NO fabricated waste totals, staffing numbers, or coverage claims.
 */
export const DISTRICT_DETAILS: DistrictInfo[] = [
  {
    name: 'Karachi West',
    shortName: 'West',
    code: 'KHI-W',
    areas: ['Orangi Town', 'Manghopir', 'Mominabad', 'SITE Area'],
    profile: 'High-density residential neighborhoods mixed with industrial corridors and steep terrain near Manghopir.',
    focus: 'Coordinating narrow-lane collection reports, drainage-edge accumulation, and recurring hotspot tracking.',
    center: { lat: 24.96, lng: 67.00 },
    svgPath: 'M 75,90 L 185,70 L 220,145 L 205,215 L 135,230 L 85,180 Z',
    labelPos: { x: 148, y: 152 },
  },
  {
    name: 'Karachi Central',
    shortName: 'Central',
    code: 'KHI-C',
    areas: ['North Nazimabad', 'Gulberg', 'Liaquatabad', 'Federal B Area'],
    profile: 'Established urban residential blocks, busy commercial markets, and major transit arteries.',
    focus: 'Tracking overflowing public bins near bus stops, market waste, and routine street-level clean-up verification.',
    center: { lat: 24.936, lng: 67.039 },
    svgPath: 'M 185,70 L 295,75 L 290,175 L 220,145 Z',
    labelPos: { x: 246, y: 120 },
  },
  {
    name: 'Karachi East',
    shortName: 'East',
    code: 'KHI-E',
    areas: ['Gulshan-e-Iqbal', 'Gulistan-e-Johar', 'PECHS', 'Jamshed Quarters'],
    profile: 'Major residential, educational, and commercial hub with parks, schools, and university corridors.',
    focus: 'Supporting fast citizen photo reporting near schools, parks, and high-footfall commercial streets.',
    center: { lat: 24.91, lng: 67.09 },
    svgPath: 'M 295,75 L 385,105 L 395,210 L 305,235 L 265,205 L 290,175 Z',
    labelPos: { x: 332, y: 156 },
  },
  {
    name: 'Keamari',
    shortName: 'Keamari',
    code: 'KHI-KM',
    areas: ['Keamari Harbour', 'Baldia Town', 'Mauripur', 'Sultanabad'],
    profile: 'Coastal and port-adjacent district combining maritime facilities, fishing settlements, and western townships.',
    focus: 'Preventing coastal and market waste spillover through structured field evidence and district routing.',
    center: { lat: 24.888, lng: 66.96 },
    svgPath: 'M 30,225 L 85,180 L 135,230 L 205,215 L 180,295 L 110,315 L 40,285 Z',
    labelPos: { x: 112, y: 262 },
  },
  {
    name: 'Karachi South',
    shortName: 'South',
    code: 'KHI-S',
    areas: ['Saddar', 'Clifton', 'Civil Lines', 'Lyari'],
    profile: 'Historic civic core, waterfront neighborhoods, wholesale markets, and dense mixed-use streets.',
    focus: 'Managing commercial/bulk dumping complaints, heritage corridor cleanliness, and citizen follow-through.',
    center: { lat: 24.85, lng: 67.025 },
    svgPath: 'M 205,215 L 265,205 L 285,260 L 250,320 L 180,295 Z',
    labelPos: { x: 233, y: 266 },
  },
  {
    name: 'Korangi',
    shortName: 'Korangi',
    code: 'KHI-K',
    areas: ['Korangi Town', 'Landhi', 'Shah Faisal Colony', 'Model Colony'],
    profile: 'Industrial estate alongside dense residential sectors requiring disciplined assignment accountability.',
    focus: 'Organizing community-bin schedules, sector-level complaints, and before/after clean-up verification.',
    center: { lat: 24.83, lng: 67.15 },
    svgPath: 'M 265,205 L 305,235 L 395,210 L 420,285 L 340,330 L 250,320 L 285,260 Z',
    labelPos: { x: 342, y: 274 },
  },
  {
    name: 'Malir',
    shortName: 'Malir',
    code: 'KHI-M',
    areas: ['Malir Cantt', 'Bin Qasim', 'Gadap', 'Ibrahim Hyderi'],
    profile: 'Expansive eastern district spanning urban townships, peri-urban settlements, and coastal highways.',
    focus: 'Enabling GPS-assisted reporting across wide geographic coverage with district-scoped team coordination.',
    center: { lat: 24.89, lng: 67.22 },
    svgPath: 'M 385,105 L 510,95 L 545,215 L 485,315 L 420,285 L 395,210 Z',
    labelPos: { x: 468, y: 205 },
  },
];

export const WASTE_CATEGORIES = [
  'Mixed waste',
  'Household waste',
  'Organic waste',
  'Plastic waste',
  'Bulk waste',
  'Construction debris',
  'Missed collection',
  'Electronic waste',
  'Other',
] as const;

export const DEVELOPERS = [
  {
    name: 'Malik Tanveer',
    role: 'Project Developer · AI & Data Science Learner',
    github: 'https://github.com/malik-tanveer',
    githubLabel: 'github.com/malik-tanveer',
    bio: 'AI & Data Science learner who completed coursework at Saylani Mass IT Training (SMIT) under the Sir Furqan Ifthikar  IT Training Program.',
    initials: 'MT',
  },
  {
    name: 'Sohail Ahmed',
    role: 'Project Developer · AI & Data Science Learner',
    github: null as string | null,
    githubLabel: 'GitHub profile pending confirmation',
    bio: 'AI & Data Science learner who completed coursework at Saylani Mass IT Training (SMIT) under the Sir Furqan Ifthikar  IT Training Program.',
    initials: 'SA',
  },
];

export function formatStatusLabel(status: string): string {
  return status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function statusBadgeClasses(status: string): string {
  const s = status.toLowerCase().replace(/ /g, '_');
  switch (s) {
    case 'submitted':
      return 'bg-sky-50 text-sky-700 ring-sky-200/80';
    case 'under_review':
    case 'more_information_required':
    case 'verification_pending':
      return 'bg-amber-50 text-amber-800 ring-amber-200/80';
    case 'approved':
    case 'available':
      return 'bg-teal-50 text-teal-800 ring-teal-200/80';
    case 'assigned':
    case 'claimed':
      return 'bg-indigo-50 text-indigo-700 ring-indigo-200/80';
    case 'in_progress':
      return 'bg-blue-50 text-blue-700 ring-blue-200/80';
    case 'escalated':
    case 'rework_required':
    case 'rejected':
    case 'suspended':
    case 'revoked':
    case 'expired':
      return 'bg-rose-50 text-rose-700 ring-rose-200/80';
    case 'resolved':
    case 'verified':
    case 'active':
    case 'accepted':
      return 'bg-emerald-50 text-emerald-800 ring-emerald-200/80';
    default:
      return 'bg-slate-100 text-slate-700 ring-slate-200/80';
  }
}

export function priorityBadgeClasses(priority: string): string {
  switch (priority.toLowerCase()) {
    case 'high':
      return 'text-rose-700 bg-rose-50 border-rose-200';
    case 'medium':
      return 'text-amber-700 bg-amber-50 border-amber-200';
    default:
      return 'text-slate-600 bg-slate-50 border-slate-200';
  }
}

export function formatRelativeTime(value: string | undefined | null): string {
  if (!value) return 'Recently';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return date.toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(value: string | undefined | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-PK', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function extractApiError(error: unknown): string {
  const err = error as {
    code?: string;
    message?: string;
    response?: {
      status?: number;
      data?: {
        error?: { message?: string; details?: { field?: string; message?: string }[] };
        detail?: string;
      };
    };
  };
  const responseMessage = err?.response?.data?.error?.message || err?.response?.data?.detail || '';
  const storageMessage = `${responseMessage} ${err?.message || ''}`.toLowerCase();
  if (storageMessage.includes('accountdisabled') || (storageMessage.includes('billing account') && storageMessage.includes('closed'))) {
    return 'Image upload is unavailable because the Firebase project billing account is closed. The image was not accepted. Ask the project owner to reactivate billing or configure a compatible image-storage provider.';
  }
  const details = err?.response?.data?.error?.details;
  if (details?.length) {
    return details.map((d) => `${d.field || 'field'}: ${d.message || 'invalid'}`).join(' · ');
  }
  return (
    responseMessage ||
    err?.message ||
    'Request failed. Please check the API connection.'
  );
}

export function validateImageUpload(file: Pick<File, 'name' | 'type' | 'size'>): string | null {
  const videoName = /\.(3gp|avi|m4v|mkv|mov|mp4|mpeg|mpg|webm|wmv)$/i.test(file.name);
  if (file.type.startsWith('video/') || videoName) {
    return 'Video uploads are disabled. Choose a JPEG, PNG, or WebP image instead.';
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return 'Unsupported file type. Choose a JPEG, PNG, or WebP image.';
  }
  if (file.size > 4 * 1024 * 1024) {
    return 'Image must be 4 MB or smaller.';
  }
  return null;
}
