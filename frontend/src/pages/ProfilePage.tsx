import { useState } from 'react';
import { api } from '../api/client';
import type { User } from '../types/donum';

interface ProfilePageProps {
  user: User;
  onUserUpdated: (user: User) => void;
}

export function ProfilePage({ user, onUserUpdated }: ProfilePageProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone || '');
  const [address, setAddress] = useState(user.address || '');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await api.updateProfile({
        fullName,
        email,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        newPassword: newPassword.trim() || undefined,
      });
      onUserUpdated(res.user);
      setNewPassword('');
      setFeedback({ kind: 'ok', text: 'Profile updated successfully.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full overflow-x-hidden">
      <section className="relative overflow-hidden bg-[#6e0f1c] px-4 pb-20 pt-10 text-white sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-24 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[#871828] opacity-60" />
          <div className="absolute -right-16 top-0 h-64 w-64 rounded-full bg-[#871828] opacity-40" />
        </div>
        <div className="relative z-10 mx-auto max-w-2xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#ffb4ba]">
            {user.role} account · @{user.username}
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Account Profile
          </h1>
          <p className="mt-1 text-sm text-white/80">
            Update your contact details used on official Section 80G tax receipts and field rosters.
          </p>
        </div>
      </section>

      <main className="relative z-10 mx-auto -mt-10 max-w-2xl px-4 pb-16 sm:px-6">
        <div className="sahaay-elevated p-6 sm:p-8">

        {feedback && (
          <div
            role="status"
            className="mt-5 rounded-lg px-4 py-3 text-sm font-medium"
            style={{
              backgroundColor: feedback.kind === 'ok' ? 'var(--ok-soft)' : 'var(--danger-soft)',
              color: feedback.kind === 'ok' ? 'var(--ok)' : 'var(--danger)',
            }}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Full name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="sahaay-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="sahaay-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91-..."
                className="sahaay-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Address / Sector
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="City, State"
                className="sahaay-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
              New password (leave blank to keep current)
            </label>
            <input
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="sahaay-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="sahaay-btn-primary px-6 py-2.5 text-sm disabled:opacity-60"
            >
              {saving ? 'Saving changes...' : 'Save profile'}
            </button>
          </div>
        </form>
      </div>
      </main>
    </div>
  );
}
