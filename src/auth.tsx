import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { 
  onAuthStateChange, 
  signIn, 
  signUp, 
  signOut, 
  User,
  updateProfileImage,
  changePassword,
  forgotPassword,
  checkEmailAvailability,
  checkUsernameAvailability
} from './firebaseAuth';
import { wipe } from './wipe';

const dashboardReady = () => !!document.querySelector('.app .page') && !document.querySelector('.loading-screen');

interface AuthContextType {
    user: User | null;
    firebaseUser: FirebaseUser | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<User>;
    signup: (username: string, email: string, password: string) => Promise<User>;
    logout: () => Promise<void>;
    updateProfile: (profileImage: string) => Promise<void>;
    updatePassword: (newPassword: string) => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
    checkEmail: (email: string) => Promise<boolean>;
    checkUsername: (username: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
    const [loading, setLoading] = useState(true);

    // While the form is signing someone in, the listener below must not open the
    // dashboard early: enter() does that behind the welcome animation.
    const entering = useRef(false);

    const accept = useCallback((userData: User | null) => {
        setUser(userData);
        setFirebaseUser(userData ? { uid: userData.uid, email: userData.email } as FirebaseUser : null);
        // Store userId for API calls
        if (userData) {
            localStorage.setItem('currentUserId', userData.uid);
            localStorage.setItem('pmd_user', JSON.stringify(userData));
        } else {
            localStorage.removeItem('currentUserId');
            localStorage.removeItem('pmd_user');
        }
        setLoading(false);
    }, []);

    const enter = useCallback(async (request: Promise<User>, title: (u: User) => string, text: string) => {
        entering.current = true;
        try {
            const userData = await request;
            await wipe(() => accept(userData), { ready: dashboardReady, title: title(userData), text });
            return userData;
        } finally {
            entering.current = false;
        }
    }, [accept]);

    useEffect(() => {
        let cancelled = false;
        const unsubscribe = onAuthStateChange(async (userData) => {
            if (cancelled || (userData && entering.current)) return;
            accept(userData);
        });

        return () => {
            cancelled = true;
            unsubscribe();
        };
    }, [accept]);

    const login = useCallback(async (email: string, password: string) => {
        return enter(signIn(email, password), u => `Welcome back, ${u.username}`, 'Opening your dashboard');
    }, [enter]);

    const signup = useCallback(async (username: string, email: string, password: string) => {
        return enter(signUp(username, email, password), u => `You're in, ${u.username}`, 'Your dashboard is ready');
    }, [enter]);

    const logout = useCallback(async () => {
        await signOut();
        setUser(null);
        setFirebaseUser(null);
        localStorage.removeItem('currentUserId');
        localStorage.removeItem('pmd_user');
    }, []);

    const updateProfile = useCallback(async (profileImage: string) => {
        if (!user) throw new Error('No authenticated user');
        await updateProfileImage(user.uid, profileImage);
        setUser({ ...user, profileImage });
    }, [user]);

    const updatePassword = useCallback(async (newPassword: string) => {
        await changePassword(newPassword);
    }, []);

    const resetPassword = useCallback(async (email: string) => {
        await forgotPassword(email);
    }, []);

    const checkEmail = useCallback(async () => {
        return await checkEmailAvailability();
    }, []);

    const checkUsername = useCallback(async (username: string) => {
        return await checkUsernameAvailability(username);
    }, []);

    return (
        <AuthContext.Provider value={{ 
            user, 
            firebaseUser,
            loading, 
            login, 
            signup, 
            logout,
            updateProfile,
            updatePassword,
            resetPassword,
            checkEmail,
            checkUsername
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = (): AuthContextType => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
    return ctx;
};