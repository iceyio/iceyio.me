import './app.css';
import { mountMeter } from './lib/meter.ts';

const canvas = document.getElementById('meter') as HTMLCanvasElement | null;
if (canvas) mountMeter(canvas);
