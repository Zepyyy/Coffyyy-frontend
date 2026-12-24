import { Component, type ReactNode, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { db } from "./db/db";
import App from "./App.tsx";
import Bean from "./pages/Bean.tsx";
import Backgrounds from "./pages/Backgrounds.tsx";
import Buttons from "./pages/Buttons.tsx";
import { CatchAll } from "./pages/CatchAll.tsx";
import Dev from "./pages/Dev.tsx";
import History from "./pages/History.tsx";
import Home from "./pages/Home.tsx";
import Library from "./pages/Library.tsx";
import BeansLog from "./pages/log/Beans.tsx";
import BrewLog from "./pages/log/Brew.tsx";
import MachinesLog from "./pages/log/Machines.tsx";
import LegacyRecipeRedirect from "./pages/log/Recipe.tsx";
import Recipes from "./pages/Recipes.tsx";
import RecipeEditorPage from "./pages/recipes/RecipeEditorPage.tsx";
import Providers from "./providers/Providers.tsx";

class JournalBoundary extends Component<{ children: ReactNode }> {
	state = { failed: false };
	static getDerivedStateFromError() {
		return { failed: true };
	}
	render() {
		if (!this.state.failed) return this.props.children;
		return (
			<main className="mx-auto mt-24 max-w-md space-y-4 px-6">
				<h1 className="font-display text-3xl italic">
					Couldn’t open the journal
				</h1>
				<p>
					Check that site storage is allowed, then reload. Keep your site data
					to protect any unsynced brews.
				</p>
				<button
					className="min-h-11 underline"
					onClick={() => location.reload()}
				>
					Reload Coffyyy
				</button>
			</main>
		);
	}
}

// Never show an empty journal or attempt sync when local storage cannot open.
const root = createRoot(document.getElementById("root")!);
db.open().then(
	() =>
		root.render(
			<StrictMode>
				<JournalBoundary>
					<Providers>
						<BrowserRouter>
							<Routes>
								<Route path="/" element={<App />}>
									<Route index element={<Navigate to="/home" replace />} />
									<Route path="home" element={<Home />} />
									<Route path="backgrounds" element={<Backgrounds />} />
									<Route path="history" element={<History />} />
									<Route path="recipes">
										<Route index element={<Recipes />} />
										<Route path="new" element={<RecipeEditorPage />} />
										<Route path=":recipeId" element={<RecipeEditorPage />} />
									</Route>
									<Route path="library" element={<Library />} />
									<Route path="log">
										<Route index element={<BeansLog />} />
										<Route path="brew" element={<BrewLog />} />
										<Route path="bean" element={<BeansLog />} />
										<Route path="machine" element={<MachinesLog />} />
										<Route path="recipe" element={<LegacyRecipeRedirect />} />
									</Route>
									{/* Legacy redirects */}
									<Route
										path="brew"
										element={<Navigate to="/log/brew" replace />}
									/>
									<Route path="beans/:BeanId" element={<Bean />} />
									<Route path="dev" element={<Dev />} />
									<Route path="buttons" element={<Buttons />} />
									{/*<Route path="beans" element={<Navigate to="/log/bean" replace />} />*/}
									<Route
										path="machines"
										element={<Navigate to="/log/machine" replace />}
									/>
									<Route
										path="database"
										element={<Navigate to="/library" replace />}
									/>
									<Route
										path="stats"
										element={<Navigate to="/brews" replace />}
									/>
									<Route
										path="workflows/*"
										element={<Navigate to="/log" replace />}
									/>
									<Route path="/*" element={<CatchAll />} />
								</Route>
							</Routes>
						</BrowserRouter>
					</Providers>
				</JournalBoundary>
			</StrictMode>,
		),
	() =>
		root.render(
			<main className="mx-auto mt-24 max-w-md space-y-4 px-6">
				<h1 className="font-display text-3xl italic">
					Local journal unavailable
				</h1>
				<p>
					Allow site storage for Coffyyy and close other Coffyyy tabs, then try
					again. Keep your site data to protect any unsynced brews.
				</p>
				<button
					className="min-h-11 underline"
					onClick={() => location.reload()}
				>
					Reload Coffyyy
				</button>
			</main>,
		),
);
