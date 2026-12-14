import { defineConfig } from 'vitest/config';

// GitHub Pages 프로젝트 사이트: https://dmlwjd85.github.io/wordverse/
export default defineConfig({
  base: '/wordverse/',
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,js}'],
  },
});
