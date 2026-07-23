import { useState } from 'react';
import { Button, TextInput, Stack, Text, Alert, Modal, Box } from "@mantine/core";
import { useAuth } from "../../hooks/useAuth.tsx";
import { useNavigate } from 'react-router-dom';

function LoginModal() {
    const { login, isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const [opened, setOpened] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await login(username, password);
            setOpened(false);
            navigate('/dashboard');
        } catch (err: any) {
            setError(err.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    }

    function handleClose() {
        setOpened(false);
        setError('');
        setUsername('');
        setPassword('');
    }

    if (isAuthenticated) return null;

    return (
        <>
            <Button
                variant="default"
                size="xl"
                onClick={() => setOpened(true)}
            >
                Get Started
            </Button>

            <Modal
                opened={opened}
                onClose={handleClose}
                title="Sign In"
                centered
                size="sm"
                styles={{
                    title: { fontWeight: 700, fontSize: '1.1rem' },
                }}
            >
                <form onSubmit={handleSubmit}>
                    <Stack gap="md">
                        {error && (
                            <Alert color="red" variant="light">
                                {error}
                            </Alert>
                        )}
                        <TextInput
                            label="Username"
                            placeholder="Enter your username"
                            value={username}
                            onChange={(e) => setUsername(e.currentTarget.value)}
                            required
                            autoFocus
                        />
                        <TextInput
                            label="Password"
                            placeholder="Enter your password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.currentTarget.value)}
                            required
                        />
                        <Text size="xs" c="dimmed">
                            Demo: admin/admin, junderwriter/pass123, mbusiness/pass123, kactuary/pass123, lexl/pass123
                        </Text>
                        <Box>
                            <Button type="submit" loading={loading} fullWidth>
                                Sign In
                            </Button>
                        </Box>
                    </Stack>
                </form>
            </Modal>
        </>
    );
}

export default LoginModal;
