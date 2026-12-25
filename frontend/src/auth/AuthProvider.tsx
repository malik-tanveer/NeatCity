import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { User } from 'firebase/auth';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { apiService, firebaseConfigured, type ApiUser } from '../lib/api';
import { firebaseAuth } from '../lib/firebase';

export interface CitizenRegistrationDraft {
  name: string;
  email: string;
  phone: string;
  city: string;
  district: string;
  area: string;
  address: string;
}

export interface InviteRegistrationDraft {
  token: string;
  name: string;
  email: string;
  phone: string;
  area: string;
  address?: string;
}

const verificationSettings = (redirectPath = '/login') => ({
  url: `${window.location.origin}${redirectPath}`,
  handleCodeInApp: false,
});

type AuthContextValue = {
  firebaseUser: User | null;
  profile: ApiUser | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<ApiUser>;
  refreshProfile: () => Promise<ApiUser | null>;
  updateAccount: (
    data: Partial<Pick<ApiUser, 'name' | 'phone' | 'city' | 'district' | 'area' | 'address' | 'photo_path'>>
  ) => Promise<ApiUser>;
  signOutUser: () => Promise<void>;
  registerCitizen: (
    profile: CitizenRegistrationDraft,
    password: string
  ) => Promise<{ verificationSent: boolean; error?: string }>;
  registerFromInvite: (
    draft: InviteRegistrationDraft,
    password: string
  ) => Promise<{ verificationSent: boolean; error?: string }>;
  completeInviteIfSignedIn: (draft: InviteRegistrationDraft) => Promise<ApiUser>;
  sendVerification: (redirectPath?: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);

  const activatePendingDraft = useCallback(async (user: User) => {
    if (!user.emailVerified || !user.email) return;
    const email = user.email.toLowerCase();

    const inviteKey = `neatcity-invite:${email}`;
    const rawInvite = localStorage.getItem(inviteKey);
    if (rawInvite) {
      const draft = JSON.parse(rawInvite) as InviteRegistrationDraft;
      await user.getIdToken(true);
      await apiService.acceptInvitation({
        token: draft.token,
        name: draft.name,
        phone: draft.phone,
        area: draft.area,
        address: draft.address || '',
      });
      localStorage.removeItem(inviteKey);
      return;
    }

    const citizenKey = `neatcity-citizen:${email}`;
    const rawCitizen = localStorage.getItem(citizenKey);
    if (rawCitizen) {
      const draft = JSON.parse(rawCitizen) as CitizenRegistrationDraft;
      await user.getIdToken(true);
      await apiService.registerCitizen(draft);
      localStorage.removeItem(citizenKey);
    }
  }, []);

  useEffect(() => {
    if (!firebaseAuth) {
      setLoading(false);
      return;
    }
    return onAuthStateChanged(firebaseAuth, async (user) => {
      setFirebaseUser(user);
      setProfile(null);
      if (user?.emailVerified) {
        try {
          await activatePendingDraft(user);
          const next = await apiService.me();
          setProfile(next);
        } catch {
          setProfile(null);
        }
      }
      setLoading(false);
    });
  }, [activatePendingDraft]);

  const refreshProfile = useCallback(async () => {
    if (!firebaseAuth?.currentUser) {
      setProfile(null);
      return null;
    }
    await firebaseAuth.currentUser.getIdToken(true);
    const next = await apiService.me();
    setProfile(next);
    return next;
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!firebaseAuth) {
        throw new Error('Firebase is not configured. Add Firebase web app keys in frontend/.env.');
      }
      let user: User;
      try {
        ({ user } = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password));
      } catch (err) {
        throw new Error(loginErrorMessage(err));
      }
      await user.reload();
      if (!user.emailVerified) {
        await sendEmailVerification(user, verificationSettings('/login')).catch(() => undefined);
        throw new Error('Please verify your email address using the link sent to your inbox, then sign in again.');
      }
      await user.getIdToken(true);
      try {
        await activatePendingDraft(user);
        const next = await apiService.me();
        setProfile(next);
        return next;
      } catch (err) {
        throw new Error(loginErrorMessage(err));
      }
    },
    [activatePendingDraft]
  );

  const signOutUser = useCallback(async () => {
    if (firebaseAuth) {
      await signOut(firebaseAuth);
    }
    setProfile(null);
  }, []);

  const updateAccount = useCallback(
    async (
      data: Partial<Pick<ApiUser, 'name' | 'phone' | 'city' | 'district' | 'area' | 'address' | 'photo_path'>>
    ) => {
      const next = await apiService.updateProfile(data);
      setProfile(next);
      if (firebaseAuth?.currentUser && data.name) {
        await updateProfile(firebaseAuth.currentUser, { displayName: data.name }).catch(() => undefined);
      }
      return next;
    },
    []
  );

  // Public self-registration is strictly Citizen-only. Operational accounts require invitations.
  const registerCitizen = useCallback(async (draft: CitizenRegistrationDraft, password: string) => {
    if (!firebaseAuth) {
      throw new Error('Firebase is not configured. Add Firebase keys in frontend/.env.');
    }
    const { user } = await createUserWithEmailAndPassword(firebaseAuth, draft.email.trim(), password);
    await updateProfile(user, { displayName: draft.name.trim() });
    localStorage.setItem(`neatcity-citizen:${draft.email.trim().toLowerCase()}`, JSON.stringify(draft));
    setFirebaseUser(user);
    try {
      await sendEmailVerification(user, verificationSettings('/login'));
      return { verificationSent: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Firebase could not send the verification email.';
      return { verificationSent: false, error: message };
    }
  }, []);

  const registerFromInvite = useCallback(async (draft: InviteRegistrationDraft, password: string) => {
    if (!firebaseAuth) {
      throw new Error('Firebase is not configured. Add Firebase keys in frontend/.env.');
    }
    const email = draft.email.trim().toLowerCase();
    const { user } = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    await updateProfile(user, { displayName: draft.name.trim() });
    localStorage.setItem(`neatcity-invite:${email}`, JSON.stringify({ ...draft, email }));
    setFirebaseUser(user);
    try {
      await sendEmailVerification(user, verificationSettings('/login'));
      return { verificationSent: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Firebase could not send the verification email.';
      return { verificationSent: false, error: message };
    }
  }, []);

  const completeInviteIfSignedIn = useCallback(async (draft: InviteRegistrationDraft) => {
    if (!firebaseAuth?.currentUser) {
      throw new Error('Sign in with the invited email address first.');
    }
    await firebaseAuth.currentUser.reload();
    if (!firebaseAuth.currentUser.emailVerified) {
      throw new Error('Verify your email address before accepting this invitation.');
    }
    await firebaseAuth.currentUser.getIdToken(true);
    const created = await apiService.acceptInvitation({
      token: draft.token,
      name: draft.name,
      phone: draft.phone,
      area: draft.area,
      address: draft.address || '',
    });
    await firebaseAuth.currentUser.getIdToken(true);
    setProfile(created);
    return created;
  }, []);

  const sendVerification = useCallback(
    async (redirectPath = '/login') => {
      if (!firebaseUser) throw new Error('Sign in first.');
      await sendEmailVerification(firebaseUser, verificationSettings(redirectPath));
    },
    [firebaseUser]
  );

  const value = useMemo(
    () => ({
      firebaseUser,
      profile,
      loading,
      configured: firebaseConfigured,
      signIn,
      refreshProfile,
      updateAccount,
      signOutUser,
      registerCitizen,
      registerFromInvite,
      completeInviteIfSignedIn,
      sendVerification,
    }),
    [
      firebaseUser,
      profile,
      loading,
      signIn,
      refreshProfile,
      updateAccount,
      signOutUser,
      registerCitizen,
      registerFromInvite,
      completeInviteIfSignedIn,
      sendVerification,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function loginErrorMessage(error: unknown): string {
  const value = error as {
    code?: string;
    message?: string;
    response?: { status?: number; data?: { detail?: string; error?: { message?: string } } };
  };
  const code = value?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
    return 'Email or password is incorrect, or this email does not have an account yet.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'This email already has an account. Sign in or reset your password instead.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is disabled in Firebase Authentication.';
  }
  if (code === 'auth/unauthorized-continue-uri') {
    return 'This site domain must be added to Firebase Authentication → Authorized domains.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many requests. Please wait a few minutes and try again.';
  }
  if (code === 'auth/network-request-failed' || value?.message?.includes('Network Error')) {
    return 'Could not reach Firebase or the NeatCity API. Check your connection and server status.';
  }
  if (value?.response?.status === 403) {
    return (
      value.response.data?.error?.message ||
      value.response.data?.detail ||
      'Access denied. Citizens need a verified profile; operational roles require an approved invitation.'
    );
  }
  if (value?.response?.status === 401) {
    return 'Your sign-in token was rejected by the API. Confirm frontend and backend use the same Firebase project.';
  }
  return (
    value?.response?.data?.error?.message ||
    value?.response?.data?.detail ||
    value?.message ||
    'Authentication failed. Please try again.'
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
