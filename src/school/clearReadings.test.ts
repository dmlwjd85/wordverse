import {it, expect, vi} from 'vitest'
import {part} from './index'
import {startFeed} from '../malbitFeed'

it('distinguishes clapping, heartbeat and combat while keeping one colour for 搏', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')))
  try { await startFeed() } finally { vi.unstubAllGlobals() }
  const clap=part('박','拍','拍手')
  const beat=part('박','搏','脈搏')
  const fight=part('박','搏','肉搏')
  expect(clap).toMatchObject({meaning:'손뼉 칠',color:'#FFE264'})
  expect(beat).toMatchObject({meaning:'뛸',color:'#FF86C6'})
  expect(fight).toMatchObject({meaning:'맞붙을',color:beat?.color,key:beat?.key})
  expect(part('박','薄','肉薄戰')?.meaning).toBe('맞붙을')
  expect(part('박','薄','肉薄')?.meaning).toBe('다가설')
  expect(part('박','薄','薄紙')?.meaning).toBe('얇을')
  expect(part('금','金','稅金')?.meaning).toBe('돈')
  expect(part('리','利','銳利')?.meaning).toBe('날카로울')
  expect(part('세','稅','納稅')?.meaning).toBe('구실(세금)')
  expect(part('봉','峰')?.meaning).not.toEqual(part('봉','峯')?.meaning)
})
