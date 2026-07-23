import { useAuth } from "../hooks/useAuth.tsx";

export const useApi = () => {
    const { user } = useAuth();

    return async (url: string, options: RequestInit = {}) => {
        const res = await fetch(url, {
            ...options,
            headers: {
                ...(options.headers || {}),
                'X-Username': user?.username || '',
                "Cache-Control": "no-cache"
            },
        });

        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            const error = new Error(body.error || "API error") as any;
            error.status = res.status;
            error.body = body;
            throw error;
        }

        return res;
    };
};
