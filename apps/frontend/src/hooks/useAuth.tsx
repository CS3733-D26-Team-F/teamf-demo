import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { DOMAIN } from '../const';

interface User {
    empid: number;
    username: string;
    persona: string | null;
    first_name: string | null;
    last_name: string | null;
    pfp_URL: string | null;
}

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (username: string, password: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const savedUser = localStorage.getItem('authUser');
        if (savedUser) {
            try {
                setUser(JSON.parse(savedUser));
            } catch {
                localStorage.removeItem('authUser');
            }
        }
        setIsLoading(false);
    }, []);

    const login = async (username: string, password: string) => {
        const res = await fetch(`${DOMAIN}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        });

        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || 'Login failed');
        }

        const data = await res.json();
        const employee = data.employee;

        const userData: User = {
            empid: employee.empid,
            username: employee.username,
            persona: employee.persona,
            first_name: employee.first_name,
            last_name: employee.last_name,
            pfp_URL: employee.pfp_URL,
        };

        setUser(userData);
        localStorage.setItem('authUser', JSON.stringify(userData));
        localStorage.setItem('username', employee.username);
        localStorage.setItem('persona', employee.persona || 'Guest');
        localStorage.setItem('first_name', employee.first_name || employee.username);
        localStorage.setItem('empid', String(employee.empid));
        if (employee.pfp_URL) {
            localStorage.setItem('pfp_URL', employee.pfp_URL);
            localStorage.setItem('profilePicture', employee.pfp_URL);
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('authUser');
        localStorage.removeItem('username');
        localStorage.removeItem('persona');
        localStorage.removeItem('first_name');
        localStorage.removeItem('empid');
        localStorage.removeItem('pfp_URL');
        localStorage.removeItem('profilePicture');
        sessionStorage.removeItem('chatHistory');
    };

    return (
        <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextType {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
}
