import type { components } from "@/lib/api/schema.gen";
import { api } from "@/lib/axios";
import { setCsrfToken } from "../csrf";

export type SessionState = {
	authenticated: true;
	workspaceId: number;
	expiresAt: string;
	absoluteExpiresAt: string;
};

type Schemas = components["schemas"];

export async function bootstrapCsrf() {
	const response = await api.get<Schemas["CsrfResponse"]>("/auth/sync/csrf");
	setCsrfToken(response.data.csrfToken);
	return response.data;
}

export async function getSession() {
	const response = await api.get<SessionState>("/auth/sync/session");
	return response.data;
}

export async function enableSync() {
	await bootstrapCsrf();
	const response =
		await api.post<Schemas["EnableSyncResponse"]>(`/auth/sync/enable`);
	setCsrfToken(response.data.csrfToken);
	return response.data;
}

export async function pairSync(code: string) {
	await bootstrapCsrf();
	const response = await api.post<Schemas["PairResponse"]>("/auth/sync/pair", {
		code,
	});
	setCsrfToken(response.data.csrfToken);
	return response.data;
}

export async function logout() {
	try {
		await api.post("/auth/sync/logout");
	} finally {
		setCsrfToken(undefined);
	}
}

export async function rotateSyncCode() {
	const response = await api.post<Schemas["RotateCodeResponse"]>(
		"/auth/sync/code/rotate",
	);
	return response.data;
}
