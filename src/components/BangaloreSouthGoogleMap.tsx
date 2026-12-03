import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation, Phone, MessageCircle } from 'lucide-react';
import { buildGoogleMapsSearchUrl, LatLngPoint } from '../utils/southIndiaGeo';

export interface MapPartnerPin {
  id: string;
  name: string;
  categoryLabel: string;
  categoryType:
    | 'architect'
    | 'builder'
    | 'material_supplier'
    | 'interior_designer'
    | 'interior_supplier';
  city: string;
  address?: string;
  phone: string;
  secondaryPhone?: string;
  rateHint?: string;
  position: LatLngPoint;
  featured?: boolean;
}

interface BangaloreSouthGoogleMapProps {
  pins: MapPartnerPin[];
  selectedPinId: string | null;
  onSelectPin: (pinId: string | null) => void;
  onInquirePin: (pin: MapPartnerPin) => void;
  regionFilter: string;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

const REGION_CAMERA: Record<string, { center: LatLngPoint; zoom: number }> = {
  all: { center: { lat: 12.9716, lng: 77.5946 }, zoom: 11 },
  bangalore: { center: { lat: 12.9716, lng: 77.5946 }, zoom: 11 },
  karnataka: { center: { lat: 13.65, lng: 76.2 }, zoom: 7 },
  tamil_nadu: { center: { lat: 12.1, lng: 79.1 }, zoom: 7 },
  telangana: { center: { lat: 17.42, lng: 78.48 }, zoom: 11 },
  andhra: { center: { lat: 16.5, lng: 80.65 }, zoom: 7 },
  kerala: { center: { lat: 10.1, lng: 76.35 }, zoom: 8 },
};

const QUICK_CITY_PRESETS: Array<{ label: string; center: LatLngPoint; zoom: number }> = [
  { label: 'Bangalore Metro', center: { lat: 12.9716, lng: 77.5946 }, zoom: 11 },
  { label: 'Yeshwanthpur / Mahalakshmi', center: { lat: 13.0159, lng: 77.5481 }, zoom: 14 },
  { label: 'Indiranagar & Whitefield', center: { lat: 12.974, lng: 77.69 }, zoom: 12 },
  { label: 'Jigani Stone & Ply', center: { lat: 12.785, lng: 77.642 }, zoom: 13 },
  { label: 'Peenya Steel Hub', center: { lat: 13.025, lng: 77.522 }, zoom: 13 },
  { label: 'Chennai', center: { lat: 13.0604, lng: 80.2496 }, zoom: 12 },
  { label: 'Hyderabad', center: { lat: 17.4326, lng: 78.44 }, zoom: 12 },
  { label: 'Mysore', center: { lat: 12.2958, lng: 76.6394 }, zoom: 12 },
  { label: 'Kochi', center: { lat: 9.98, lng: 76.3 }, zoom: 12 },
  { label: 'South India Overview', center: { lat: 13.2, lng: 77.8 }, zoom: 6 },
];

const PIN_COLORS: Record<
  MapPartnerPin['categoryType'],
  { bg: string; border: string; glyph: string }
> = {
  architect: { bg: '#38bdf8', border: '#0284c7', glyph: '#082f49' },
  builder: { bg: '#34d399', border: '#059669', glyph: '#022c22' },
  material_supplier: { bg: '#fb7185', border: '#e11d48', glyph: '#4c0519' },
  interior_designer: { bg: '#e879f9', border: '#c026d3', glyph: '#4a044e' },
  interior_supplier: { bg: '#f59e0b', border: '#d97706', glyph: '#451a03' },
};

interface PinMarkerProps {
  pin: MapPartnerPin;
  isSelected: boolean;
  onActivate: (pin: MapPartnerPin, marker: google.maps.marker.AdvancedMarkerElement) => void;
}

const PartnerMarkerWithInfo: React.FC<PinMarkerProps> = ({ pin, isSelected, onActivate }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const palette = PIN_COLORS[pin.categoryType];

  return (
    <AdvancedMarker
      ref={markerRef}
      position={pin.position}
      title={`${pin.name} (${pin.phone})`}
      zIndex={isSelected ? 1000 : pin.featured ? 100 : 10}
      onClick={() => {
        if (marker) {
          onActivate(pin, marker);
        }
      }}
    >
      <Pin
        background={isSelected ? '#facc15' : palette.bg}
        borderColor={isSelected ? '#854d0e' : palette.border}
        glyphColor={isSelected ? '#422006' : palette.glyph}
        scale={isSelected ? 1.25 : pin.featured ? 1.05 : 0.9}
      />
    </AdvancedMarker>
  );
};

interface MapCameraSyncProps {
  focusPoint: LatLngPoint | null;
  focusZoom: number | null;
}

const MapCameraController: React.FC<MapCameraSyncProps> = ({ focusPoint, focusZoom }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !focusPoint) return;
    map.panTo(focusPoint);
    if (typeof focusZoom === 'number') {
      map.setZoom(focusZoom);
    }
  }, [map, focusPoint, focusZoom]);

  return null;
};

