import { Circle, CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const defaultCenter = [13.0827, 80.2707];
function MapClick({ onChoose }) { useMapEvents({ click(event) { onChoose(event.latlng); } }); return null; }
function Recenter({ position }) { const map = useMap(); map.setView(position, Math.max(map.getZoom(), 15)); return null; }

export default function LocationMap({ latitude, longitude, radius, onChoose }) {
  const valid = latitude !== '' && longitude !== '' && latitude !== null && longitude !== null && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));
  const center = valid ? [Number(latitude), Number(longitude)] : defaultCenter;
  return <div className="location-map"><MapContainer center={center} zoom={valid ? 16 : 5} scrollWheelZoom className="map-canvas">
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    <MapClick onChoose={onChoose} />{valid && <><Recenter position={center} /><Circle center={center} radius={Number(radius) || 150} pathOptions={{ color: '#376be8', fillColor: '#376be8', fillOpacity: 0.12 }} /><CircleMarker center={center} radius={7} pathOptions={{ color: '#fff', weight: 2, fillColor: '#376be8', fillOpacity: 1 }} /></>}
  </MapContainer><div className="map-hint">Click the map to place the office pin. The shaded area is its attendance boundary.</div></div>;
}
