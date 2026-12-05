// Demo configuration: neighbourhood centres around Jakarta that HR can pick as an employee's home area.
// They are public area centroids, not anyone's address. A real deployment would geocode the employee's address.
export interface Area { label: string; latitude: number; longitude: number }
export const HOME_AREAS: Area[] = [
  { label: 'Menteng, Jakarta Pusat', latitude: -6.196, longitude: 106.833 },
  { label: 'Pondok Indah, Jakarta Selatan', latitude: -6.265, longitude: 106.784 },
  { label: 'Kemang, Jakarta Selatan', latitude: -6.26, longitude: 106.814 },
  { label: 'Kelapa Gading, Jakarta Utara', latitude: -6.158, longitude: 106.905 },
  { label: 'Cengkareng, Jakarta Barat', latitude: -6.149, longitude: 106.735 },
  { label: 'Cibubur, Jakarta Timur', latitude: -6.369, longitude: 106.894 },
  { label: 'Bekasi Barat, Bekasi', latitude: -6.234, longitude: 106.99 },
  { label: 'Beji, Depok', latitude: -6.402, longitude: 106.794 },
  { label: 'Cipondoh, Tangerang', latitude: -6.178, longitude: 106.63 },
  { label: 'Bintaro, Tangerang Selatan', latitude: -6.272, longitude: 106.722 },
  { label: 'BSD City, Tangerang Selatan', latitude: -6.302, longitude: 106.652 },
  { label: 'Bogor Tengah, Bogor', latitude: -6.595, longitude: 106.816 },
];
export const RADIUS_OPTIONS = [50, 100, 200, 300, 500];
