import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [react(), tailwindcss()],
	server: {
		proxy: {
			"/api": {
				target: "https://coffyyy-backend-production.up.railway.app",
				changeOrigin: true,
				configure(proxy) {
					proxy.on("proxyRes", (response) => {
						// Local Vite uses HTTP; adapt upstream cookies only in this dev proxy.
						response.headers["set-cookie"] = response.headers[
							"set-cookie"
						]?.map((cookie) =>
							cookie
								.replace(/; Secure/gi, "")
								.replace(/SameSite=None/gi, "SameSite=Lax"),
						);
					});
				},
			},
		},
	},
	build: {
		// One stylesheet keeps the cascade in source order across chunks.
		cssCodeSplit: false,
		rollupOptions: {
			output: {
				// Keep each download small: dropped connections cut off large files,
				// and a retry only has to fetch the files that failed.
				manualChunks(id) {
					if (id.includes("/src/components/grain/scenes/")) return "scenes";
					if (/\/src\/(components|pages)\/log\//.test(id)) return "log";
					if (!id.includes("/node_modules/")) return;
					if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id))
						return "react";
					return /\/node_modules\/(axios|dexie|dexie-react-hooks|react-router|@tanstack)\//.test(
						id,
					)
						? "data"
						: "ui";
				},
			},
		},
	},
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"),
		},
	},
});
