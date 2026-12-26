import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertCircle,
  ArrowRight,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type {
  InvestigationRecord,
  NavPage,
  RiskSeverity,
  RoadUserType,
} from '../types/domain';
import { formatShortDate } from '../utils/analytics';
import { SeverityText } from '../components/SeverityText';

interface RiskMapProps {
  investigations: InvestigationRecord[];
  loading?: boolean;
  apiError?: string | null;
  onRetryLoad?: () => void;
  onOpenInvestigation: (record: InvestigationRecord) => void;
  onNavigate?: (page: NavPage) => void;
}

type RiskLevelFilter = 'all' | RiskSeverity;
type UserTypeFilter = 'all' | RoadUserType;
type TileSourceMode = 'osm-dark' | 'osm-standard' | 'carto-fallback';

const SEVERITY_COLORS: Record<RiskSeverity, string> = {
  High: '#F06464',
  Medium: '#FFB547',
  Low: '#C6F36B',
};

const SEVERITY_LABELS: Record<RiskSeverity, string> = {
  High: 'High',
  Medium: 'Moderate',
  Low: 'Low',
};

function hasValidCoordinates(rec: InvestigationRecord): boolean {
  const { latitude, longitude, isUnspecified } = rec.location;
  if (isUnspecified) return false;
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return false;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return false;
  return true;
}

function buildPopupElement(rec: InvestigationRecord): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.style.minWidth = '220px';
  wrapper.style.maxWidth = '280px';
  wrapper.style.color = '#F4F3ED';
  wrapper.style.lineHeight = '1.45';

  const top = document.createElement('div');
  top.style.display = 'flex';
  top.style.alignItems = 'center';
  top.style.justifyContent = 'space-between';
  top.style.gap = '8px';
  top.style.fontSize = '11px';

  const idEl = document.createElement('span');
  idEl.style.fontFamily = '"IBM Plex Mono", monospace';
  idEl.style.color = '#FFB547';
  idEl.textContent = rec.id;

  const badgeEl = document.createElement('span');
  badgeEl.style.fontWeight = '600';
  badgeEl.style.color = SEVERITY_COLORS[rec.overallSeverity];
  badgeEl.textContent = `${SEVERITY_LABELS[rec.overallSeverity]} Risk`;

  top.appendChild(idEl);
  top.appendChild(badgeEl);
  wrapper.appendChild(top);

  const locEl = document.createElement('div');
  locEl.style.fontWeight = '600';
  locEl.style.fontSize = '12px';
  locEl.style.marginTop = '6px';
  locEl.textContent = rec.location.label;
  wrapper.appendChild(locEl);

  const usersList =
    rec.detectedByType.length > 0
      ? rec.detectedByType.map((u) => `${u.type} (${u.count})`).join(', ')
      : 'None recorded';

  const usersEl = document.createElement('div');
  usersEl.style.fontSize = '11px';
  usersEl.style.color = '#C8D0CB';
  usersEl.style.marginTop = '6px';
  usersEl.textContent = `Road users: ${usersList}`;
  wrapper.appendChild(usersEl);

  const evEl = document.createElement('div');
  evEl.style.fontSize = '11px';
  evEl.style.color = '#929A94';
  evEl.style.marginTop = '5px';
  evEl.textContent = rec.evidenceSummary.slice(0, 140) + (rec.evidenceSummary.length > 140 ? '…' : '');
  wrapper.appendChild(evEl);

  const footEl = document.createElement('div');
  footEl.style.fontSize = '10px';
  footEl.style.color = '#7F8882';
  footEl.style.marginTop = '7px';
  footEl.style.paddingTop = '6px';
  footEl.style.borderTop = '1px solid #2E3632';
  footEl.textContent = `${formatShortDate(rec.investigationDate)} · ${rec.isDemoData ? 'DEMO DATA' : 'Actual Analysis'}`;
  wrapper.appendChild(footEl);

  return wrapper;
}

