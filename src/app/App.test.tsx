import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import { App } from './App';

describe('App', () => {
  it('renders the learning map route with navigation', async () => {
    render(<App />);

    expect(
      await screen.findByRole('heading', { level: 1, name: /mapa de aprendizado|learning map/i }),
    ).toBeInTheDocument();
  });
});
