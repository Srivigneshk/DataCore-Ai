import { env } from '../config/env.js';

export interface MediaAsset {
  key: string;
  title: string;
  url: string;
  provider: 'cloudinary' | 'local-svg';
}

export function getHardwareMediaCatalog(): MediaAsset[] {
  const cloudName = env.CLOUDINARY_CLOUD_NAME?.trim();
  if (cloudName) {
    const base = `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto/datacore`;
    return [
      { key: 'hero-datacenter', title: 'AI Hyperscale Pod', url: `${base}/hero-datacenter.png`, provider: 'cloudinary' },
      { key: 'gpu-cluster', title: 'Liquid-Cooled GPU Rack', url: `${base}/gpu-cluster.png`, provider: 'cloudinary' },
      { key: 'silicon-die', title: 'Next-Gen Server Silicon', url: `${base}/silicon-die.png`, provider: 'cloudinary' },
    ];
  }

  return [
    { key: 'hero-datacenter', title: 'AI Hyperscale Pod', url: '/assets/datacenter-pod', provider: 'local-svg' },
    { key: 'gpu-cluster', title: 'Liquid-Cooled GPU Rack', url: '/assets/gpu-rack', provider: 'local-svg' },
    { key: 'silicon-die', title: 'Next-Gen Server Silicon', url: '/assets/silicon-architecture', provider: 'local-svg' },
  ];
}
