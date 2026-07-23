import { ManageEmployeesForm} from "./pages/ManageEmployeesForm.tsx";
import { MainMenu } from './pages/MainMenu';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './App.css'
import { AuthProvider, useAuth } from "./hooks/useAuth.tsx";
import Documents from "./pages/Documents";
import { Archive } from './pages/Archive';
import { Notifications } from './pages/Notifications';
import { About} from "./pages/About.tsx";
import {Footer} from "./components/Footer.tsx";
import { Credit } from './pages/Credit.tsx';
import { CommandPalette } from './components/CommandPalette'
import { Dashboard } from './pages/Dashboard.tsx';

function RootRoute() {
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? <Dashboard /> : <MainMenu />;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, isLoading } = useAuth();
    if (isLoading) return null;
    return isAuthenticated ? <>{children}</> : <Navigate to="/" />;
}

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <CommandPalette />
                <Routes>
                    <Route path="/" element={<RootRoute />}/>
                    <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>}/>
                    <Route path="/documents" element={<ProtectedRoute><Documents /></ProtectedRoute>} />
                    <Route path="/manageemployees" element={<ProtectedRoute><ManageEmployeesForm /></ProtectedRoute>} />
                    <Route path="/archive" element={<ProtectedRoute><Archive /></ProtectedRoute>}/>
                    <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
                    <Route path="/about" element={<About />}/>
                    <Route path="/credit" element={<Credit />}/>
                </Routes>
                <Footer />
            </BrowserRouter>
        </AuthProvider>
    );
}
