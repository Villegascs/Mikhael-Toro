import { WarpText } from './warptext.js';
WarpText(document.getElementById('heroTitle'), {
  text: 'Elite Downhill Racer.',
  color: '#ffffff',
  fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
  fontWeight: 300,
  fontSize: 'clamp(2.4rem, 6.2vw, 6.5rem)',
  letterSpacing: '-0.03em',
  warpStrength: 0.08, warpScale: 1.7, speed: 0.55, lens: 'bulge', intro: false,
  pointerInfluence: 0.42, pointerStrength: 0.38, refraction: 0.018, chromatic: 0.35, idleDrift: 0.2
});
