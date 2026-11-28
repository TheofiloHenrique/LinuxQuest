import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('renders the application heading and sample command', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Linux Quest' })).toBeInTheDocument();
    expect(screen.getByText('pwd')).toBeInTheDocument();
    expect(screen.getByText('/home/quest')).toBeInTheDocument();
  });
});
