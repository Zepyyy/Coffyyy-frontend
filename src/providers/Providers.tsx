import { AuthProvider } from "@/contexts/AuthContext";
import CrestProvider from "./CrestProvider";
import ThemeProvider from "./ThemeProvider";

export default function Providers({ children }: { children: React.ReactNode }) {
	return (
		<AuthProvider>
			<ThemeProvider>
				<CrestProvider>{children}</CrestProvider>
			</ThemeProvider>
		</AuthProvider>
	);
}
