import { useEffect, useRef, useState } from 'react';
import { InfoWindow, Map as GoogleMap, Marker, useMapsLibrary } from '@vis.gl/react-google-maps';
import { LocateFixed, MapPin, Search } from 'lucide-react';
import { StatusBadge } from './ui';

export interface MapMarkerItem {
  id: string;
  title: string;
  area: string;
  status: string;
  priority?: string;
  lat: number;
  lng: number;
}

const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

function markerSvg(color: string) {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="9" fill="${color}" stroke="#ffffff" stroke-width="3"/></svg>`
  )}`;
}

export function GoogleMapsPanel({
  items,
  height = 'h-[360px]',
  selectedPoint,
  onSelectLocation,
}: {
  items: MapMarkerItem[];
  height?: string;
  selectedPoint?: { lat: number; lng: number } | null;
  onSelectLocation?: (point: { lat: number; lng: number }) => void;
}) {
  const [selected, setSelected] = useState<MapMarkerItem | null>(null);

  if (!mapsApiKey) {
    return (
      <div className={`flex ${height} flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 text-center`}>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm ring-1 ring-slate-200">
          <MapPin className="h-5 w-5" />
        </div>
        <h4 className="mt-3 font-display text-sm font-bold text-navy-900">Google Maps is not configured</h4>
        <p className="mt-1 max-w-xs text-xs text-slate-500">
          Add <code className="rounded bg-slate-200/70 px-1 py-0.5">VITE_GOOGLE_MAPS_API_KEY</code> in{' '}
          <code className="rounded bg-slate-200/70 px-1 py-0.5">frontend/.env</code> with Maps JavaScript &amp; Places API enabled.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative ${height} overflow-hidden rounded-2xl border border-slate-200`}>
      <GoogleMap
        defaultCenter={selectedPoint || { lat: 24.89, lng: 67.06 }}
        defaultZoom={11}
        gestureHandling="greedy"
        mapTypeControl={false}
        streetViewControl={false}
        onClick={(e) => {
          const ll = e.detail.latLng;
          if (ll && onSelectLocation) onSelectLocation({ lat: ll.lat, lng: ll.lng });
        }}
        style={{ width: '100%', height: '100%' }}
      >
        {items.map((item) => {
          const color =
            item.status.toLowerCase() === 'resolved'
              ? '#059669'
              : item.priority === 'high'
                ? '#e11d48'
                : item.status.toLowerCase() === 'in_progress'
                  ? '#0284c7'
                  : '#d97706';
          return (
            <Marker
              key={item.id}
              position={{ lat: item.lat, lng: item.lng }}
              icon={markerSvg(color)}
              onClick={() => setSelected(item)}
            />
          );
        })}
        {selectedPoint && (
          <Marker position={selectedPoint} icon={markerSvg('#0b192c')} title="Selected location" />
        )}
        {selected && (
          <InfoWindow position={{ lat: selected.lat, lng: selected.lng }} onCloseClick={() => setSelected(null)}>
            <div className="min-w-[170px] p-1 text-xs">
              <div className="font-bold text-slate-900">{selected.title}</div>
              <div className="mt-0.5 text-slate-600">{selected.area}</div>
              <div className="mt-2">
                <StatusBadge value={selected.status} />
              </div>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}

export function PlacesSearchInput({
  onSelect,
}: {
  onSelect: (point: { lat: number; lng: number }, address: string) => void;
}) {
  if (!mapsApiKey) {
    return (
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input className="nc-input pl-9" disabled placeholder="Google Places API key required for search" />
      </div>
    );
  }
  return <PlacesSearchInner onSelect={onSelect} />;
}

function PlacesSearchInner({ onSelect }: { onSelect: (point: { lat: number; lng: number }, address: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const places = useMapsLibrary('places');

  useEffect(() => {
    if (!places || !inputRef.current) return;
    const auto = new places.Autocomplete(inputRef.current, {
      fields: ['geometry', 'formatted_address', 'name'],
      componentRestrictions: { country: 'pk' },
    });
    const listener = auto.addListener('place_changed', () => {
      const place = auto.getPlace();
      const loc = place.geometry?.location;
      if (loc) {
        onSelect({ lat: loc.lat(), lng: loc.lng() }, place.formatted_address || place.name || 'Selected location');
      }
    });
    return () => listener.remove();
  }, [places, onSelect]);

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        ref={inputRef}
        className="nc-input pl-9"
        placeholder={places ? 'Search a Karachi street, block, or landmark…' : 'Loading Places…'}
        disabled={!places}
      />
    </div>
  );
}

export function GpsLocateButton({
  onLocated,
}: {
  onLocated: (point: { lat: number; lng: number }, label: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  const locate = () => {
    if (!navigator.geolocation) {
      setStatus('Geolocation is not supported by this browser.');
      return;
    }
    setBusy(true);
    setStatus('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const point = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        onLocated(point, `GPS (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`);
        setStatus('Current GPS location captured.');
        setBusy(false);
      },
      () => {
        setStatus('Location permission denied or unavailable. Enter coordinates manually.');
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div>
      <button type="button" className="nc-btn-outline w-full" onClick={locate} disabled={busy}>
        <LocateFixed className="h-4 w-4 text-emerald-600" />
        {busy ? 'Detecting GPS location…' : 'Use My Current GPS Location'}
      </button>
      {status && <p className="mt-1.5 text-xs text-slate-500">{status}</p>}
    </div>
  );
}