export function RiskMap({
  investigations,
  loading = false,
  apiError = null,
  onRetryLoad,
  onOpenInvestigation,
  onNavigate,
}: RiskMapProps) {
  const [riskFilter, setRiskFilter] = useState<RiskLevelFilter>('all');
  const [userTypeFilter, setUserTypeFilter] = useState<UserTypeFilter>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [tileMode, setTileMode] = useState<TileSourceMode>('osm-dark');
  const [tileError, setTileError] = useState<string | null>(null);
  const [tileRetryNonce, setTileRetryNonce] = useState(0);
  const [selectedRecord, setSelectedRecord] = useState<InvestigationRecord | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const tileSuccessCountRef = useRef(0);
  const tileErrorCountRef = useRef(0);

  // Filter all records by risk level, road-user type, and date
  const filteredRecords = useMemo(() => {
    return investigations.filter((r) => {
      if (riskFilter !== 'all' && r.overallSeverity !== riskFilter) {
        return false;
      }
      if (userTypeFilter !== 'all') {
        const hasType =
          r.detectedByType.some((u) => u.type === userTypeFilter) ||
          r.conflictEvents.some((e) => e.involvedUsers.includes(userTypeFilter));
        if (!hasType) return false;
      }
      if (dateFrom && r.investigationDate < dateFrom) return false;
      if (dateTo && r.investigationDate > dateTo) return false;
      return true;
    });
  }, [investigations, riskFilter, userTypeFilter, dateFrom, dateTo]);

  const mappedRecords = useMemo(
    () => filteredRecords.filter(hasValidCoordinates),
    [filteredRecords]
  );

  const unlocatedRecords = useMemo(
    () => filteredRecords.filter((r) => !hasValidCoordinates(r)),
    [filteredRecords]
  );

  const totalGeolocatedCount = useMemo(
    () => investigations.filter(hasValidCoordinates).length,
    [investigations]
  );

  const hasFilters =
    riskFilter !== 'all' || userTypeFilter !== 'all' || Boolean(dateFrom) || Boolean(dateTo);

  const resetFilters = () => {
    setRiskFilter('all');
    setUserTypeFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  // Initialize Leaflet map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [20.5937, 78.9629],
      zoom: 5,
      zoomControl: true,
      scrollWheelZoom: true,
      dragging: true,
    });

    // Dedicated tile pane so dark invert filter ONLY styles tiles, never markers or popups
    const tilePane = map.createPane('osmTilePane');
    tilePane.style.zIndex = '200';

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Ensure proper Leaflet sizing after Framer Motion transitions / layout changes
    const invalidate = () => {
      map.invalidateSize({ animate: false });
    };
    const t1 = window.setTimeout(invalidate, 120);
    const t2 = window.setTimeout(invalidate, 400);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(invalidate);
      resizeObserver.observe(container);
    }

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Attach / swap OpenStreetMap tile layer with real error tracking and fallback
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    tileSuccessCountRef.current = 0;
    tileErrorCountRef.current = 0;
    setTileError(null);

    const tilePane = map.getPane('osmTilePane');
    if (tilePane) {
      if (tileMode === 'osm-dark') {
        tilePane.classList.add('osm-dark-tiles');
      } else {
        tilePane.classList.remove('osm-dark-tiles');
      }
    }

    const url =
      tileMode === 'carto-fallback'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution =
      tileMode === 'carto-fallback'
        ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>'
        : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

    const layer = L.tileLayer(url, {
      pane: 'osmTilePane',
      attribution,
      maxZoom: 19,
      crossOrigin: true,
    });

    layer.on('tileload', () => {
      tileSuccessCountRef.current += 1;
      setTileError(null);
    });

    layer.on('tileerror', () => {
      tileErrorCountRef.current += 1;
      if (tileErrorCountRef.current >= 4 && tileSuccessCountRef.current === 0) {
        if (tileMode !== 'carto-fallback') {
          setTileMode('carto-fallback');
        } else {
          setTileError(
            'Unable to load OpenStreetMap tiles. Check network connectivity or retry below.'
          );
        }
      }
    });

    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [tileMode, tileRetryNonce]);

  // Refresh markers whenever investigations or filters change
  useEffect(() => {
    const map = mapRef.current;
    const group = markersLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (mappedRecords.length === 0) {
      return;
    }

    const bounds: L.LatLngExpression[] = [];

    mappedRecords.forEach((rec) => {
      const lat = rec.location.latitude!;
      const lng = rec.location.longitude!;
      const fillColor = SEVERITY_COLORS[rec.overallSeverity];
      const radius = rec.overallSeverity === 'High' ? 11 : rec.overallSeverity === 'Medium' ? 9 : 8;

      bounds.push([lat, lng]);

      // Outer subtle ring distinguishes actual uploaded analyses (solid bright border) from DEMO DATA (dashed subtle border)
      const marker = L.circleMarker([lat, lng], {
        radius,
        fillColor,
        color: rec.isDemoData ? '#171B1A' : '#F4F3ED',
        weight: rec.isDemoData ? 2 : 2.5,
        dashArray: rec.isDemoData ? '3 2' : undefined,
        opacity: 1,
        fillOpacity: 0.9,
      });

      marker.bindTooltip(
        `${rec.id} · ${SEVERITY_LABELS[rec.overallSeverity]} Risk`,
        { direction: 'top', offset: [0, -8] }
      );

      marker.bindPopup(buildPopupElement(rec));
      marker.on('click', () => {
        setSelectedRecord(rec);
      });

      marker.addTo(group);
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 13, { animate: true });
    } else if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [56, 56], maxZoom: 13 });
    }
  }, [mappedRecords]);

  useEffect(() => {
    if (selectedRecord && !mappedRecords.some((r) => r.id === selectedRecord.id)) {
      setSelectedRecord(mappedRecords[0] || null);
    } else if (!selectedRecord && mappedRecords.length > 0) {
      setSelectedRecord(mappedRecords[0]);
    }
  }, [mappedRecords, selectedRecord]);

  const handleRetryTiles = useCallback(() => {
    setTileMode('osm-dark');
    setTileRetryNonce((n) => n + 1);
    mapRef.current?.invalidateSize();
  }, []);

  const focusMarker = (rec: InvestigationRecord) => {
    setSelectedRecord(rec);
    if (mapRef.current && hasValidCoordinates(rec)) {
      mapRef.current.setView([rec.location.latitude!, rec.location.longitude!], 14, {
        animate: true,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs text-[#929A94]">Leaflet & OpenStreetMap · Open-Source Mapping</p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-[#F4F3ED]">
              Risk Map
            </h1>
            <p className="mt-1 text-sm text-[#B4BCB7]">
              Explore investigated sites with verified or user-provided coordinates. Records without coordinates are marked as location unavailable and never placed at a default pin.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center rounded-lg border border-[#2E3632] bg-[#171B1A] p-1 text-xs">
              <button
                type="button"
                onClick={() => setTileMode('osm-dark')}
                className={`rounded-md px-3 py-1.5 font-medium cursor-pointer whitespace-nowrap ${
                  tileMode !== 'osm-standard'
                    ? 'bg-[#252B28] text-[#FFB547]'
                    : 'text-[#929A94] hover:text-[#F4F3ED]'
                }`}
              >
                Dark OSM
              </button>
              <button
                type="button"
                onClick={() => setTileMode('osm-standard')}
                className={`rounded-md px-3 py-1.5 font-medium cursor-pointer whitespace-nowrap ${
                  tileMode === 'osm-standard'
                    ? 'bg-[#252B28] text-[#FFB547]'
                    : 'text-[#929A94] hover:text-[#F4F3ED]'
                }`}
              >
                Standard OSM
              </button>
            </div>
            {onRetryLoad && (
              <button
                type="button"
                onClick={onRetryLoad}
                disabled={loading}
                aria-label="Refresh map records"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#C8D0CB] hover:border-[#FFB547]/50 hover:text-[#F4F3ED] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Refresh</span>
              </button>
            )}
          </div>
        </div>

        {/* Filters: Risk Level, Road-User Type, Date Range */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#2E3632] pt-5 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="map-risk-filter" className="block text-[11px] font-medium text-[#929A94]">
              Risk level
            </label>
            <select
              id="map-risk-filter"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as RiskLevelFilter)}
              className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
            >
              <option value="all">All risk levels</option>
              <option value="High">High</option>
              <option value="Medium">Moderate</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div>
            <label htmlFor="map-user-filter" className="block text-[11px] font-medium text-[#929A94]">
              Road-user type
            </label>
            <select
              id="map-user-filter"
              value={userTypeFilter}
              onChange={(e) => setUserTypeFilter(e.target.value as UserTypeFilter)}
              className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
            >
              <option value="all">All road users</option>
              <option value="pedestrian">Pedestrian</option>
              <option value="bicycle">Bicycle</option>
              <option value="motorcycle">Motorcycle / Two-wheeler</option>
              <option value="car">Car</option>
              <option value="bus">Bus</option>
              <option value="truck">Truck</option>
            </select>
          </div>

          <div>
            <label htmlFor="map-date-from" className="block text-[11px] font-medium text-[#929A94]">
              From date
            </label>
            <input
              id="map-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="map-date-to" className="block text-[11px] font-medium text-[#929A94]">
              To date
            </label>
            <input
              id="map-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasFilters}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[#313935] bg-[#252B28] px-3 text-xs font-medium text-[#F4F3ED] hover:bg-[#2F3733] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Filters</span>
            </button>
          </div>
        </div>
      </section>

      {/* Investigations API Error State */}
      {apiError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-[#F06464]/45 bg-[#F06464]/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5 text-xs text-[#F8B4B4]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F06464]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#F4F3ED]">Could not load saved investigations from backend API</p>
              <p className="mt-0.5">{apiError}</p>
            </div>
          </div>
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#F06464] px-3.5 py-2 text-xs font-semibold text-[#171B1A] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Map + Details Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="relative overflow-hidden rounded-xl border border-[#313935] bg-[#171B1A] lg:col-span-8">
          {/* Actual Leaflet Canvas */}
          <div
            ref={mapContainerRef}
            className="h-[480px] min-h-[480px] w-full"
            aria-label="Interactive OpenStreetMap Risk Map"
          />

          {/* Tile load failure banner */}
          {tileError && (
            <div className="absolute left-3 right-3 top-3 z-[400] flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F06464]/50 bg-[#171B1A]/95 px-4 py-3 text-xs text-[#F8B4B4] shadow-xl">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#F06464]" aria-hidden="true" />
                <span>{tileError}</span>
              </div>
              <button
                type="button"
                onClick={handleRetryTiles}
                className="rounded-md bg-[#FFB547] px-3 py-1 font-semibold text-[#171B1A] cursor-pointer whitespace-nowrap"
              >
                Retry Tiles
              </button>
            </div>
          )}

          {/* Map Legend */}
          <div className="pointer-events-auto absolute bottom-8 left-3 z-[400] rounded-lg border border-[#313935] bg-[#171B1A]/92 px-3.5 py-2.5 text-[11px] shadow-lg backdrop-blur-sm">
            <p className="font-medium text-[#F4F3ED]">Legend</p>
            <div className="mt-1.5 space-y-1 text-[#C8D0CB]">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F06464]" />
                <span>High risk</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FFB547]" />
                <span>Moderate risk</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C6F36B]" />
                <span>Low risk</span>
              </div>
              <div className="mt-1.5 border-t border-[#2E3632] pt-1.5 text-[10px] text-[#929A94]">
                Solid rim: Actual analysis · Dashed rim: DEMO DATA
              </div>
            </div>
          </div>

          {/* Empty state overlay when no coordinates match */}
          {mappedRecords.length === 0 && !loading && (
            <div className="pointer-events-auto absolute inset-0 z-[390] flex items-center justify-center bg-[#171B1A]/72 p-6 backdrop-blur-[2px]">
              <div className="max-w-sm rounded-xl border border-[#313935] bg-[#202522] p-6 text-center shadow-2xl">
                <MapPin className="mx-auto h-7 w-7 text-[#FFB547]" aria-hidden="true" />
                <h2 className="mt-3 font-display text-base font-semibold text-[#F4F3ED]">
                  {totalGeolocatedCount === 0
                    ? 'No geolocated investigations yet'
                    : 'No mapped locations match filters'}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#929A94]">
                  {totalGeolocatedCount === 0
                    ? 'Upload a video in Video Investigator with latitude and longitude coordinates to plot real markers here.'
                    : 'Adjust the risk level, road-user type, or date range to display matching markers.'}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="rounded-lg bg-[#FFB547] px-3.5 py-2 text-xs font-semibold text-[#171B1A] cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  )}
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('video-investigator')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A433E] bg-[#252B28] px-3.5 py-2 text-xs font-medium text-[#F4F3ED] cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Upload Footage</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2E3632] bg-[#202522] px-4 py-3 text-xs text-[#929A94]">
            <span>
              Plotted:{' '}
              <span className="font-mono text-[#F4F3ED] tabular-nums">{mappedRecords.length}</span>{' '}
              location{mappedRecords.length !== 1 ? 's' : ''}
              {unlocatedRecords.length > 0 && (
                <>
                  {' '}·{' '}
                  <span className="font-mono text-[#FFB547] tabular-nums">
                    {unlocatedRecords.length}
                  </span>{' '}
                  location unavailable
                </>
              )}
            </span>
            <span className="text-[11px]">
              Tiles: {tileMode === 'carto-fallback' ? 'CARTO Dark (OSM fallback)' : 'OpenStreetMap'}
            </span>
          </div>
        </section>

        {/* Detailed Selected Marker Panel */}
        <aside className="flex flex-col rounded-xl border border-[#313935] bg-[#202522] p-6 lg:col-span-4">
          <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
            Investigation Marker Details
          </h2>
          {selectedRecord ? (
            <div className="mt-4 flex flex-1 flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[#FFB547] tabular-nums">
                      {selectedRecord.id}
                    </span>
                    <SeverityText severity={selectedRecord.overallSeverity} />
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold leading-snug text-[#F4F3ED]">
                    {selectedRecord.location.label}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-[#929A94] tabular-nums">
                    {hasValidCoordinates(selectedRecord)
                      ? `${selectedRecord.location.latitude!.toFixed(4)}, ${selectedRecord.location.longitude!.toFixed(4)}`
                      : 'Location unavailable'}
                    <span aria-hidden="true"> · </span>
                    {selectedRecord.isDemoData ? 'DEMO DATA' : 'Actual Analysis'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 border-y border-[#2E3632] py-3 text-xs">
                  <div>
                    <span className="text-[#929A94]">Investigation date</span>
                    <p className="mt-0.5 text-[#F4F3ED] tabular-nums">
                      {formatShortDate(selectedRecord.investigationDate)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#929A94]">Risk classification</span>
                    <p className="mt-0.5 font-medium text-[#F4F3ED]">
                      {SEVERITY_LABELS[selectedRecord.overallSeverity]} Risk
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium text-[#929A94]">Observed road-user types</p>
                  {selectedRecord.detectedByType.length === 0 ? (
                    <p className="mt-1 text-xs text-[#7F8882]">None recorded</p>
                  ) : (
                    <p className="mt-1 text-xs text-[#F4F3ED] capitalize">
                      {selectedRecord.detectedByType
                        .map((u) => `${u.type} (${u.count})`)
                        .join(' · ')}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-medium text-[#929A94]">Evidence summary</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#C8D0CB]">
                    {selectedRecord.evidenceSummary}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenInvestigation(selectedRecord)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#FFB547] px-4 py-2.5 text-xs font-semibold text-[#171B1A] hover:bg-[#FFC469] cursor-pointer"
              >
                <span>Open Full Investigation</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="mt-6 flex flex-1 flex-col items-center justify-center text-center text-xs text-[#929A94]">
              <MapPin className="h-7 w-7 text-[#5A655F]" aria-hidden="true" />
              <p className="mt-2">
                {mappedRecords.length === 0
                  ? 'No mapped investigation matches the active selection.'
                  : 'Select a marker on the map to inspect its evidence summary.'}
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Mapped Sites Quick Selector & Location Unavailable List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {mappedRecords.length > 0 && (
          <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
            <h2 className="font-display text-sm font-semibold text-[#F4F3ED]">
              Plotted Sites ({mappedRecords.length})
            </h2>
            <div className="mt-3 divide-y divide-[#2E3632]">
              {mappedRecords.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => focusMarker(rec)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-xs transition-colors hover:text-[#FFB547] cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[#FFB547] tabular-nums">{rec.id}</span>
                    <span className="mx-1.5 text-[#5A655F]">·</span>
                    <span className="text-[#F4F3ED]">{rec.location.label}</span>
                    <div className="mt-0.5 text-[10px] text-[#7F8882]">
                      {rec.isDemoData ? 'DEMO DATA' : 'Actual Analysis'} · {formatShortDate(rec.investigationDate)}
                    </div>
                  </div>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: SEVERITY_COLORS[rec.overallSeverity] }}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3ED]">
            <Info className="h-4 w-4 text-[#FFB547]" aria-hidden="true" />
            <span>Location Unavailable ({unlocatedRecords.length})</span>
          </div>
          <p className="mt-1 text-xs text-[#929A94]">
            Investigations without valid latitude/longitude coordinates are listed here and never plotted at fabricated coordinates.
          </p>
          {unlocatedRecords.length === 0 ? (
            <p className="mt-4 text-xs text-[#7F8882]">
              All filtered investigations include coordinates.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#2E3632]">
              {unlocatedRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[#FFB547] tabular-nums">{rec.id}</span>
                    <span className="mx-1.5 text-[#5A655F]">·</span>
                    <span className="text-[#F4F3ED]">{rec.filename}</span>
                    <div className="mt-0.5 text-[10px] text-[#929A94]">
                      Location unavailable · {rec.isDemoData ? 'DEMO DATA' : 'Actual Analysis'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenInvestigation(rec)}
                    className="font-medium text-[#FFB547] hover:underline cursor-pointer"
                  >
                    View Report
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
