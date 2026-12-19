import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { HeaderTooltip } from "./header-links";

type Theme = "light" | "dark" | "system";

function getSystemTheme(): "light" | "dark" {
	return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

const ICON_PROPS = { className: "h-4 w-4", "aria-hidden": true as const, strokeWidth: 1.5 };

export function ThemeToggle() {
	const { t } = useTranslation();
	const [theme, setTheme] = useState<Theme>(() => {
		return (localStorage.getItem("theme") as Theme) || "system";
	});

	useEffect(() => {
		const root = document.documentElement;
		const applied = theme === "system" ? getSystemTheme() : theme;
		root.classList.toggle("dark", applied === "dark");
		root.classList.toggle("light", applied === "light");
		localStorage.setItem("theme", theme);

		if (theme === "system") {
			const mq = window.matchMedia("(prefers-color-scheme: dark)");
			const handler = (e: MediaQueryListEvent) => {
				root.classList.toggle("dark", e.matches);
				root.classList.toggle("light", !e.matches);
			};
			mq.addEventListener("change", handler);
			return () => mq.removeEventListener("change", handler);
		}
	}, [theme]);

	const cycleTheme = () => {
		setTheme((prev) => {
			if (prev === "system") return "light";
			if (prev === "light") return "dark";
			return "system";
		});
	};

	return (
		<HeaderTooltip label={t("common.toggleTheme", { theme })}>
			<button
				type="button"
				onClick={cycleTheme}
				className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
				aria-label={t("common.toggleTheme", { theme })}
			>
				{theme === "system" ? (
					<Monitor {...ICON_PROPS} />
				) : theme === "dark" ? (
					<Moon {...ICON_PROPS} />
				) : (
					<Sun {...ICON_PROPS} />
				)}
			</button>
		</HeaderTooltip>
	);
}
