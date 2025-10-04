/*
 * Color lines for GNOME
 * Copyright © 1999 Free Software Foundation
 * Authors: Robert Szokovacs <szo@szo.hu>
 *          Szabolcs Ban <shooby@gnome.hu>
 *          Karuna Grewal <karunagrewal98@gmail.com>
 *          Ruxandra Simion <ruxandra.simion93@gmail.com>
 * Copyright © 2007 Christian Persch
 *
 * This game is free software; you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation; either version 2, or (at your option)
 * any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program; if not, see <https://www.gnu.org/licenses/>.
 */

import { GameWindow, GameSettings } from './window.js';
import { View } from './view.js';

class FiveOrMoreApp {
    private static readonly PROGRAM_NAME = "Five or More";
    private static readonly KEY_SIZE = "size";
    private static readonly KEY_BACKGROUND_COLOR = "background-color";
    private static readonly KEY_THEME = "ball-theme";

    private window: GameWindow | null = null;
    private settings: GameSettings;

    constructor() {
        // Load settings from localStorage or use defaults
        this.settings = this.loadSettings();
    }

    private loadSettings(): GameSettings {
        return {
            size: parseInt(localStorage.getItem(FiveOrMoreApp.KEY_SIZE) || '2'),
            backgroundColor: localStorage.getItem(FiveOrMoreApp.KEY_BACKGROUND_COLOR) || View.defaultBackgroundColor,
            theme: localStorage.getItem(FiveOrMoreApp.KEY_THEME) || 'balls.svg',
            onThemeChanged: (theme: string) => {
                localStorage.setItem(FiveOrMoreApp.KEY_THEME, theme);
            }
        };
    }

    private saveSettings(): void {
        localStorage.setItem(FiveOrMoreApp.KEY_SIZE, this.settings.size.toString());
        localStorage.setItem(FiveOrMoreApp.KEY_BACKGROUND_COLOR, this.settings.backgroundColor);
        localStorage.setItem(FiveOrMoreApp.KEY_THEME, this.settings.theme);
    }

    startup(): void {
        console.log(`Starting ${FiveOrMoreApp.PROGRAM_NAME}`);
    }

    activate(): void {
        if (this.window === null) {
            // Get SVG elements from the DOM
            const gameSvg = document.getElementById('game-canvas') as unknown as SVGSVGElement;
            const previewSvg = document.getElementById('preview-canvas') as unknown as SVGSVGElement;
            const statusElement = document.getElementById('status') as HTMLElement;

            if (!gameSvg || !previewSvg || !statusElement) {
                throw new Error("Required DOM elements not found");
            }

            this.window = new GameWindow(
                this.settings,
                gameSvg,
                previewSvg,
                statusElement
            );

            this.setupUI();
        }
    }

    private setupUI(): void {
        // Set up keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key.toLowerCase()) {
                    case 'n':
                        e.preventDefault();
                        this.window?.newGame();
                        break;
                    case 'q':
                        e.preventDefault();
                        this.quit();
                        break;
                }
            } else if (e.key === 'F1') {
                e.preventDefault();
                this.window?.showHelp();
            }
        });

        // Set up UI controls
        this.setupNewGameButton();
        this.setupSizeButtons();
        this.setupThemeButtons();
        this.setupBackgroundColorButton();
        this.setupAboutButton();
        this.setupHelpButton();
        this.setupScoresButton();
    }

    private setupNewGameButton(): void {
        const newGameBtn = document.getElementById('new-game-btn');
        newGameBtn?.addEventListener('click', () => this.window?.newGame());
    }

    private setupSizeButtons(): void {
        const sizeButtons = document.querySelectorAll('[data-size]');
        sizeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const size = parseInt((e.target as HTMLElement).getAttribute('data-size') || '2');
                this.settings.size = size;
                this.saveSettings();
                this.window?.changeSize(size);
            });
        });
    }

    private setupThemeButtons(): void {
        const themeButtons = document.querySelectorAll('[data-theme]');
        themeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const theme = (e.target as HTMLElement).getAttribute('data-theme') || 'balls.svg';
                this.settings.theme = theme;
                this.saveSettings();
                this.window?.changeTheme(theme);
            });
        });
    }

    private setupBackgroundColorButton(): void {
        const bgColorInput = document.getElementById('bg-color-input') as HTMLInputElement;
        bgColorInput?.addEventListener('change', (e) => {
            const color = (e.target as HTMLInputElement).value;
            this.settings.backgroundColor = color;
            this.saveSettings();
            this.window?.changeBackgroundColor(color);
        });

        const resetBgBtn = document.getElementById('reset-bg-btn');
        resetBgBtn?.addEventListener('click', () => {
            this.window?.resetBackgroundColor();
            this.settings.backgroundColor = View.defaultBackgroundColor;
            this.saveSettings();
        });
    }

    private setupAboutButton(): void {
        const aboutBtn = document.getElementById('about-btn');
        aboutBtn?.addEventListener('click', () => this.window?.showAbout());
    }

    private setupHelpButton(): void {
        const helpBtn = document.getElementById('help-btn');
        helpBtn?.addEventListener('click', () => this.window?.showHelp());
    }

    private setupScoresButton(): void {
        const scoresBtn = document.getElementById('scores-btn');
        scoresBtn?.addEventListener('click', () => this.window?.showScores());
    }

    shutdown(): void {
        this.saveSettings();
        console.log('Shutting down');
    }

    quit(): void {
        this.shutdown();
        // In a web app, we can't really quit, but we could redirect or close the tab
        console.log('Quit requested');
    }

    run(): void {
        this.startup();
        this.activate();
    }
}

// Start the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const app = new FiveOrMoreApp();
    app.run();
});

// Export for potential use in other modules
export { FiveOrMoreApp };