interface InnerMapCanvasProps {
  pins: MapPartnerPin[];
  selectedPinId: string | null;
  onSelectPin: (pinId: string | null) => void;
  onInquirePin: (pin: MapPartnerPin) => void;
  focusPoint: LatLngPoint | null;
  focusZoom: number | null;
  regionFilter: string;
}

const InnerMapCanvas: React.FC<InnerMapCanvasProps> = ({
  pins,
  selectedPinId,
  onSelectPin,
  onInquirePin,
  focusPoint,
  focusZoom,
  regionFilter,
}) => {
  const loadingStatus = useApiLoadingStatus();
  const [anchorMarker, setAnchorMarker] = useState<google.maps.marker.AdvancedMarkerElement | null>(
    null
  );

  const selectedPin = useMemo(
    () => pins.find((p) => p.id === selectedPinId) || null,
    [pins, selectedPinId]
  );

  const handleMarkerActivate = useCallback(
    (pin: MapPartnerPin, marker: google.maps.marker.AdvancedMarkerElement) => {
      setAnchorMarker(marker);
      onSelectPin(pin.id);
    },
    [onSelectPin]
  );

  const initialCamera = REGION_CAMERA[regionFilter] || REGION_CAMERA.all;

  if (
    loadingStatus === APILoadingStatus.AUTH_FAILURE ||
    loadingStatus === APILoadingStatus.FAILED
  ) {
    return (
      <div className="h-[420px] w-full rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center p-6 text-center space-y-2">
        <MapPin className="w-7 h-7 text-amber-400" />
        <p className="text-sm font-semibold text-white">
          Unable to load interactive Google Map tiles
        </p>
        <p className="text-xs text-slate-400 max-w-md">
          Use the partner cards below to dial each firm&apos;s direct business number or open their
          exact address in Google Maps.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[420px] sm:h-[460px] w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        defaultCenter={initialCamera.center}
        defaultZoom={initialCamera.zoom}
        gestureHandling="greedy"
        mapTypeControl={true}
        streetViewControl={false}
        fullscreenControl={true}
        style={{ width: '100%', height: '100%' }}
      >
        <MapCameraController focusPoint={focusPoint} focusZoom={focusZoom} />

        {pins.map((pin) => (
          <PartnerMarkerWithInfo
            key={pin.id}
            pin={pin}
            isSelected={pin.id === selectedPinId}
            onActivate={handleMarkerActivate}
          />
        ))}

        {selectedPin && (anchorMarker ? (
          <InfoWindow
            anchor={anchorMarker}
            maxWidth={290}
            onCloseClick={() => {
              setAnchorMarker(null);
              onSelectPin(null);
            }}
          >
            <div className="text-slate-900 space-y-1.5 p-0.5 min-w-[210px]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-700">
                {selectedPin.categoryLabel}
              </p>
              <h5 className="text-sm font-bold text-slate-950 leading-snug">{selectedPin.name}</h5>
              <p className="text-xs text-slate-600">{selectedPin.address || selectedPin.city}</p>
              <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                <a
                  href={`tel:${selectedPin.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 text-white text-xs font-semibold tabular-nums"
                >
                  <Phone className="w-3 h-3" />
                  <span>{selectedPin.phone}</span>
                </a>
                {selectedPin.secondaryPhone && (
                  <a
                    href={`tel:${selectedPin.secondaryPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-700 text-white text-xs font-semibold tabular-nums"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{selectedPin.secondaryPhone}</span>
                  </a>
                )}
                <a
                  href={buildGoogleMapsSearchUrl(selectedPin.name, selectedPin.address || selectedPin.city)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 text-white text-xs font-medium"
                >
                  <Navigation className="w-3 h-3" />
                  <span>Directions</span>
                </a>
              </div>
            </div>
          </InfoWindow>
        ) : (
          <InfoWindow
            position={selectedPin.position}
            maxWidth={290}
            onCloseClick={() => onSelectPin(null)}
          >
            <div className="text-slate-900 space-y-1.5 p-0.5 min-w-[210px]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-700">
                {selectedPin.categoryLabel}
              </p>
              <h5 className="text-sm font-bold text-slate-950 leading-snug">{selectedPin.name}</h5>
              <p className="text-xs text-slate-600">{selectedPin.address || selectedPin.city}</p>
              <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                <a
                  href={`tel:${selectedPin.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 text-white text-xs font-semibold tabular-nums"
                >
                  <Phone className="w-3 h-3" />
                  <span>{selectedPin.phone}</span>
                </a>
                {selectedPin.secondaryPhone && (
                  <a
                    href={`tel:${selectedPin.secondaryPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-700 text-white text-xs font-semibold tabular-nums"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{selectedPin.secondaryPhone}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onInquirePin(selectedPin)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-600 text-white text-xs font-semibold"
                >
                  <MessageCircle className="w-3 h-3" />
                  <span>Quote</span>
                </button>
                <a
                  href={buildGoogleMapsSearchUrl(selectedPin.name, selectedPin.address || selectedPin.city)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 text-white text-xs font-medium"
                >
                  <Navigation className="w-3 h-3" />
                  <span>Directions</span>
                </a>
              </div>
            </div>
          </InfoWindow>
        ))}
      </GoogleMap>
    </div>
  );
};

export const BangaloreSouthGoogleMap: React.FC<BangaloreSouthGoogleMapProps> = ({
  pins,
  selectedPinId,
  onSelectPin,
  onInquirePin,
  regionFilter,
}) => {
  const [presetCamera, setPresetCamera] = useState<{ center: LatLngPoint; zoom: number } | null>(
    null
  );

  const selectedPin = useMemo(
    () => pins.find((p) => p.id === selectedPinId) || null,
    [pins, selectedPinId]
  );

  useEffect(() => {
    const regionCam = REGION_CAMERA[regionFilter];
    if (regionCam) {
      setPresetCamera(regionCam);
    }
  }, [regionFilter]);

  const focusPoint = selectedPin ? selectedPin.position : presetCamera?.center || null;
  const focusZoom = selectedPin ? 14 : presetCamera?.zoom ?? null;

  return (
    <section
      id="realstate-google-map-panel"
      className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div>
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Google Map — Bangalore &amp; South India Architects, Builders, Material &amp; Interior Suppliers ({pins.length} Pinned)
            </span>
          </h4>
          <p className="text-xs text-slate-400">
            Click any pin on Google Maps to inspect their office address, direct business phone number, and driving directions.
          </p>
        </div>

        {/* Pin Color Key */}
        <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
            Architects
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            Builders
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            Material Supply
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-fuchsia-400" />
            Interiors
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            Interior Supply
          </span>
        </div>
      </div>

      {/* City / Ward Quick Jump Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {QUICK_CITY_PRESETS.map((city) => (
          <button
            key={city.label}
            type="button"
            onClick={() => {
              onSelectPin(null);
              setPresetCamera({ center: city.center, zoom: city.zoom });
            }}
            className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 hover:border-amber-400/60 text-[11px] font-medium text-slate-300 hover:text-amber-300 whitespace-nowrap shrink-0 transition"
          >
            {city.label}
          </button>
        ))}
      </div>

      {!MAPS_API_KEY ? (
        <div className="h-[360px] rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center p-6 text-center space-y-2">
          <MapPin className="w-6 h-6 text-amber-400" />
          <p className="text-sm font-semibold text-white">Google Maps Key Not Active</p>
          <p className="text-xs text-slate-400 max-w-md">
            Use the Open in Google Maps link on any firm card below to launch Google Maps directly.
          </p>
        </div>
      ) : (
        <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']} language="en" region="IN">
          <InnerMapCanvas
            pins={pins}
            selectedPinId={selectedPinId}
            onSelectPin={onSelectPin}
            onInquirePin={onInquirePin}
            focusPoint={focusPoint}
            focusZoom={focusZoom}
            regionFilter={regionFilter}
          />
        </APIProvider>
      )}

      {/* Selected Partner Summary Strip below the Map */}
      {selectedPin && (
        <div className="rounded-lg bg-slate-950 border border-amber-500/40 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-amber-300">
              Pinned: {selectedPin.categoryLabel}
            </span>
            <p className="text-sm font-bold text-white truncate">{selectedPin.name}</p>
            <p className="text-slate-400 truncate">
              {selectedPin.address || selectedPin.city}
              {selectedPin.rateHint ? ` · ${selectedPin.rateHint}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <a
              href={`tel:${selectedPin.phone.replace(/\s+/g, '')}`}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{selectedPin.phone}</span>
            </a>
            {selectedPin.secondaryPhone && (
              <a
                href={`tel:${selectedPin.secondaryPhone.replace(/\s+/g, '')}`}
                className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-semibold inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{selectedPin.secondaryPhone}</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => onInquirePin(selectedPin)}
              className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold whitespace-nowrap"
            >
              Inquire / Quote
            </button>
            <a
              href={buildGoogleMapsSearchUrl(selectedPin.name, selectedPin.address || selectedPin.city)}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-200 font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Google Maps</span>
            </a>
          </div>
        </div>
      )}
    </section>
  );
};
