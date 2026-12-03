// CommonJS entry point for cPanel / Phusion Passenger (Spaceship Hosting)
import('./src/index.js').catch((err) => {
  console.error('Failed to start BD School Management Backend:', err);
  process.exit(1);
});
