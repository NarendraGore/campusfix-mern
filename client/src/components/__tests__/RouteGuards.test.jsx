import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import ProtectedRoute from '../ProtectedRoute.jsx';
import PublicRoute from '../PublicRoute.jsx';
import { makeAuth, makeResident, renderWithProviders } from '../../test/testUtils.jsx';

function renderProtected(auth) {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<div>Login Screen</div>} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<div>Protected Content</div>} />
      </Route>
    </Routes>,
    { route: '/', auth }
  );
}

function renderPublic(auth) {
  return renderWithProviders(
    <Routes>
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<div>Login Screen</div>} />
      </Route>
      <Route path="/" element={<div>Home Screen</div>} />
    </Routes>,
    { route: '/login', auth }
  );
}

describe('Route guards', () => {
  it('redirects an unauthenticated user from a protected route to /login', async () => {
    renderProtected(makeAuth());

    expect(await screen.findByText('Login Screen')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('renders protected content for an authenticated user', async () => {
    renderProtected(makeResident());

    expect(await screen.findByText('Protected Content')).toBeInTheDocument();
  });

  it('redirects an authenticated user away from public auth pages', async () => {
    renderPublic(makeResident());

    expect(await screen.findByText('Home Screen')).toBeInTheDocument();
    expect(screen.queryByText('Login Screen')).not.toBeInTheDocument();
  });
});
