import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthContext } from '../context/authContext.js';

export function makeAuth(overrides = {}) {
  return {
    user: null,
    token: null,
    isLoading: false,
    isAuthenticated: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...overrides,
  };
}

export function makeResident(overrides = {}) {
  const user = { id: 'r1', name: 'Rohan Mehta', email: 'rohan@example.com', role: 'resident' };
  return makeAuth({ user, token: 'token', isAuthenticated: true, ...overrides });
}

export function makeAdmin(overrides = {}) {
  const user = { id: 'a1', name: 'Campus Admin', email: 'admin@example.com', role: 'admin' };
  return makeAuth({ user, token: 'token', isAuthenticated: true, ...overrides });
}

export function renderWithProviders(ui, { route = '/', auth = makeAuth() } = {}) {
  return {
    auth,
    ...render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </AuthContext.Provider>
    ),
  };
}
