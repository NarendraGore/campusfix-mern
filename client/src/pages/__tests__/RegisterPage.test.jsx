import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import RegisterPage from '../RegisterPage.jsx';
import { makeAuth, renderWithProviders } from '../../test/testUtils.jsx';

function renderRegister(auth = makeAuth()) {
  return renderWithProviders(
    <Routes>
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<div>Registered Home</div>} />
    </Routes>,
    { route: '/register', auth }
  );
}

describe('RegisterPage', () => {
  it('blocks submit when confirm password does not match', async () => {
    const user = userEvent.setup();
    const auth = makeAuth();
    renderRegister(auth);

    await user.type(screen.getByLabelText('Full name'), 'Rohan Mehta');
    await user.type(screen.getByLabelText('Email address'), 'rohan@example.com');
    await user.type(screen.getByLabelText('Password'), 'Passw0rd1');
    await user.type(screen.getByLabelText('Confirm password'), 'Passw0rd2');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('registers with trimmed values and navigates to the dashboard', async () => {
    const user = userEvent.setup();
    const auth = makeAuth();
    auth.register.mockResolvedValue({ id: 'r1', role: 'resident' });
    renderRegister(auth);

    await user.type(screen.getByLabelText('Full name'), '  Rohan Mehta ');
    await user.type(screen.getByLabelText('Email address'), ' Rohan@Example.com ');
    await user.type(screen.getByLabelText('Password'), 'Passw0rd1');
    await user.type(screen.getByLabelText('Confirm password'), 'Passw0rd1');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Registered Home')).toBeInTheDocument();
    expect(auth.register).toHaveBeenCalledWith({
      name: 'Rohan Mehta',
      email: 'Rohan@Example.com',
      password: 'Passw0rd1',
    });
  });
});
