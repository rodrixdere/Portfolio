import { play, type BurstStart } from './burst'

self.onmessage = ({ data }: MessageEvent<BurstStart & { canvas: OffscreenCanvas }>) => {
  const ctx = data.canvas.getContext('2d')
  if (ctx) play(ctx, data)
}
