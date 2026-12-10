export const SERVER_CONFIG = {
  projectName: 'FleetGuard – Vehicle Speed Monitoring System',
  port: Number(process.env.PORT) || 5000,
  speedThresholdKmh: Number(process.env.SPEED_THRESHOLD_KMH) || 60,
  speedUnit: 'km/h',
};
