import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import LoginPage from '../LoginPage.jsx';
import { makeAuth, renderWithProviders } from '../../test/testUtils.jsx';

function renderLogin(auth = makeAuth()) {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<div>Dashboard Home</div>} />
    </Routes>,
    { route: '/login', auth }
  );
}

describe('LoginPage', () => {
  it('shows required errors on empty submit and does not call the API', async () => {
    const user = userEvent.setup();
    const auth = makeAuth();
    renderLogin(auth);

    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('shows the server error message when login fails', async () => {
    const user = userEvent.setup();
    const auth = makeAuth();
    auth.login.mockRejectedValue({
      response: { status: 401, data: { success: false, message: 'Invalid email or password' } },
    });
    renderLogin(auth);

    await user.type(screen.getByLabelText('Email address'), 'rohan@example.com');
    await user.type(screen.getByLabelText('Password'), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(auth.login).toHaveBeenCalledWith({
      email: 'rohan@example.com',
      password: 'WrongPass1',
    });
  });

  it('logs in and navigates to the dashboard on success', async () => {
    const user = userEvent.setup();
    const auth = makeAuth();
    auth.login.mockResolvedValue({ id: 'r1', role: 'resident' });
    renderLogin(auth);

    await user.type(screen.getByLabelText('Email address'), '  rohan@example.com ');
    await user.type(screen.getByLabelText('Password'), 'Passw0rd1');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Dashboard Home')).toBeInTheDocument();
    expect(auth.login).toHaveBeenCalledWith({
      email: 'rohan@example.com',
      password: 'Passw0rd1',
    });
  });
});
