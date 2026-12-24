import { WarpText } from './warptext.js';
WarpText(document.getElementById('heroTitle'), {
  text: 'the only limit is your mind.',
  color: '#ffffff',
  fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
  fontWeight: 300,
  fontSize: 'clamp(2.2rem, 5.6vw, 6.2rem)',
  letterSpacing: '-0.025em',
  warpStrength: 0.08, warpScale: 1.7, speed: 0.55, lens: 'bulge', intro: false,
  pointerInfluence: 0.42, pointerStrength: 0.38, refraction: 0.018, chromatic: 0.35, idleDrift: 0.2
});
